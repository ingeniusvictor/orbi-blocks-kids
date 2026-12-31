/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que gira en una construcción: hélices, aspas y lo que va sobre una plataforma giratoria.
 * Coordenadas de grilla, igual que en `vehicleAssembly.ts`.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { Point2D, rotateLocalVector } from '../builder/engine/pieceTransform';
import { findRiders } from '../figures/riders';

/** Piezas que giran juntas alrededor de un eje. `axis` va en coordenadas de la escena: `y` es arriba. */
export interface Spinner { blockIds: string[]; center: { x: number; y: number; h: number }; axis: [number, number, number] }

export const PROPELLER = 'avi-07-propeller-front';
/** Aspas que giran acostadas. */
export const ROTORS = new Set(['avi-10-heli-rotor', 'MECH-05']);
export const TURNTABLE = 'MECH-02';

export const isUpright = (block: BlockInstance) => (block.rotationX || 0) % 360 === 0 && (block.rotationY || 0) % 360 === 0;
export const sizeOf = (block: BlockInstance) =>
  getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
export const baseOf = (block: BlockInstance) => block.z || 0;
export const topOf = (block: BlockInstance) => baseOf(block) + sizeOf(block).h;

export function centerOf(block: BlockInstance): Point2D {
  const { w, d } = sizeOf(block);
  return { x: block.x + w / 2, y: block.y + d / 2 };
}

export const direction = (block: BlockInstance, x: number, y: number): Point2D => {
  const [dx, dy] = rotateLocalVector([x, y, 0], block.rotation);
  return { x: dx, y: dy };
};

/** Todo lo que está sobre `block` y caería sin él, dentro de la misma nave. */
const above = (block: BlockInstance, group: BlockInstance[]) => findRiders([block.instanceId], group);

export function findSpinners(group: BlockInstance[]): Spinner[] {
  return group.filter(isUpright).flatMap((block): Spinner[] => {
    const center = { ...centerOf(block), h: baseOf(block) + sizeOf(block).h / 2 };
    if (block.blockDefinitionId === PROPELLER) {
      const { x, y } = direction(block, 0, -1);
      return [{ blockIds: [block.instanceId], center, axis: [x, 0, y] }];
    }
    if (ROTORS.has(block.blockDefinitionId)) {
      return [{ blockIds: [block.instanceId, ...above(block, group)], center, axis: [0, 1, 0] }];
    }
    if (block.blockDefinitionId !== TURNTABLE) return [];
    const riders = above(block, group);
    return riders.length > 0 ? [{ blockIds: riders, center, axis: [0, 1, 0] }] : [];
  });
}
