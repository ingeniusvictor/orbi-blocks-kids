/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Qué hay de nuevo en el mundo para que el héroe vaya a mirarlo.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { HeroNews } from './livingHero';

/** Una figura entera, o tantas piezas puestas de a una, merecen un aplauso. */
const BIG = 5;
const MANY = 12;

const toSight = (indexes: number[], areas: THREE.Box2[], tops: number[]): { at: THREE.Vector3; radius: number } => {
  const box = new THREE.Box2();
  indexes.forEach(i => box.union(areas[i]));
  const [center, size] = [box.getCenter(new THREE.Vector2()), box.getSize(new THREE.Vector2())];
  const top = Math.max(...indexes.map(i => tops[i]));
  return { at: new THREE.Vector3(center.x, top * 0.6, center.y), radius: Math.max(size.x, size.y) / 2 };
};

/**
 * `areas` y `tops` van en el mismo orden que `blocks`. Lo que ya estaba al abrir una creación no es
 * nuevo (`seen` es `null`), y mover o pintar una pieza tampoco.
 */
export function getHeroNews(
  blocks: readonly BlockInstance[], areas: THREE.Box2[], tops: number[], seen: { ids: Set<string>; loose: number } | null
): { news: HeroNews | null; works: HeroNews[]; loose: number } {
  const groups = new Map<string, number[]>();
  const alone: number[] = [];
  const fresh: number[] = [];
  blocks.forEach((block, i) => {
    if (block.assemblyId) groups.set(block.assemblyId, [...(groups.get(block.assemblyId) ?? []), i]);
    else alone.push(i);
    if (seen && !seen.ids.has(block.instanceId)) fresh.push(i);
  });
  const works = [...groups.values()].map(group => ({ ...toSight(group, areas, tops), big: group.length >= BIG }));
  if (alone.length > 0) works.push({ ...toSight(alone.slice(-6), areas, tops), big: false });
  let loose = seen?.loose ?? 0;
  if (fresh.length === 0) return { news: null, works, loose };
  // Deshacer un borrado grande también trae muchas piezas: igual vale una mirada
  if (fresh.length < BIG) loose += fresh.length;
  const many = loose >= MANY;
  if (many) loose = 0;
  return { news: { ...toSight(fresh, areas, tops), big: fresh.length >= BIG || many }, works, loose };
}
