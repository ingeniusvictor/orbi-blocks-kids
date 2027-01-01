/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que le va pasando al juego en este aparato: toques que el sistema cortó y el último error. Solo
 * se muestra al adulto en «Este aparato», para poder ayudarlo con una foto. No se envía a ninguna parte.
 */

import VERSION from '../../../version.json';
import { readStorage, writeStorage } from '../persistence/safeStorage';

const KEY = 'orbi_blocks_last_error';
const MOST_LETTERS = 180;

const touches = { all: 0, cut: 0, fingers: 0 };
const down = new Set<number>();

export const readTouches = (): Readonly<typeof touches> => touches;
export const readLastError = (): string | null => readStorage(KEY);

/** Guarda solo el último, y solo cuando cambia: un error por cuadro no debe llenar nada. */
export function noteError(error: unknown, where = ''): void {
  const { message, stack } = error instanceof Error ? error : { message: String(error), stack: '' };
  const place = /([\w-]+\.js:\d+:\d+)/.exec(stack ?? '')?.[1] ?? '';
  const text = `v${VERSION.code} ${where} ${message} ${place}`.replace(/\s+/g, ' ').slice(0, MOST_LETTERS);
  if (text !== readLastError()) writeStorage(KEY, text);
}

export function watchDevice(): void {
  const count = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return;
    if (event.type === 'pointerdown') {
      if (event.isPrimary) down.clear();
      down.add(event.pointerId);
      touches.all++;
      touches.fingers = Math.max(touches.fingers, down.size);
    } else {
      down.delete(event.pointerId);
      if (event.type === 'pointercancel') touches.cut++;
    }
  };
  (['pointerdown', 'pointerup', 'pointercancel'] as const).forEach(type => window.addEventListener(type, count, { capture: true, passive: true }));
  window.addEventListener('error', event => noteError(event.error ?? event.message));
  window.addEventListener('unhandledrejection', event => noteError(event.reason));
}
