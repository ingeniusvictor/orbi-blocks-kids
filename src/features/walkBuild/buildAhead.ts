/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Construir mientras se pasea: dónde queda lo que ENERGY lleva en las manos. Siempre delante de él,
 * a su alcance y apoyado de verdad, con las mismas reglas del taller.
 */

import { BlockInstance } from '../../types';
import { BODY_HEIGHT, BODY_RADIUS } from '../explorer/walkSimulation';
import { getBox, Ground, moveTo, settle, Spot } from '../figures/groupPlacement';

/** Hasta qué altura sobre sus pies puede apoyar algo. Saltando o flotando llega más arriba. */
const HANDS = 3;
/** Aire entre ENERGY y lo que pone. */
const GAP = 0.25;

/** Si justo delante no cabe, se busca cerca: un bloque casi al lado, un mueble en toda la pieza. */
const NEARBY = { piece: 1, figure: 4 };

export interface Builder { x: number; y: number; h: number; heading: number }

/**
 * Dónde caería, o `null` si no cabe. `isOpen` dice si entre ENERGY y un punto no hay paredes: buscando
 * cerca, nada debe aparecer al otro lado de un muro.
 */
export function findSpotAhead(
  hand: BlockInstance[], { x, y, h, heading }: Builder, blocks: BlockInstance[], ground: Ground,
  isOpen: (x: number, y: number) => boolean = () => true
): Spot | null {
  const { w, d, h: tall } = getBox(hand);
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const near = BODY_RADIUS + GAP + (Math.abs(cos) * w + Math.abs(sin) * d) / 2;
  const isOnBody = (cx: number, cy: number, spot: Spot | null) =>
    x > cx - BODY_RADIUS && x < cx + w + BODY_RADIUS && y > cy - BODY_RADIUS && y < cy + d + BODY_RADIUS
    && (!spot || (h < spot.z + tall && h + BODY_HEIGHT > spot.z));

  const [ax, ay] = [x + cos * near - w / 2, y + sin * near - d / 2];
  for (const away of [0, 0.5, 1, 1.5]) {
    const cx = Math.round(ax + cos * away), cy = Math.round(ay + sin * away);
    const spot = settle(hand, cx, cy, blocks, ground, { limit: h + HANDS });
    // Encima de ENERGY no: se prueba un poco más allá
    if (isOnBody(cx, cy, spot)) continue;
    if (spot && isClear(x, y, spot, w, d, isOpen)) return spot;
    break;
  }

  const reach = hand.length > 1 ? NEARBY.figure : NEARBY.piece;
  const cells: { cx: number; cy: number; far: number }[] = [];
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      const [cx, cy] = [Math.round(ax) + dx, Math.round(ay) + dy];
      const isBehind = (cx + w / 2 - x) * cos + (cy + d / 2 - y) * sin < -0.5;
      // Un bloque nunca va a su espalda. Un mueble sí, si no hay otro lugar en la pieza
      if (!isBehind || hand.length > 1) cells.push({ cx, cy, far: Math.hypot(cx - ax, cy - ay) + (isBehind ? 9 : 0) });
    }
  }
  cells.sort((a, b) => a.far - b.far);
  for (const { cx, cy } of cells) {
    if (isOnBody(cx, cy, null)) continue;
    const spot = settle(hand, cx, cy, blocks, ground, { limit: h + HANDS });
    if (spot && isClear(x, y, spot, w, d, isOpen)) return spot;
  }
  return null;
}

/** En línea recta hasta el borde de lo que se pone. Si va encima de algo, eso no cuenta como pared. */
function isClear(x: number, y: number, { x: cx, y: cy, z }: Spot, w: number, d: number, isOpen: (x: number, y: number) => boolean): boolean {
  const [tx, ty] = [cx + w / 2, cy + d / 2];
  const steps = Math.ceil(Math.hypot(tx - x, ty - y) / 0.25);
  for (let i = 1; i <= steps; i++) {
    const px = x + ((tx - x) * i) / steps, py = y + ((ty - y) * i) / steps;
    const isThere = px > cx && px < cx + w && py > cy && py < cy + d;
    if (isThere && z > 0) return true;
    if (!isOpen(px, py)) return false;
    if (isThere) return true;
  }
  return true;
}

export const carryTo = (hand: BlockInstance[], spot: Spot): BlockInstance[] => moveTo(hand, spot);
