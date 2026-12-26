/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Una lista de nombres guardada solo en este equipo, que solo puede crecer.
 */

import { readStorage, writeStorage } from './safeStorage';

export function createSavedIds(key: string) {
  const read = (): ReadonlySet<string> => {
    try {
      const saved: unknown = JSON.parse(readStorage(key) ?? '[]');
      return new Set(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []);
    } catch {
      return new Set();
    }
  };
  return { read, add: (id: string): void => { writeStorage(key, JSON.stringify([...new Set([...read(), id])])); } };
}
