/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que está apoyado en un grupo viaja con él, y si el grupo se borra, cae: nada queda en el aire.
 */

import { BlockInstance } from '../../types';
import { isSupported3D } from '../builder/engine/builderEngine3D';
import { getConnectedGroups } from '../livingBuilds/vehicleAssembly';
import { getBox, Ground, moveTo, settle } from './groupPlacement';

/** ¿`upper` está justo encima de `lower`, o pegada a su costado como una hélice? */
function leansOn(upper: BlockInstance, lower: BlockInstance): boolean {
  const [a, b] = [getBox([upper]), getBox([lower])];
  const over = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;
  if (over) return Math.abs(b.z + b.h - a.z) < 1e-6;
  const beside = a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.d && b.y <= a.y + a.d;
  return beside && a.z > 0 && a.z < b.z + b.h && b.z < a.z + a.h;
}

/** Piezas ajenas al grupo que solo se sostienen gracias a él. */
export function findRiders(ids: string[], blocks: BlockInstance[]): string[] {
  const group = new Set(ids);
  const raised = blocks.filter(block => !group.has(block.instanceId) && (block.z || 0) > 0);

  // Primero, todo lo que podría depender del grupo, subiendo de pieza en pieza
  const reached = new Set<BlockInstance>();
  for (let edge = blocks.filter(block => group.has(block.instanceId)); edge.length > 0;) {
    edge = raised.filter(block => !reached.has(block) && edge.some(lower => leansOn(block, lower)));
    edge.forEach(block => reached.add(block));
  }
  if (reached.size === 0) return [];

  // Después, se descarta lo que igual se sostiene sin él
  const standing = blocks.filter(block => !group.has(block.instanceId) && !reached.has(block));
  let waiting = [...reached].sort((a, b) => (a.z || 0) - (b.z || 0));
  for (let before = -1; before !== waiting.length;) {
    before = waiting.length;
    waiting = waiting.filter(block => {
      const stands = isSupported3D(
        block.instanceId, block.blockDefinitionId, block.x, block.y, block.z || 0, block.rotation || 0,
        standing.filter(other => leansOn(block, other)), block.rotationX || 0, block.rotationY || 0
      );
      if (stands) standing.push(block);
      return !stands;
    });
  }
  return waiting.map(block => block.instanceId);
}

/** Quita el grupo; lo que tenía encima baja hasta apoyarse en lo que quede. */
export function dropRiders(ids: string[], blocks: BlockInstance[], ground: Ground): BlockInstance[] {
  const falling = new Set(findRiders(ids, blocks));
  const removed = new Set(ids);
  let result = blocks.filter(block => !removed.has(block.instanceId));
  const groups = getConnectedGroups(result.filter(block => falling.has(block.instanceId)))
    .sort((a, b) => getBox(a).z - getBox(b).z);
  for (const group of groups) {
    const others = result.filter(block => !group.includes(block) && !falling.has(block.instanceId));
    const { x, y } = getBox(group);
    const spot = settle(group, x, y, others, ground);
    group.forEach(block => falling.delete(block.instanceId));
    if (!spot) continue;
    const landed = new Map(moveTo(group, spot).map(block => [block.instanceId, block]));
    result = result.map(block => landed.get(block.instanceId) ?? block);
  }
  return result;
}
