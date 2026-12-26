/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los mundos con el núcleo encendido se recuerdan solo en este equipo. Encenderlos no abre ni
 * cierra nada: es una luz en el mapa.
 */

import { readStorage, writeStorage } from '../../shared/persistence/safeStorage';

const STORAGE_KEY = 'orbi_blocks_lit_worlds';

export function readLitWorlds(): ReadonlySet<string> {
  try {
    const saved: unknown = JSON.parse(readStorage(STORAGE_KEY) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function lightWorld(id: string): void {
  writeStorage(STORAGE_KEY, JSON.stringify([...new Set([...readLitWorlds(), id])]));
}
