/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance } from '../../types';
import {
  calculateSupportHeight, getPlacementProfile, isPlacementValid3D, isSupported3D
} from '../builder/engine/builderEngine3D';
import { validatePhysicalConnection } from '../builder/engine/physicalValidator';
import { fitOnTrunk } from '../builder/engine/trunkFit';

export interface FriendlySpotRequest {
  definitionId: string;
  rotation: number;
  /** Celda que tocó el niño (esquina de la pieza). */
  x: number;
  y: number;
  blocks: BlockInstance[];
  columns: number;
  rows: number;
  worldId: string;
  /** Lugares que se dejan libres, porque ahí va algo que se está armando. */
  keepFree?: readonly BlockInstance[];
  /** Hasta cuántas celdas de distancia se busca. */
  reach: number;
}

/** La misma comprobación de encaje que hace el taller al colocar: aquí nunca debe fallar después. */
function connects({ definitionId, rotation, x, y, blocks }: FriendlySpotRequest, z: number): boolean {
  if (z === 0) return true;
  const candidate: BlockInstance = {
    instanceId: 'friendly_spot', blockDefinitionId: definitionId, x, y, z, rotation,
    colorId: '', zIndex: 0, createdAt: 0, updatedAt: 0
  };
  return validatePhysicalConnection(candidate, [...blocks, candidate]).success;
}

/**
 * El lugar más cercano al toque donde la pieza cabe y queda apoyada, o `null`.
 * Un dedo pequeño rara vez acierta la celda exacta: se corrige en vez de rechazar.
 */
export function findFriendlySpot(request: FriendlySpotRequest): { x: number; y: number; z: number } | null {
  const { definitionId, rotation, blocks, columns, rows, worldId, reach, keepFree = [] } = request;
  const { w, d } = getPlacementProfile(definitionId, rotation, 0, 0).dimensions;
  const maxX = columns - w;
  const maxY = rows - d;
  const originX = Math.max(0, Math.min(maxX, Math.round(request.x)));
  const originY = Math.max(0, Math.min(maxY, Math.round(request.y)));

  const cells: { x: number; y: number; distance: number }[] = [];
  for (let y = Math.max(0, originY - reach); y <= Math.min(maxY, originY + reach); y++) {
    for (let x = Math.max(0, originX - reach); x <= Math.min(maxX, originX + reach); x++) {
      cells.push({ x, y, distance: Math.hypot(x - originX, y - originY) });
    }
  }
  cells.sort((a, b) => a.distance - b.distance);
  const kept = keepFree.map(piece => ({ x: piece.x, y: piece.y, ...getPlacementProfile(piece.blockDefinitionId, piece.rotation, 0, 0).dimensions }));

  for (const { x, y } of cells) {
    if (kept.some(spot => spot.x < x + w && x < spot.x + spot.w && spot.y < y + d && y < spot.y + spot.d)) continue;
    const trunk = fitOnTrunk({ definitionId, x, y, rotation, blocks, columns, rows, worldId });
    if (trunk && connects({ ...request, x: trunk.x, y: trunk.y }, trunk.z)) return trunk;
    const z = calculateSupportHeight('', definitionId, x, y, rotation, blocks, 0, 0, columns, rows);
    if (isPlacementValid3D('', definitionId, x, y, z, rotation, blocks, 0, 0, columns, rows, worldId)
      && isSupported3D('', definitionId, x, y, z, rotation, blocks)
      && connects({ ...request, x, y }, z)) {
      return { x, y, z };
    }
  }
  return null;
}
