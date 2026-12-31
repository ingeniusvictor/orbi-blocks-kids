/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getFigure } from '../features/figures/figures';
import { moveTo } from '../features/figures/groupPlacement';
import { findHomes, Ground, MAX_NEIGHBOURS, Neighbourhood } from '../features/neighbours/neighbourhood';
import { NeighbourSaying, NeighbourTown, TownMoment } from '../features/neighbours/NeighbourTown';
import { chooseWish, getWishPhoto, WISHES } from '../features/neighbours/wishes';
import { WORLD_COLUMNS, WORLD_ROWS } from '../features/wholeWorld/wholeWorld';
import { BlockInstance } from '../types';

let made = 0;
const put = (id: string, x: number, y: number): BlockInstance[] => {
  const stamp = `f${made++}`;
  return moveTo(getFigure(id)!.pieces.map((piece, i) => ({ ...piece, instanceId: `${stamp}-${i}`, assemblyId: stamp, starterBuildType: id })), { x, y, z: 0 });
};
/** Lo mismo, hecho a mano: sin nada que diga qué figura es. */
const byHand = (blocks: BlockInstance[]) => blocks.map(({ assemblyId: _a, starterBuildType: _s, ...block }) => block);
const groundFor = (blocks: BlockInstance[]) => {
  const town = new NeighbourTown('mesa-gaia', WORLD_COLUMNS, WORLD_ROWS);
  town.settle(blocks, []);
  return town;
};

describe('Quién vive en cada casa', () => {
  it('una casa, un castillo y un edificio tienen gente; un árbol o una puerta suelta, no', () => {
    const ground = new Ground(WORLD_COLUMNS, WORLD_ROWS);
    ['house', 'castle', 'apartments'].forEach(id => expect(findHomes(put(id, 40, 36), ground), id).toHaveLength(1));
    ['tree', 'car', 'bridge'].forEach(id => expect(findHomes(put(id, 40, 36), ground), id).toHaveLength(0));
    expect(findHomes([put('house', 40, 36).find(({ blockDefinitionId }) => blockDefinitionId === 'HABITAT-01')!], ground)).toHaveLength(0);
    expect(findHomes(byHand(put('house', 40, 36)), ground)).toHaveLength(1);
  });

  it('salen por la puerta a un lugar libre, y nunca son una multitud', () => {
    const blocks = Array.from({ length: 12 }, (_, i) => put('house', 6 + (i % 4) * 14, 6 + Math.floor(i / 4) * 14)).flat();
    const town = groundFor(blocks);
    expect(town.hood.people).toHaveLength(MAX_NEIGHBOURS);
    town.hood.people.forEach(({ x, y }) => {
      const inside = blocks.some(block => (block.z || 0) < 2 && x > block.x - 0.2 && x < block.x + 0.8 && y > block.y - 0.2 && y < block.y + 0.8);
      expect(inside).toBe(false);
    });
    town.dispose();
  });
});

describe('Cómo viven', () => {
  const live = (hood: Neighbourhood, seconds: number, watch?: () => void, visitor: Parameters<Neighbourhood['update']>[2] = null, calm = false) => {
    for (let i = 0; i < seconds * 20; i++) { hood.update(1 / 20, { x: 48, y: 70 }, visitor, calm); watch?.(); }
  };

  it('pasean cerca de su casa sin atravesar nada', () => {
    const blocks = [...put('house', 40, 36), ...put('tree', 52, 40), ...put('castle', 24, 30)];
    const town = groundFor(blocks);
    const ground = new Ground(WORLD_COLUMNS, WORLD_ROWS);
    blocks.filter(({ z }) => (z || 0) < 2).forEach(block => ground.block(block.x, block.y, block.x + 1, block.y + 1));
    const doing = new Set<string>();
    live(town.hood, 240, () => town.hood.people.forEach(({ x, y, home, doing: now }) => {
      doing.add(now);
      expect(ground.isFree(x, y, 0.1)).toBe(true);
      expect(Math.hypot(x - home.x, y - home.y)).toBeLessThan(14);
    }));
    expect([...doing]).toEqual(expect.arrayContaining(['walk', 'stand', 'wave']));
    town.dispose();
  });

  it('se corren si viene un auto, saludan a ENERGY y se quedan quietos con movimiento reducido', () => {
    const town = groundFor(put('house', 40, 36));
    const [person] = town.hood.people;
    live(town.hood, 5);
    const car = { x: person.x + 1.5, y: person.y, wheels: true };
    live(town.hood, 2.5, undefined, car);
    expect(Math.hypot(person.x - car.x, person.y - car.y)).toBeGreaterThan(2.5);
    live(town.hood, 3);
    Object.assign(person, { doing: 'stand', left: 5, goal: null });
    live(town.hood, 0.2, undefined, { x: person.x + 2, y: person.y, wheels: false });
    expect(person.doing).toBe('wave');
    live(town.hood, 5, undefined, null, true);
    expect([person.x, person.y, person.doing]).toEqual([person.home.x, person.home.y, 'stand']);
    town.dispose();
  });

  it('si se borra la casa se va, y si le construyen encima se corre', () => {
    const house = put('house', 40, 36);
    const town = groundFor(house);
    const [person] = town.hood.people;
    live(town.hood, 2);
    const slab = { instanceId: 'losa', blockDefinitionId: 'block_2x2', colorId: 'foton', x: Math.floor(person.x) - 1, y: Math.floor(person.y), z: 0, rotation: 0 } as BlockInstance;
    town.settle([...house, slab], []);
    expect(person.x > slab.x - 0.4 && person.x < slab.x + 2.4 && person.y > slab.y - 0.4 && person.y < slab.y + 2.4).toBe(false);
    town.settle([slab], []);
    live(town.hood, 1);
    expect(town.hood.people).toHaveLength(0);
    town.dispose();
  });
});

