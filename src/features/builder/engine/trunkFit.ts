/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance } from '../../../types';
import { calculateSupportHeight, getPlacementProfile, isPlacementValid3D } from './builderEngine3D';

/**
 * La copa mide 2x2 y el tronco 1x1: en la cuadrícula sus centros nunca coinciden y el árbol
 * queda torcido. Sobre un tronco solo, la copa se corre media casilla para compartir su eje.
 */
export const CANOPY_ID = 'orbi_copa_arbol';
const HALF = 0.5;

interface TrunkFitRequest {
  definitionId: string;
  /** Lugar de la cuadrícula al que iría la copa. */
  x: number;
  y: number;
  rotation: number;
  rotationX?: number;
  rotationY?: number;
  blocks: BlockInstance[];
  columns: number;
  rows: number;
  worldId?: string;
  /** La propia copa, cuando ya está puesta y se mueve. */
  instanceId?: string;
}

const profileOf = (block: BlockInstance) =>
  getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0);
const topOf = (block: BlockInstance) => (block.z || 0) + profileOf(block).dimensions.h;
const isSame = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Una pieza de 1x1 con un botón arriba. */
const isTrunk = (block: BlockInstance) => {
  const { dimensions, topAttachCells } = profileOf(block);
  return dimensions.w === 1 && dimensions.d === 1 && topAttachCells.length === 1;
};
export const isCenteredCanopy = (block: BlockInstance) => block.blockDefinitionId === CANOPY_ID && !Number.isInteger(block.x);

/** `true` si la copa comparte eje con un tronco cuya cara superior está justo debajo. */
export function isOnTrunk(definitionId: string, x: number, y: number, z: number, blocks: BlockInstance[], instanceId = ''): boolean {
  return definitionId === CANOPY_ID && blocks.some(block => block.instanceId !== instanceId
    && isSame(block.x - HALF, x) && isSame(block.y - HALF, y) && isSame(topOf(block), z) && isTrunk(block));
}

/** Dónde queda la copa centrada en su tronco (o en otra copa ya centrada), o `null` si va en la cuadrícula. */
export function fitOnTrunk(request: TrunkFitRequest): { x: number; y: number; z: number } | null {
  const { definitionId, x, y, rotation, rotationX = 0, rotationY = 0, columns, rows, worldId, instanceId = '' } = request;
  if (definitionId !== CANOPY_ID || rotation % 90 !== 0 || rotationX !== 0 || rotationY !== 0) return null;

  const blocks = request.blocks.filter(block => block.instanceId !== instanceId);
  const { w, d } = getPlacementProfile(definitionId, rotation).dimensions;
  const isUnder = (block: BlockInstance) => {
    const size = profileOf(block).dimensions;
    return block.x < x + w && x < block.x + size.w && block.y < y + d && y < block.y + size.d;
  };
  const under = blocks.filter(isUnder);
  const gridZ = calculateSupportHeight('', definitionId, x, y, rotation, blocks, 0, 0, columns, rows);

  const spots = under.flatMap(block => {
    const z = topOf(block);
    if (z < gridZ) return [];
    if (isCenteredCanopy(block)) return [{ x: block.x, y: block.y, z }];
    // Con otro apoyo a la misma altura la copa ya se sostiene en la cuadrícula
    const isAlone = under.every(other => other === block || !isSame(topOf(other), z));
    return isTrunk(block) && isAlone ? [{ x: block.x - HALF, y: block.y - HALF, z }] : [];
  }).sort((a, b) => b.z - a.z || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));

  return spots.find(spot =>
    isPlacementValid3D('', definitionId, spot.x, spot.y, spot.z, rotation, blocks, 0, 0, columns, rows, worldId)) ?? null;
}

/** Un paso con las flechas. Desde un tronco, la copa vuelve a la cuadrícula del lado hacia el que va. */
export function stepOnGrid(definitionId: string, from: number, step: number, isMoving = step !== 0): number {
  const to = from + step;
  if (definitionId !== CANOPY_ID || !isMoving || Number.isInteger(from)) return to;
  return step > 0 ? Math.ceil(to) : Math.floor(to);
}
