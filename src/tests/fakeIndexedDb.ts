/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * IndexedDB mínimo en memoria para las pruebas: jsdom no lo trae y todo navegador real sí.
 */

import { BuildProject } from '../types';

export interface FakeDisk {
  /** `full`: la petición acierta y la transacción se cancela después, como en un disco lleno. */
  mode: 'works' | 'full' | 'blocked';
  projects: Map<string, BuildProject>;
}

export function installFakeIndexedDb(): FakeDisk {
  const disk: FakeDisk = { mode: 'works', projects: new Map() };
  const later = (fn: () => void) => queueMicrotask(fn);

  const beginTransaction = () => {
    const draft = new Map(disk.projects);
    const tx: any = { error: null };
    const request = (run: () => unknown) => {
      const req: any = { result: run() };
      later(() => {
        req.onsuccess?.();
        later(() => {
          if (disk.mode === 'full') {
            tx.error = new DOMException('sin espacio', 'QuotaExceededError');
            tx.onabort?.();
          } else {
            disk.projects = draft;
            tx.oncomplete?.();
          }
        });
      });
      return req;
    };
    // Como el de verdad, guarda y entrega copias
    tx.objectStore = () => ({
      put: (project: BuildProject) => request(() => draft.set(project.projectId, structuredClone(project))),
      delete: (id: string) => request(() => draft.delete(id)),
      clear: () => request(() => draft.clear()),
      get: (id: string) => request(() => structuredClone(draft.get(id))),
      getAll: () => request(() => structuredClone([...draft.values()]))
    });
    return tx;
  };

  Object.defineProperty(window, 'indexedDB', {
    configurable: true,
    value: {
      open: () => {
        const req: any = {
          result: { close: () => {}, transaction: beginTransaction },
          error: new DOMException('bloqueado', 'UnknownError')
        };
        later(() => (disk.mode === 'blocked' ? req.onerror?.() : req.onsuccess?.()));
        return req;
      }
    }
  });
  return disk;
}
