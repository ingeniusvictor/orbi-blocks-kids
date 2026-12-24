/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Transformación canónica de una pieza.
 *
 * Es la ÚNICA definición de cómo una rotación lleva un punto local de la pieza al
 * mundo, y reproduce exactamente la del renderer (`meshContainer.rotation.set(rx, -rz, ry)`,
 * orden XYZ de Three.js). La lógica de construcción debe usarla para no discrepar
 * nunca de lo que el niño ve en pantalla. No depende de Three.js.
 *
 * Coordenadas de grilla: x = columna, y = fila (profundidad), z = altura.
 */

export type Vec3 = [number, number, number];
export interface Point2D { x: number; y: number }

const DEG = Math.PI / 180;

/** Penetración que se considera contacto y no choque (igual a la inserción visual de encastre). */
export const CONTACT_TOLERANCE = 0.04;

export function isRightAngle(angle = 0): boolean {
  return ((angle % 90) + 90) % 90 === 0;
}

/** Giro plano que no es múltiplo de 90° en una pieza sin inclinar. */
export function isFreeYaw(rotation = 0, rotationX = 0, rotationY = 0): boolean {
  return !isRightAngle(rotation) && rotationX % 360 === 0 && rotationY % 360 === 0;
}

/** cos/sin exactos en ángulos rectos, para no arrastrar residuos de punto flotante. */
function cosSin(angle: number): [number, number] {
  const a = ((angle % 360) + 360) % 360;
  if (a === 0) return [1, 0];
  if (a === 90) return [0, 1];
  if (a === 180) return [-1, 0];
  if (a === 270) return [0, -1];
  return [Math.cos(a * DEG), Math.sin(a * DEG)];
}

/** Rota un vector local, medido desde el centro de la pieza, tal como lo hace el renderer. */
export function rotateLocalVector(v: Vec3, rotation = 0, rotationX = 0, rotationY = 0): Vec3 {
  let [x, y, z] = v;
  const [cy, sy] = cosSin(rotationY);
  [x, z] = [x * cy - z * sy, x * sy + z * cy];
  const [cz, sz] = cosSin(rotation);
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  const [cx, sx] = cosSin(rotationX);
  [z, y] = [z * cx - y * sx, z * sx + y * cx];
  return [x, y, z];
}

const clean = (n: number) => Number(n.toFixed(6));

/** Tamaño real de la caja que ocupa la pieza ya rotada. */
export function getRotatedExtents(
  w: number, d: number, h: number, rotation = 0, rotationX = 0, rotationY = 0
): { w: number; d: number; h: number } {
  const axes = [
    rotateLocalVector([w, 0, 0], rotation, rotationX, rotationY),
    rotateLocalVector([0, d, 0], rotation, rotationX, rotationY),
    rotateLocalVector([0, 0, h], rotation, rotationX, rotationY)
  ];
  const size = (i: number) => clean(axes.reduce((sum, a) => sum + Math.abs(a[i]), 0));
  return { w: size(0), d: size(1), h: size(2) };
}

/** Lleva una celda unitaria local a su celda rotada. Solo para ángulos rectos. */
export function rotateUnitCell(
  cell: { x: number; y: number; z: number },
  w: number, d: number, h: number, rotation = 0, rotationX = 0, rotationY = 0
): { x: number; y: number; z: number } {
  const size = getRotatedExtents(w, d, h, rotation, rotationX, rotationY);
  const [x, y, z] = rotateLocalVector(
    [cell.x + 0.5 - w / 2, cell.y + 0.5 - d / 2, cell.z + 0.5 - h / 2],
    rotation, rotationX, rotationY
  );
  const norm = (n: number) => clean(n) + 0; // evita -0
  return { x: norm(x + size.w / 2 - 0.5), y: norm(y + size.d / 2 - 0.5), z: norm(z + size.h / 2 - 0.5) };
}

/**
 * Altura del centro de la pieza sobre su propia base `z`, elevada lo justo para que
 * ninguna esquina quede por debajo de la mesa.
 */
export function getRenderCenterHeight(
  dims: { w: number; d: number; h: number }, z: number, logicalHeight: number,
  rotation = 0, rotationX = 0, rotationY = 0
): number {
  const halfHeight = getRotatedExtents(dims.w, dims.d, dims.h, rotation, rotationX, rotationY).h / 2;
  return Math.max(logicalHeight / 2, halfHeight - z);
}

/** Rectángulo local girado alrededor del centro de la pieza y trasladado al mundo. */
export function getYawedRect(
  rect: { x: number; y: number; w: number; d: number },
  pieceW: number, pieceD: number, yaw: number, originX: number, originY: number
): Point2D[] {
  const cx = pieceW / 2;
  const cy = pieceD / 2;
  return [[0, 0], [rect.w, 0], [rect.w, rect.d], [0, rect.d]].map(([dx, dy]) => {
    const [x, y] = rotateLocalVector([rect.x + dx - cx, rect.y + dy - cy, 0], yaw);
    return { x: originX + cx + x, y: originY + cy + y };
  });
}

/** Teorema del eje separador entre dos polígonos convexos. */
export function convexPolygonsOverlap(a: Point2D[], b: Point2D[], tolerance = CONTACT_TOLERANCE): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      const nx = (p.y - q.y) / len;
      const ny = (q.x - p.x) / len;
      let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (const v of a) { const t = v.x * nx + v.y * ny; minA = Math.min(minA, t); maxA = Math.max(maxA, t); }
      for (const v of b) { const t = v.x * nx + v.y * ny; minB = Math.min(minB, t); maxB = Math.max(maxB, t); }
      if (Math.min(maxA, maxB) - Math.max(minA, minB) <= tolerance) return false;
    }
  }
  return true;
}
