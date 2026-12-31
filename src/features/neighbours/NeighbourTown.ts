/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El vecindario de un mundo: se muda gente cuando hay casas, pasea, y cada tanto alguien pide algo
 * con un dibujo. No hay reloj a la vista ni nada que perder: si nadie lo hace, sigue paseando.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { getWorldFloor } from '../wholeWorld/worldFloor';
import { NeighbourCrowd } from './NeighbourCrowd';
import { findHomes, Ground, Neighbourhood, Visitor } from './neighbourhood';
import { chooseWish, NEIGHBOUR_LINES, Wish } from './wishes';

/** Lo que dice un vecino. `voice`: qué tan aguda es la suya. */
export interface NeighbourSaying { kind: 'hello' | 'wish' | 'thanks'; key: string; text: string; wish?: Wish; voice: number }

/** Suelos que se pisan aunque sean lisos: las calles. */
const ROAD = '#52607a';
/** Lo que está más alto que una persona no estorba al caminar. */
const HEAD_ROOM = 2.2;
const TIMES = { firstWish: 20, nextWish: 70, wishStays: 75, hello: 15 };

export interface TownMoment {
  camera: THREE.Camera;
  calm: boolean;
  /** Nadie pide ni saluda: se está llegando, jugando, con una pieza en la mano o alguien habla. */
  quiet: boolean;
  /** ENERGY o su vehículo, en casillas. */
  visitor: Visitor | null;
}

export class NeighbourTown {
  onSay: (saying: NeighbourSaying | null) => void = () => {};
  readonly crowd: NeighbourCrowd;
  readonly hood = new Neighbourhood();
  private blocks: BlockInstance[] = [];
  private asking: { wish: Wish; personId: string; had: number; until: number } | null = null;
  /** Quien dijo lo último: su globo lo sigue. */
  private speakerId: string | null = null;
  private clock = 0;
  private wishAt = Infinity;
  private helloAt = 0;
  private checkAt = Infinity;
  private turn = 0;
  private lastWish: string | undefined;
  private opened = false;
  private newcomer: string | null = null;
  private readonly liquid: { x: number; y: number }[] = [];

  constructor(worldId: string, private readonly columns: number, private readonly rows: number) {
    this.crowd = new NeighbourCrowd(columns, rows);
    const floor = getWorldFloor(worldId);
    floor.cells.forEach(({ smooth, color }, i) => { if (smooth && color !== ROAD) this.liquid.push({ x: i % floor.columns, y: Math.floor(i / floor.columns) }); });
  }

