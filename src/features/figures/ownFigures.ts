/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * «Mis figuras»: lo que cada niño inventa y quiere volver a usar. Se guardan en el dispositivo, en
 * una base aparte para no tocar nunca la de las creaciones.
 */

import { useEffect, useState } from 'react';
import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { findFlyers } from '../flight/flyerAssembly';
import { findVehicles } from '../livingBuilds/vehicleAssembly';
import { Piece } from './brickwork';
import { moveTo } from './groupPlacement';

export interface OwnFigure {
  id: string;
  name: string;
  pieces: Piece[];
  /** Imagen en texto, hecha en el momento de guardarla. */
  photo: string;
  createdAt: number;
}

/** Más que esto ya no es una figura: es una ciudad, y para eso están las creaciones. */
export const MOST_PIECES = 400;
export const MOST_FIGURES = 60;

const DB_NAME = 'OrbiBlocksKidsFigures';
const STORE = 'figures';

let kept: OwnFigure[] = [];
let loading: Promise<OwnFigure[]> | null = null;
const listeners = new Set<() => void>();
const publish = (figures: OwnFigure[]) => {
  kept = [...figures].sort((a, b) => b.createdAt - a.createdAt);
  listeners.forEach(listener => listener());
};

/** Abre, hace una cosa y espera a que quede escrita de verdad. */
async function withStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  if (typeof indexedDB === 'undefined') throw new Error('Este navegador no guarda figuras');
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' }); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = db.transaction([STORE], mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function loadOwnFigures(): Promise<OwnFigure[]> {
  return loading ??= withStore<OwnFigure[]>('readonly', store => store.getAll())
    .then(figures => { publish(figures ?? []); return kept; })
    .catch(() => { loading = null; return kept; });
}

/** Lo que se pone en el estante no recuerda de dónde salió. */
export function toFigurePieces(blocks: readonly BlockInstance[]): Piece[] {
  return moveTo(blocks.map(({ blockDefinitionId, x, y, z, rotation, rotationX, rotationY, colorId, mirrored, jointValues }): Piece => ({
    blockDefinitionId, x, y, z: z || 0, rotation, colorId,
    ...(rotationX ? { rotationX } : {}), ...(rotationY ? { rotationY } : {}), ...(mirrored ? { mirrored } : {}), ...(jointValues ? { jointValues } : {})
  })), { x: 0, y: 0, z: 0 });
}

/** Un nombre que se entiende al leérselo: «Mi auto», «Mi casa 2». Nadie tiene que escribir. */
export function nameFigure(pieces: readonly Piece[], others: readonly OwnFigure[]): string {
  const blocks = pieces.map((piece, i) => ({ ...piece, instanceId: `own-${i}` } as BlockInstance));
  const has = (...ids: string[]) => blocks.some(({ blockDefinitionId }) => ids.includes(blockDefinitionId));
  const top = Math.max(...blocks.map(block => (block.z || 0) + getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions.h));
  const name = findFlyers(blocks).length > 0 ? 'Mi nave' : findVehicles(blocks).length > 0 ? 'Mi auto'
    : has('CREATURE-01') ? 'Mi amigo' : has('HABITAT-01', 'orbi_marco_puerta_2x3') ? 'Mi casa'
    : has('orbi_copa_arbol', 'NATURE-02') ? 'Mi árbol' : top >= 6 ? 'Mi torre' : 'Mi figura';
  const same = others.filter(figure => figure.name === name || figure.name.startsWith(`${name} `)).length;
  return same > 0 ? `${name} ${same + 1}` : name;
}

/** `false` si no quedó en el dispositivo: igual se puede usar mientras el juego esté abierto. */
export async function keepFigure(figure: OwnFigure): Promise<boolean> {
  await loadOwnFigures();
  publish([figure, ...kept.filter(({ id }) => id !== figure.id)]);
  try {
    await withStore('readwrite', store => { store.put(figure); });
    return true;
  } catch {
    return false;
  }
}

export async function forgetFigure(id: string): Promise<boolean> {
  try {
    await withStore('readwrite', store => { store.delete(id); });
  } catch {
    if (typeof indexedDB !== 'undefined') return false;
  }
  publish(kept.filter(figure => figure.id !== id));
  return true;
}

export async function forgetAllFigures(): Promise<boolean> {
  try {
    await withStore('readwrite', store => { store.clear(); });
  } catch {
    if (typeof indexedDB !== 'undefined') return false;
  }
  publish([]);
  return true;
}

export const createFigureId = (): string => `mia-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function useOwnFigures(): OwnFigure[] {
  const [figures, setFigures] = useState(kept);
  useEffect(() => {
    const refresh = () => setFigures(kept);
    listeners.add(refresh);
    refresh();
    void loadOwnFigures();
    return () => { listeners.delete(refresh); };
  }, []);
  return figures;
}
