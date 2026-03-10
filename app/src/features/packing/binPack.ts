/**
 * 3D bin-packing — Height Map (Skyline) algorithm.
 *
 * The palette footprint is discretised at 1 cm resolution into a 2-D height
 * map.  For every box instance the algorithm:
 *
 *  1. Builds a "region-max" grid in O(W×D) using a 2-D sliding window
 *     maximum (monotone deque).  Each cell of this grid contains the maximum
 *     occupied height inside the box footprint anchored at that cell, i.e.
 *     the y-coordinate at which the box would land if placed there.
 *
 *  2. Scans every valid (x, z) integer position for both horizontal
 *     orientations and picks the one that minimises the landing height
 *     (gravity), then z (fill front-to-back), then x (fill left-to-right).
 *
 *  3. Updates the height map.
 *
 * Why this beats Extreme Points for mixed-size boxes:
 *   - EP only tries O(k) corner positions (where k = placed boxes so far).
 *   - Height Map tries all W×D positions, so a small box always finds the
 *     deepest valley — even one created by the irregular tops of larger boxes.
 *
 * Complexity: O(n × W × D) where n = total box instances, W = palette width
 * in cm, D = palette depth in cm.  For a 80×120 cm palette with 100 instances
 * that is ~960 000 operations — negligible in the browser.
 *
 * Rotation: each box is tried in both horizontal orientations
 * (largeur ↔ longueur); square-base boxes skip the duplicate.
 *
 * Output: largeurCm / longueurCm in ColisPlace reflect the effective placed
 * orientation so SupportViewer3D renders the correct geometry without changes.
 */

export type PackingColis = {
  id: number;
  designation: string;
  largeurCm: number; // X axis  (palette width  direction)
  longueurCm: number; // Z axis  (palette depth  direction)
  hauteurCm: number; // Y axis  (vertical)
  quantite: number;
  statut: "TERMINE" | "MANQUANT";
};

export type ColisPlace = PackingColis & {
  x: number; // bottom-left-front corner, cm
  y: number;
  z: number;
  // largeurCm / longueurCm may differ from source if box was rotated
};

// ─── 2-D sliding window maximum ───────────────────────────────────────────────

/**
 * For a given box footprint (wi × di cells), returns a Float32Array `R` where
 * R[z * W + x] = max height under the footprint [x, x+wi) × [z, z+di)
 * in the current height map.
 *
 * Uses a monotone deque (O(n) per pass) applied first horizontally then
 * vertically — total O(W × D) per call.
 */
function regionMax(
  hm: Float32Array,
  W: number,
  D: number,
  wi: number,
  di: number,
): Float32Array {
  // ── horizontal pass: rowMax[z][x] = max(hm[z][x .. x+wi-1]) ─────────────
  const rowMax = new Float32Array(W * D);

  for (let z = 0; z < D; z++) {
    const base = z * W;
    const deque: number[] = []; // stores x-indices, front = current max
    for (let x = 0; x < W; x++) {
      // Remove tail indices whose height ≤ current (they can never be max)
      while (deque.length > 0 && hm[base + deque[deque.length - 1]] <= hm[base + x])
        deque.pop();
      deque.push(x);
      // Remove head index if it fell out of the window [x-wi+1, x]
      if (deque[0] <= x - wi) deque.shift();
      // Once window is full, record the maximum
      if (x >= wi - 1) rowMax[base + x - wi + 1] = hm[base + deque[0]];
    }
  }

  // ── vertical pass: R[z][x] = max(rowMax[z .. z+di-1][x]) ─────────────────
  const R = new Float32Array(W * D);

  for (let x = 0; x <= W - wi; x++) {
    const deque: number[] = [];
    for (let z = 0; z < D; z++) {
      while (
        deque.length > 0 &&
        rowMax[deque[deque.length - 1] * W + x] <= rowMax[z * W + x]
      )
        deque.pop();
      deque.push(z);
      if (deque[0] <= z - di) deque.shift();
      if (z >= di - 1) R[(z - di + 1) * W + x] = rowMax[deque[0] * W + x];
    }
  }

  return R;
}

// ─── Stability check ──────────────────────────────────────────────────────────

/**
 * Minimum fraction of the box footprint that must rest on a surface.
 * A box with less than this ratio supported is considered unstable (floating).
 * 0.60 → at most 40 % of the base can be in the air.
 */
const MIN_SUPPORT_RATIO = 0.60;
const EPS = 1e-6;

