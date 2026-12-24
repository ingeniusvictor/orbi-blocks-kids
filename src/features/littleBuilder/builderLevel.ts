/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Complejidad adaptable: cuánto enseña el taller. No es un permiso ni depende de la edad;
 * cualquiera cambia de nivel con un toque y la construcción es siempre la misma.
 */

import { readStorage, writeStorage } from '../../shared/persistence/safeStorage';

/** En `false`, el juego abre siempre el taller completo, como antes. */
export const LITTLE_BUILDER_ENABLED = true;

export type BuilderLevel = 'little' | 'explorer';

const STORAGE_KEY = 'orbi_blocks_builder_level';

export function readBuilderLevel(): BuilderLevel {
  if (!LITTLE_BUILDER_ENABLED) return 'explorer';
  return readStorage(STORAGE_KEY) === 'explorer' ? 'explorer' : 'little';
}

export function writeBuilderLevel(level: BuilderLevel): void {
  writeStorage(STORAGE_KEY, level);
}

/** Con estas ocho se arma una casa, un árbol, una torre y un auto que anda. */
export const LITTLE_PIECES: readonly { id: string; label: string }[] = [
  { id: 'block_2x2', label: 'Bloque cuadrado' },
  { id: 'orbi_block_2x4', label: 'Bloque largo' },
  { id: 'block_alto_1x1', label: 'Columna' },
  { id: 'orbi_rampa_2x2', label: 'Rampa' },
  { id: 'block_ventana_2x2', label: 'Ventana' },
  { id: 'orbi_copa_arbol', label: 'Copa de árbol' },
  { id: 'motion-01-chassis-2x4', label: 'Ruedas del auto' },
  { id: 'motion-06-train-cab-2x2', label: 'Cabina del auto' }
];
