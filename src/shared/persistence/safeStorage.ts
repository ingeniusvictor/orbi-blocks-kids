/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Acceso tolerante a localStorage. Puede no existir o lanzar SecurityError (navegación
 * privada, cookies bloqueadas, iframes, Node 25+), y eso nunca debe impedir jugar.
 */
function getStorage(): Storage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readStorage(key: string): string | null {
  try {
    return getStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Devuelve false si el valor no se pudo guardar. */
export function writeStorage(key: string, value: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
