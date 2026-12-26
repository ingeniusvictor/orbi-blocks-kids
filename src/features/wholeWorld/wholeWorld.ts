/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mundos enteros: en ellos no hay una mesa con paisaje alrededor, todo el suelo es para construir.
 * Las mesas siguen siendo mesas; el diseño original de cada mundo es ahora su centro.
 */

import { isEnergyWorld, resolveWorldProfile } from '../builder/worlds/energyWorlds/energyWorldRegistry';

/** En `false`, cada mundo vuelve a ser una mesa. Lo construido lejos del centro no cabría en ella. */
export const WHOLE_WORLDS_ENABLED = true;

/** Casillas de un mundo entero: diez veces la mesa. Es la medida que Block City ya tenía prevista. */
export const WORLD_COLUMNS = 96;
export const WORLD_ROWS = 80;

export interface GridSize { columns: number; rows: number }

export const isWholeWorld = (worldId: string): boolean =>
  WHOLE_WORLDS_ENABLED && (worldId === 'mesa-block-city' || isEnergyWorld(worldId));

export interface WorldHeart extends GridSize { x: number; y: number }

/** El diseño original, centrado en el mundo: ahí se empieza a construir y ahí está lo de antes. */
export function getHeart(worldId: string): WorldHeart {
  const { logicalColumns: columns, logicalRows: rows } = resolveWorldProfile(worldId);
  return { columns, rows, x: (WORLD_COLUMNS - columns) / 2, y: (WORLD_ROWS - rows) / 2 };
}