/**
 * Returns true if at least MIN_SUPPORT_RATIO of the cells in footprint
 * [x, x+wi) × [z, z+di) are at height y (i.e. they physically support the box).
 *
 * y === 0 means the palette floor — always fully supported.
 *
 * Uses early exit in both directions:
 *   - stops as soon as enough supported cells are found (→ true)
 *   - stops as soon as the remaining cells can no longer make up the minimum (→ false)
 */
function isSupportedEnough(
  hm: Float32Array,
  W: number,
  x: number,
  z: number,
  wi: number,
  di: number,
  y: number,
): boolean {
  if (y < EPS) return true; // floor: 100 % supported

  const total = wi * di;
  const needed = Math.ceil(MIN_SUPPORT_RATIO * total);
  let supported = 0;
  let remaining = total;

  for (let sz = z; sz < z + di; sz++) {
    for (let sx = x; sx < x + wi; sx++) {
      remaining--;
      if (Math.abs(hm[sz * W + sx] - y) < EPS) {
        supported++;
        if (supported >= needed) return true; // already enough — stop
      }
      if (supported + remaining < needed) return false; // impossible to reach — stop
    }
  }
  return false;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function packColis(
  colis: PackingColis[],
  contenant: { largeurCm: number; longueurCm: number },
  options?: { preserveOrder?: boolean },
): ColisPlace[] {
  const W = Math.round(contenant.largeurCm); // palette width  in cm (integer)
  const D = Math.round(contenant.longueurCm); // palette depth  in cm (integer)

  // height map: hm[z * W + x] = occupied height (cm) at cell (x, z)
  const hm = new Float32Array(W * D);

  // ── 1. Expand quantities, sort by volume descending ───────────────────────
  const instances: PackingColis[] = [];
  for (const item of colis) {
    for (let q = 0; q < Math.max(1, item.quantite); q++) {
      instances.push({ ...item });
    }
  }
  if (!options?.preserveOrder) {
    instances.sort(
      (a, b) =>
        b.largeurCm * b.hauteurCm * b.longueurCm -
        a.largeurCm * a.hauteurCm * a.longueurCm,
    );
  }

  // ── 2. Place each box ─────────────────────────────────────────────────────
  const result: ColisPlace[] = [];

  for (const box of instances) {
    const { largeurCm: L, longueurCm: Lo, hauteurCm: H } = box;

    // Both horizontal orientations; skip duplicate for square bases
    const orientations: [number, number][] =
      Math.abs(L - Lo) < 0.01 ? [[L, Lo]] : [[L, Lo], [Lo, L]];

    let bestY = Infinity;
    let bestX = 0;
    let bestZ = 0;
    let bestW = L;
    let bestDep = Lo;
    let found = false;

    for (const [w, dep] of orientations) {
      // Ceil dimensions → number of 1-cm cells occupied (conservative)
      const wi = Math.ceil(w);
      const di = Math.ceil(dep);

      if (wi > W || di > D) continue; // box too large for this orientation

      // Build region-max grid for this footprint size
      const R = regionMax(hm, W, D, wi, di);

      // Scan valid positions: x ∈ [0, W-wi], z ∈ [0, D-di]
      for (let z = 0; z <= D - di; z++) {
        for (let x = 0; x <= W - wi; x++) {
          const y = R[z * W + x];

          // Quick reject: only check stability if this position could beat bestY
          if (y > bestY + 1e-6) continue;

          // Stability: at least MIN_SUPPORT_RATIO of the base must be supported
          if (!isSupportedEnough(hm, W, x, z, wi, di, y)) continue;

          // Prefer: lowest y → lowest z → lowest x
          if (
            y < bestY - 1e-6 ||
            (y <= bestY + 1e-6 && z < bestZ) ||
            (y <= bestY + 1e-6 && z === bestZ && x < bestX)
          ) {
            bestY = y;
            bestX = x;
            bestZ = z;
            bestW = w;
            bestDep = dep;
            found = true;
          }
        }
      }
    }

    if (!found) continue; // box doesn't fit on palette at all — skip

    // ── 3. Update height map ──────────────────────────────────────────────
    const wi = Math.ceil(bestW);
    const di = Math.ceil(bestDep);
    const newH = bestY + H;
    for (let z = bestZ; z < Math.min(bestZ + di, D); z++) {
      for (let x = bestX; x < Math.min(bestX + wi, W); x++) {
        hm[z * W + x] = newH;
      }
    }

    // Override largeurCm/longueurCm with effective placed dimensions so that
    // SupportViewer3D builds correct BoxGeometry and centers the mesh properly
    result.push({
      ...box,
      largeurCm: bestW,
      longueurCm: bestDep,
      x: bestX,
      y: bestY,
      z: bestZ,
    });
  }

  return result;
}
