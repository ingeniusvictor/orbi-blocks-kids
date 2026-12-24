/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { installFakeIndexedDb } from './fakeIndexedDb';

/**
 * Node 25+ define su propio `localStorage` global, que vale `undefined` si no se inicia con
 * --localstorage-file y tapa el de jsdom. Un navegador real siempre expone uno, así que
 * las pruebas reciben un Storage en memoria únicamente cuando falta.
 */
if (typeof window !== 'undefined' && !window.localStorage) {
  const data = new Map<string, string>();
  const storage: Storage = {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(String(key)) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => { data.delete(String(key)); },
    setItem: (key, value) => { data.set(String(key), String(value)); }
  };
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true, writable: true });
}

// Igual con IndexedDB: jsdom no lo trae, y sin él el juego avisa, con razón, de que no guarda.
if (typeof window !== 'undefined' && !window.indexedDB) installFakeIndexedDb();