  /** Cambió la creación. `obstacles`: lo que ya estaba en el mundo, en casillas. */
  settle(blocks: BlockInstance[], obstacles: readonly { polygon: { x: number; y: number }[] }[]): void {
    const before = this.blocks;
    this.blocks = blocks;
    const ground = new Ground(this.columns, this.rows);
    this.liquid.forEach(({ x, y }) => ground.block(x, y, x + 1, y + 1));
    obstacles.forEach(({ polygon }) => {
      const [xs, ys] = [polygon.map(({ x }) => x), polygon.map(({ y }) => y)];
      ground.block(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    });
    blocks.forEach(block => {
      if ((block.z || 0) >= HEAD_ROOM) return;
      const { w, d } = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
      ground.block(block.x, block.y, block.x + w, block.y + d);
    });
    const arrived = this.hood.settle(findHomes(blocks, ground), ground);
    // Al abrir una creación ya vivían ahí: solo saluda quien se muda ahora
    if (this.opened && arrived.length > 0) this.newcomer = arrived[0].id;
    this.opened = true;
    if (this.hood.people.length > 0 && this.wishAt === Infinity) this.wishAt = this.clock + TIMES.firstWish;
    if (!this.asking) return;
    // Contar en una ciudad enorme cuesta: al arrastrar algo se espera a que quede quieto
    if (blocks.length > before.length) this.check(before);
    else this.checkAt = this.clock + 0.6;
  }

  update(elapsed: number, moment: TownMoment): void {
    const time = Math.min(elapsed, 0.05);
    this.clock += time;
    const { camera, calm, quiet, visitor } = moment;
    const eye = { x: camera.position.x + this.columns / 2, y: camera.position.z + this.rows / 2 };
    this.hood.update(time, eye, visitor, calm);
    this.crowd.draw(this.hood.people);
    if (this.asking && this.clock > this.checkAt) this.check(this.blocks);
    if (this.asking) {
      const gone = !this.hood.people.some(({ id }) => id === this.asking!.personId);
      if (gone || this.clock > this.asking.until) this.forget();
      return;
    }
    if (quiet) {
      // Lo que no se pudo decir a tiempo ya no se dice: nada se acumula
      this.wishAt = Math.max(this.wishAt, this.clock + 5);
      return;
    }
    if (this.newcomer && this.clock > this.helloAt) {
      const person = this.hood.people.find(({ id }) => id === this.newcomer);
      this.newcomer = null;
      if (person) {
        this.helloAt = this.clock + TIMES.hello;
        this.wishAt = Math.max(this.wishAt, this.clock + 12);
        this.speak(person.id, { kind: 'hello', key: 'hello', text: NEIGHBOUR_LINES.hello });
      }
      return;
    }
    if (this.clock < this.wishAt) return;
    const inView = (person: { x: number; y: number }) => {
      const { x, y, z } = this.crowd.toScene(person).setY(1.6).project(camera);
      return z < 1 && Math.abs(x) < 0.75 && y > -0.35 && y < 0.55;
    };
    const person = this.hood.findAsker(inView);
    this.wishAt = this.clock + 3;
    if (!person) return;
    const wish = chooseWish(this.blocks, this.turn++, this.lastWish);
    this.lastWish = wish.id;
    this.hood.ask(person);
    this.asking = { wish, personId: person.id, had: wish.count(this.blocks), until: this.clock + TIMES.wishStays };
    this.speak(person.id, { kind: 'wish', key: wish.id, text: wish.text, wish });
  }

  /** Sobre la cabeza de quien habló. */
  getSpeaker(): THREE.Vector3 | null {
    return this.speakerId ? this.crowd.getHead(this.speakerId) : null;
  }

  dispose(): void {
    this.crowd.dispose();
  }

  private speak(personId: string, saying: Omit<NeighbourSaying, 'voice'>): void {
    this.speakerId = personId;
    const look = this.hood.people.find(({ id }) => id === personId)?.look ?? 0;
    this.onSay({ ...saying, voice: look % 3 === 2 ? 1.13 : look % 2 ? 0.94 : 1.03 });
  }

  private check(before: BlockInstance[]): void {
    this.checkAt = Infinity;
    if (this.asking && this.asking.wish.count(this.blocks) > this.asking.had) this.grant(before);
  }

  private forget(): void {
    if (this.asking) this.hood.release(this.asking.personId);
    this.asking = null;
    this.wishAt = this.clock + TIMES.nextWish;
    this.onSay(null);
  }

  private grant(before: BlockInstance[]): void {
    const { personId } = this.asking!;
    const known = new Set(before.map(({ instanceId }) => instanceId));
    const fresh = this.blocks.filter(({ instanceId }) => !known.has(instanceId));
    const at = fresh.length > 0 ? { x: fresh.reduce((sum, { x }) => sum + x, 0) / fresh.length, y: Math.max(...fresh.map(({ y }) => y)) + 2 } : null;
    this.asking = null;
    this.wishAt = this.clock + TIMES.nextWish;
    this.hood.release(personId);
    this.hood.celebrate(personId, at);
    const i = this.turn % NEIGHBOUR_LINES.thanks.length;
    this.speak(personId, { kind: 'thanks', key: `thanks${i + 1}`, text: NEIGHBOUR_LINES.thanks[i] });
  }
}
