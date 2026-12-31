/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Qué construcciones tienen un interior: un espacio cerrado por paredes y tapado por un techo.
 * Sirve igual para una casa lista que para una hecha a mano. Es solo cálculo: nunca cambia piezas.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { findRiders } from '../figures/riders';
import { getConnectedGroups } from '../livingBuilds/vehicleAssembly';

/** Un espacio interior, en casillas del mundo. */
export interface Room {
  x0: number; y0: number; x1: number; y1: number;
  /** Altura donde empieza el techo. */
  cut: number;
  /** Piezas que hay que apartar para ver adentro: el techo y todo lo que está encima. */
  roof: string[];
}

/** De aquí para arriba una pieza es techo; más abajo, pared o mueble. */
const HEAD = 2;

export function findRooms(blocks: BlockInstance[]): Room[] {
  if (blocks.length < 5) return [];
  const cells: { x: number; y: number; z: number; block: BlockInstance }[] = [];
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  blocks.forEach(block => {
    getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).occupiedCells.forEach(cell => {
      const [x, y] = [Math.floor(block.x + cell.x + 1e-6), Math.floor(block.y + cell.y + 1e-6)];
      cells.push({ x, y, z: Math.floor((block.z || 0) + cell.z + 1e-6), block });
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    });
  });
  // Con una casilla libre alrededor: desde ahí se recorre todo lo que está afuera
  x0--; y0--;
  const [w, d] = [x1 - x0 + 2, y1 - y0 + 2];
  const FREE = 0, WALL = 1, SEEN = 2;
  const map = new Uint8Array(w * d);
  const above = new Map<number, BlockInstance[]>();
  cells.forEach(({ x, y, z, block }) => {
    const at = (y - y0) * w + x - x0;
    if (z < HEAD) map[at] = WALL;
    else if ((block.z || 0) >= HEAD) above.set(at, [...(above.get(at) ?? []), block]);
  });
  const spread = (from: number): number[] => {
    const found = [from];
    map[from] = SEEN;
    for (let i = 0; i < found.length; i++) {
      const [x, y] = [found[i] % w, Math.floor(found[i] / w)];
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([nx, ny]) => {
        const next = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= d || map[next] !== FREE) return;
        map[next] = SEEN;
        found.push(next);
      });
    }
    return found;
  };
  spread(0);

  const rooms: Room[] = [];
  let groups: BlockInstance[][] | null = null;
  for (let at = 0; at < map.length; at++) {
    if (map[at] !== FREE) continue;
    const inside = spread(at);
    const covered = inside.filter(cell => above.has(cell));
    // Un patio con murallas no es un interior
    if (covered.length * 2 < inside.length) continue;
    const cover = new Set(covered.flatMap(cell => above.get(cell)!));
    const cut = Math.min(...[...cover].map(block => block.z || 0));
    groups ??= groupTogether(blocks);
    const roof = groups.filter(group => group.some(block => cover.has(block))).flat()
      .filter(block => (block.z || 0) >= cut).map(block => block.instanceId);
    const xs = inside.map(cell => cell % w + x0), ys = inside.map(cell => Math.floor(cell / w) + y0);
    rooms.push({
      x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs) + 1, y1: Math.max(...ys) + 1,
      cut, roof: [...new Set([...roof, ...findRiders(roof, blocks)])]
    });
  }
  return rooms;
}

/** Cada figura completa, y lo hecho a mano según lo que está encajado. */
function groupTogether(blocks: BlockInstance[]): BlockInstance[][] {
  const figures = new Map<string, BlockInstance[]>();
  const loose: BlockInstance[] = [];
  blocks.forEach(block => {
    if (!block.assemblyId) loose.push(block);
    else if (figures.has(block.assemblyId)) figures.get(block.assemblyId)!.push(block);
    else figures.set(block.assemblyId, [block]);
  });
  return [...figures.values(), ...getConnectedGroups(loose)];
}

/** ¿Está adentro? `margin` agranda el lugar: así, parado en la puerta, el techo no parpadea. */
export const isInside = (room: Room, x: number, y: number, h: number, margin = 0): boolean =>
  x > room.x0 - margin && x < room.x1 + margin && y > room.y0 - margin && y < room.y1 + margin && h < room.cut;
