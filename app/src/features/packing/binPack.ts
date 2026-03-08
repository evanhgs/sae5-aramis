/**
 * 3D bin-packing algorithm for the support palette/combi visualisation.
 * Uses a shelf strategy: place boxes left-to-right, front-to-back, layer by layer.
 */

export type PackingColis = {
  id: number;
  designation: string;
  largeurCm: number; // X axis (width)
  longueurCm: number; // Z axis (depth)
  hauteurCm: number; // Y axis (height)
  quantite: number;
  statut: "TERMINE" | "MANQUANT";
};

export type ColisPlace = PackingColis & {
  x: number; // bottom-left-front corner X in cm
  y: number;
  z: number;
};

/**
 * Packs a list of boxes onto a contenant using a shelf algorithm.
 * Boxes are sorted by volume descending (largest first, at the bottom).
 * Returns an array of positioned boxes.
 */
export function packColis(
  colis: PackingColis[],
  contenant: { largeurCm: number; longueurCm: number },
): ColisPlace[] {
  // Sort by volume descending
  const sorted = [...colis].sort(
    (a, b) =>
      b.largeurCm * b.longueurCm * b.hauteurCm -
      a.largeurCm * a.longueurCm * a.hauteurCm,
  );

  const placed: ColisPlace[] = [];

  // Current position cursor
  let curX = 0;
  let curY = 0; // current layer base height
  let curZ = 0; // current row base depth

  let layerHeight = 0; // max height in current layer
  let rowDepth = 0; // max depth in current row

  for (const item of sorted) {
    for (let q = 0; q < item.quantite; q++) {
      // If box exceeds width → start new row
      if (curX + item.largeurCm > contenant.largeurCm) {
        curX = 0;
        curZ += rowDepth;
        rowDepth = 0;
      }

      // If row exceeds depth → start new layer
      if (curZ + item.longueurCm > contenant.longueurCm) {
        curX = 0;
        curZ = 0;
        curY += layerHeight;
        layerHeight = 0;
        rowDepth = 0;
      }

      placed.push({ ...item, x: curX, y: curY, z: curZ });

      curX += item.largeurCm;
      layerHeight = Math.max(layerHeight, item.hauteurCm);
      rowDepth = Math.max(rowDepth, item.longueurCm);
    }
  }

  return placed;
}
