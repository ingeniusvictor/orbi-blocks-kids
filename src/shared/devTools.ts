/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { readStorage } from './persistence/safeStorage';

/**
 * Herramientas internas (calibrador, diagnósticos, métricas WebGL). Están ocultas para
 * los niños; se activan abriendo el juego con `?dev=1` o con la clave `orbi_dev_tools`.
 */
export function areDevToolsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('dev') === '1' || readStorage('orbi_dev_tools') === '1';
}
