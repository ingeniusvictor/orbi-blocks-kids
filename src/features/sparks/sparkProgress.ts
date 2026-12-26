/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Las chispas encontradas se recuerdan solo en este equipo, para verlas en el mapa. No abren ni
 * cierran nada, y cada paseo las vuelve a esconder.
 */

import { createSavedIds } from '../../shared/persistence/savedIds';

/** En `false`, el paseo y el mapa quedan como antes. */
export const SPARKS_ENABLED = true;

const found = createSavedIds('orbi_blocks_found_sparks');

export const readFoundSparks = (): ReadonlySet<string> => (SPARKS_ENABLED ? found.read() : new Set());
export const saveFoundSpark = found.add;
