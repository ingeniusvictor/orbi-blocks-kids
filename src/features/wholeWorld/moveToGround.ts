/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { GridSize } from './wholeWorld';

const shiftBlocks = (blocks: BlockInstance[], x: number, y: number): BlockInstance[] =>
  x || y ? blocks.map(block => ({ ...block, x: block.x + x, y: block.y + y })) : blocks;

/**
 * Lleva una creación entera de un suelo a otro. Conserva su lugar respecto al centro y, si asomara
 * por el borde, se corre toda junta. `null` si es más grande que el suelo nuevo: nunca se recorta.
 */
export function moveToGround(blocks: BlockInstance[], from: GridSize, to: GridSize): BlockInstance[] | null {
  if (!blocks.length) return blocks;
  let [x, y] = [Math.floor((to.columns - from.columns) / 2), Math.floor((to.rows - from.rows) / 2)];
  const area = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  blocks.forEach(block => {
    const { w, d } = getPlacementProfile(
      block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0
    ).dimensions;
    area.minX = Math.min(area.minX, block.x);
    area.minY = Math.min(area.minY, block.y);
    area.maxX = Math.max(area.maxX, block.x + w);
    area.maxY = Math.max(area.maxY, block.y + d);
  });
  if (area.maxX - area.minX > to.columns || area.maxY - area.minY > to.rows) return null;
  // Pasos enteros: una pieza nunca queda a media casilla por cambiar de mundo
  if (area.minX + x < 0) x = Math.ceil(-area.minX);
  if (area.minY + y < 0) y = Math.ceil(-area.minY);
  if (area.maxX + x > to.columns) x = Math.floor(to.columns - area.maxX);
  if (area.maxY + y > to.rows) y = Math.floor(to.rows - area.maxY);
  if (area.minX + x < 0 || area.minY + y < 0) return null;
  return shiftBlocks(blocks, x, y);
}