describe('Lo que piden', () => {
  it('cada pedido tiene su foto y se cumple con la figura del dibujo, y con otra hecha a mano', () => {
    const base = put('house', 20, 20);
    WISHES.forEach(wish => {
      expect(existsSync(`public/${getWishPhoto(wish)}`), wish.id).toBe(true);
      const had = wish.count(base);
      const figure = put(wish.figure, 50, 50);
      expect(wish.count([...base, ...figure]), wish.id).toBeGreaterThan(had);
      expect(wish.count([...base, ...byHand(figure)]), `${wish.id} a mano`).toBeGreaterThan(had);
      expect(wish.text.split(' ').length).toBeLessThanOrEqual(9);
    });
  });

  it('prefiere lo que todavía no existe y no repite el pedido anterior', () => {
    const blocks = [...put('tree', 10, 10), ...put('car', 30, 10), ...put('duck', 50, 10)];
    for (let turn = 0; turn < 9; turn++) expect(['tree', 'car', 'friend']).not.toContain(chooseWish(blocks, turn).id);
    expect(chooseWish(blocks, 0, chooseWish(blocks, 0).id).id).not.toBe(chooseWish(blocks, 0).id);
  });

  const visit = () => {
    const camera = new THREE.PerspectiveCamera(45, 1.5, 0.1, 500);
    camera.position.set(0, 14, 24);
    camera.lookAt(-4, 0, 0);
    camera.updateMatrixWorld();
    const house = put('house', 40, 34);
    const town = groundFor(house);
    const heard: (NeighbourSaying | null)[] = [];
    town.onSay = said => heard.push(said);
    const moment: TownMoment = { camera, calm: false, quiet: false, visitor: null };
    const live = (seconds: number) => { for (let i = 0; i < seconds * 25; i++) town.update(1 / 25, moment); };
    return { house, town, heard, moment, live };
  };

  it('alguien pide, se cumple a la manera de cada uno, y dan las gracias', () => {
    const { house, town, heard, live } = visit();
    live(18);
    expect(heard).toEqual([]);
    live(40);
    expect(heard).toHaveLength(1);
    const wish = heard[0]!.wish!;
    town.settle([...house, ...byHand(put('flower', 60, 50))], []);
    expect(heard).toHaveLength(1);
    town.settle([...house, ...byHand(put(wish.figure, 56, 40))], []);
    live(1);
    expect(heard.map(said => said?.kind)).toEqual(['wish', 'thanks']);
    expect(town.getSpeaker()).not.toBeNull();
    // No pide otra cosa enseguida
    live(40);
    expect(heard).toHaveLength(2);
    town.dispose();
  });

  it('si nadie lo hace no pasa nada, y si hay algo en la mano no molesta', () => {
    const { heard, town, moment, live } = visit();
    moment.quiet = true;
    live(90);
    expect(heard).toEqual([]);
    moment.quiet = false;
    live(150);
    expect(heard.slice(0, 2).map(said => said?.kind ?? null)).toEqual(['wish', null]);
    expect(heard.length).toBeLessThanOrEqual(3);
    town.dispose();
  });

  it('quien se muda saluda; quien ya vivía ahí al abrir la creación, no', () => {
    const { house, heard, town, live } = visit();
    live(3);
    expect(heard).toEqual([]);
    live(13);
    town.settle([...house, ...put('house', 54, 34)], []);
    live(2);
    expect(heard.map(said => said?.kind)).toEqual(['hello']);
    town.dispose();
  });
});
