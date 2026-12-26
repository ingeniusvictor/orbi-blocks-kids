/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los mundos con el núcleo encendido se recuerdan solo en este equipo. Encenderlos no abre ni
 * cierra nada: es una luz en el mapa.
 */

import { createSavedIds } from '../../shared/persistence/savedIds';

const lit = createSavedIds('orbi_blocks_lit_worlds');

export const readLitWorlds = lit.read;
export const lightWorld = lit.add;
