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

type FreeSpace = {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
};

// Coordinate system: x = palette width, y = vertical (height), z = palette depth

const EPS = 1e-6;
const MIN_SUPPORT_RATIO = 0.8;

type Rect = { x: number; z: number; dx: number; dz: number };

function xzIntersection(
  ax: number,
  az: number,
  adx: number,
  adz: number,
  bx: number,
  bz: number,
  bdx: number,
  bdz: number,
): Rect | null {
  const ix = Math.max(ax, bx);
  const iz = Math.max(az, bz);
  const idx = Math.min(ax + adx, bx + bdx) - ix;
  const idz = Math.min(az + adz, bz + bdz) - iz;
  if (idx <= 0 || idz <= 0) return null;
  return { x: ix, z: iz, dx: idx, dz: idz };
}

function pointInRects(cx: number, cz: number, rects: Rect[]): boolean {
  return rects.some(
    (r) =>
      cx >= r.x - EPS &&
      cx <= r.x + r.dx + EPS &&
      cz >= r.z - EPS &&
      cz <= r.z + r.dz + EPS,
  );
}

function isStable(
  px: number,
  py: number,
  pz: number,
  bw: number,
  bd: number,
  placed: ColisPlace[],
): boolean {
  if (py < EPS) return true;

  const aBase = bw * bd;
  const needed = MIN_SUPPORT_RATIO * aBase;
  let aSupport = 0;
  const supportRects: Rect[] = [];

  for (const b of placed) {
    if (Math.abs(b.y + b.hauteurCm - py) < EPS) {
      const inter = xzIntersection(
        px,
        pz,
        bw,
        bd,
        b.x,
        b.z,
        b.largeurCm,
        b.longueurCm,
      );
      if (inter) {
        aSupport += inter.dx * inter.dz;
        supportRects.push(inter);
      }
    }
  }

  if (aSupport < needed - EPS) return false;

  const cx = px + bw / 2;
  const cz = pz + bd / 2;
  return pointInRects(cx, cz, supportRects);
}

function compareScore(
  ay: number,
  avol: number,
  az: number,
  ax: number,
  by: number,
  bvol: number,
  bz: number,
  bx: number,
): number {
  if (Math.abs(ay - by) > EPS) return ay - by;
  if (Math.abs(avol - bvol) > EPS) return avol - bvol;
  if (Math.abs(az - bz) > EPS) return az - bz;
  return ax - bx;
}

export function packColis(
  colis: PackingColis[],
  contenant: { largeurCm: number; longueurCm: number },
  options?: { preserveOrder?: boolean },
): ColisPlace[] {
  const W = contenant.largeurCm;
  const D = contenant.longueurCm;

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

  const freeSpaces: FreeSpace[] = [
    { x: 0, y: 0, z: 0, dx: W, dy: Infinity, dz: D },
  ];
  const placed: ColisPlace[] = [];

  for (const box of instances) {
    const { largeurCm: L, longueurCm: Lo, hauteurCm: H } = box;

    const orientations: [number, number][] =
      Math.abs(L - Lo) < EPS
        ? [[L, Lo]]
        : [
            [L, Lo],
            [Lo, L],
          ];

    let bestScore: [number, number, number, number] | null = null;
    let bestX = 0,
      bestY = 0,
      bestZ = 0;
    let bestBw = L,
      bestBd = Lo;
    let bestSpaceIdx = -1;

    for (const [bw, bd] of orientations) {
      for (let si = 0; si < freeSpaces.length; si++) {
        const s = freeSpaces[si];
        if (bw > s.dx + EPS || H > s.dy + EPS || bd > s.dz + EPS) continue;

        if (!isStable(s.x, s.y, s.z, bw, bd, placed)) continue;

        const remainingVol = s.dx * Math.min(s.dy, 10000) * s.dz - bw * H * bd;
        const score: [number, number, number, number] = [
          s.y,
          remainingVol,
          s.z,
          s.x,
        ];

        if (
          bestScore === null ||
          compareScore(
            score[0],
            score[1],
            score[2],
            score[3],
            bestScore[0],
            bestScore[1],
            bestScore[2],
            bestScore[3],
          ) < 0
        ) {
          bestScore = score;
          bestX = s.x;
          bestY = s.y;
          bestZ = s.z;
          bestBw = bw;
          bestBd = bd;
          bestSpaceIdx = si;
        }
      }
    }

    if (bestScore === null) continue;

    const s = freeSpaces[bestSpaceIdx];
    const newSpaces: FreeSpace[] = [
      {
        x: bestX + bestBw,
        y: s.y,
        z: s.z,
        dx: s.dx - bestBw,
        dy: s.dy,
        dz: s.dz,
      },
      {
        x: s.x,
        y: s.y,
        z: bestZ + bestBd,
        dx: bestBw,
        dy: s.dy,
        dz: s.dz - bestBd,
      },
      {
        x: bestX,
        y: bestY + H,
        z: bestZ,
        dx: bestBw,
        dy: s.dy - H,
        dz: bestBd,
      },
    ].filter((ns) => ns.dx > EPS && ns.dy > EPS && ns.dz > EPS);

    freeSpaces.splice(bestSpaceIdx, 1, ...newSpaces);

    placed.push({
      ...box,
      largeurCm: bestBw,
      longueurCm: bestBd,
      x: bestX,
      y: bestY,
      z: bestZ,
    });
  }

  return placed;
}
