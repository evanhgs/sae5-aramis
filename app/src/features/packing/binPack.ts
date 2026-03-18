export type PackingColis = {
  id: number;
  designation: string;
  largeurCm: number;
  longueurCm: number;
  hauteurCm: number;
  quantite: number;
  statut: "TERMINE" | "MANQUANT";
};

export type ColisPlace = PackingColis & {
  x: number;
  y: number;
  z: number;
};

// Coordinate system: x = palette width (left→right), y = vertical (up), z = palette depth (front→back)

const EPS = 0.01;

/**
 * Shelf-first 3D bin-packing algorithm.
 *
 * Strategy:
 *  - Items are sorted by height desc (tallest first → stable base layers)
 *  - Items are placed left-to-right in the current row
 *  - When an item doesn't fit in the remaining row width  → start a new row (advance Z)
 *  - When an item doesn't fit in the remaining depth     → start a new shelf (advance Y)
 *  - Both orientations (normal + 90° rotation on XZ) are tried to maximise fit
 *  - Every item is always placed (no stability rejection) — the view is a visual guide
 */
export function packColis(
  colis: PackingColis[],
  contenant: { largeurCm: number; longueurCm: number },
  options?: { preserveOrder?: boolean },
): ColisPlace[] {
  const W = contenant.largeurCm;
  const D = contenant.longueurCm;

  // Expand items by their quantity
  const instances: PackingColis[] = [];
  for (const item of colis) {
    for (let q = 0; q < Math.max(1, item.quantite); q++) {
      instances.push({ ...item });
    }
  }

  if (!options?.preserveOrder) {
    instances.sort(
      (a, b) =>
        b.hauteurCm - a.hauteurCm ||
        b.largeurCm * b.longueurCm - a.largeurCm * a.longueurCm,
    );
  }

  const placed: ColisPlace[] = [];
  let shelfY = 0;  // Y of the current shelf bottom
  let shelfH = 0;  // max item height in current shelf
  let rowZ = 0;    // Z offset of the current row
  let rowD = 0;    // max item depth  in current row
  let curX = 0;    // current X cursor

  for (const box of instances) {
    let w = box.largeurCm;
    let d = box.longueurCm;
    const h = box.hauteurCm;

    // Try rotating if item doesn't fit in remaining row width but would fit rotated
    if (curX + w > W + EPS && curX + d <= W + EPS) {
      [w, d] = [d, w];
    }

    // Start a new row if item still doesn't fit in remaining width
    if (curX + w > W + EPS) {
      rowZ += rowD;
      rowD = 0;
      curX = 0;
      // Re-evaluate best orientation for the new row
      w = box.largeurCm;
      d = box.longueurCm;
      if (w > W + EPS && d <= W + EPS) {
        [w, d] = [d, w];
      }
    }

    // Start a new shelf if item doesn't fit in remaining depth
    if (rowZ + d > D + EPS) {
      shelfY += shelfH;
      shelfH = 0;
      rowZ = 0;
      rowD = 0;
      curX = 0;
      // Re-evaluate best orientation for the new shelf
      w = box.largeurCm;
      d = box.longueurCm;
      if (w > W + EPS && d <= W + EPS) {
        [w, d] = [d, w];
      }
    }

    placed.push({
      ...box,
      largeurCm: w,
      longueurCm: d,
      x: curX,
      y: shelfY,
      z: rowZ,
    });

    curX += w;
    rowD = Math.max(rowD, d);
    shelfH = Math.max(shelfH, h);
  }

  // Gravity settle: drop each item to rest on what is actually below it.
  // The shelf algorithm assigns a uniform Y per shelf, but items in a shelf
  // can be in different rows (different Z ranges). Items at the border between
  // two rows on the shelf above may have a shorter item below them, causing a
  // visual gap. This pass computes the true resting Y for each item.
  for (let i = 0; i < placed.length; i++) {
    const item = placed[i];
    let restY = 0;
    for (let j = 0; j < i; j++) {
      const below = placed[j]; // already settled
      const overlapX =
        item.x < below.x + below.largeurCm - EPS &&
        item.x + item.largeurCm > below.x + EPS;
      const overlapZ =
        item.z < below.z + below.longueurCm - EPS &&
        item.z + item.longueurCm > below.z + EPS;
      if (overlapX && overlapZ) {
        restY = Math.max(restY, below.y + below.hauteurCm);
      }
    }
    placed[i] = { ...placed[i], y: restY };
  }

  return placed;
}
