/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que la app Android hace por el juego. En el navegador `window.OrbiApp` no existe.
 * El otro lado de este contrato es `android/src/…/MainActivity.java`.
 */

import { goBack } from './back';

interface NativeApp {
  /** Pide a la persona dónde guardar. Responde por `window.__orbiSaved`. */
  saveFile(name: string, text: string): void;
}

declare global {
  interface Window {
    OrbiApp?: NativeApp;
    /** Atrás de Android: `true` si el juego cerró algo. */
    __orbiBack?: () => boolean;
    __orbiSaved?: (saved: boolean) => void;
  }
}

export const isNativeApp = (): boolean => typeof window.OrbiApp?.saveFile === 'function';

export function listenToAndroid(): void {
  window.__orbiBack = goBack;
}

/** Guarda un archivo donde elija la persona. `false` si se arrepintió o no se pudo. */
export function saveFile(name: string, text: string): Promise<boolean> {
  if (isNativeApp()) {
    return new Promise(resolve => {
      window.__orbiSaved?.(false);
      window.__orbiSaved = saved => {
        window.__orbiSaved = undefined;
        resolve(saved);
      };
      window.OrbiApp!.saveFile(name, text);
    });
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  Object.assign(link, { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return Promise.resolve(true);
}
