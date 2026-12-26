/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tocar una pieza quiere decir «ponla encima de esta». Sin esto, cada toque caía un botón más
 * cerca de la cámara y una torre se volvía una escalera.
 */

interface Rect { x: number; y: number; w: number; d: number }

/** Borde de la cara de arriba que sí permite desplazar la pieza a propósito, en botones. */
const FREE_EDGE = 0.35;

/** La pieza queda entera sobre la tocada o, si es más grande, cubriéndola entera. */
export function alignOverPiece(piece: Rect, touched: Rect, touch: { x: number; y: number; onTop: boolean }): { x: number; y: number } {
  const nearEdge = touch.x < touched.x + FREE_EDGE || touch.x > touched.x + touched.w - FREE_EDGE
    || touch.y < touched.y + FREE_EDGE || touch.y > touched.y + touched.d - FREE_EDGE;
  if (touch.onTop && nearEdge) return { x: piece.x, y: piece.y };
  const over = (start: number, size: number, from: number, length: number) =>
    Math.max(Math.min(from, from + length - size), Math.min(Math.max(from, from + length - size), start));
  return { x: over(piece.x, piece.w, touched.x, touched.w), y: over(piece.y, piece.d, touched.y, touched.d) };
}
