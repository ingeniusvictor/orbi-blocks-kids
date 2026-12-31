/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La vida de los vecinos: quién vive en cada casa, por dónde pasea y qué hace. Es solo cálculo; el
 * dibujo está en `NeighbourCrowd`. Nunca tocan las piezas: caminan por donde no hay nada.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';

export const MAX_NEIGHBOURS = 8;
const DOORS = ['HABITAT-01', 'orbi_marco_puerta_2x3'];
/** Una puerta suelta todavía no es una casa. */
const LEAST_PIECES = 5;
const WALK = 1.5;
const RUN = 4.2;
/** Medio cuerpo, con un poco de aire. */
const REACH = 0.45;

/** En casillas del mundo: `x` a lo ancho e `y` hacia el frente. */
export interface Place { x: number; y: number }
/** `out`: hacia dónde se sale. */
export interface Home extends Place { id: string; out: Place }

/** Por dónde se puede caminar, casilla por casilla. */
export class Ground {
  private readonly taken: Uint8Array;

  constructor(readonly columns: number, readonly rows: number) {
    this.taken = new Uint8Array(columns * rows);
  }

  block(x0: number, y0: number, x1: number, y1: number): void {
    for (let y = Math.max(0, Math.floor(y0 + 0.01)); y < Math.min(this.rows, y1 - 0.01); y++) {
      for (let x = Math.max(0, Math.floor(x0 + 0.01)); x < Math.min(this.columns, x1 - 0.01); x++) this.taken[y * this.columns + x] = 1;
    }
  }

  isFree(x: number, y: number, reach = REACH): boolean {
    if (x < 2 || y < 2 || x > this.columns - 2 || y > this.rows - 2) return false;
    return [[-reach, -reach], [reach, -reach], [-reach, reach], [reach, reach]].every(([dx, dy]) => !this.taken[Math.floor(y + dy) * this.columns + Math.floor(x + dx)]);
  }

  isClear(from: Place, to: Place): boolean {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 0.4);
    for (let i = 1; i <= steps; i++) if (!this.isFree(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps)) return false;
    return true;
  }

  /** El lugar libre más cercano, buscando en círculos. */
  findNear({ x, y }: Place, most = 9): Place | null {
    for (let away = 0; away <= most; away += 0.75) for (let i = 0; i < 12; i++) {
      const angle = i / 12 * Math.PI * 2;
      const spot = { x: x + Math.cos(angle) * away, y: y + Math.sin(angle) * away };
      if (this.isFree(spot.x, spot.y)) return spot;
    }
    return null;
  }
}

/** Cada casa con puerta es el hogar de alguien. Dos puertas de la misma casa cuentan una vez. */
export function findHomes(blocks: BlockInstance[], ground: Ground): Home[] {
  const homes: (Home & { assemblyId?: string })[] = [];
  const doors = blocks.filter(block => DOORS.includes(block.blockDefinitionId) && (block.z || 0) <= 1);
  for (const door of doors) {
    if (homes.length >= MAX_NEIGHBOURS) break;
    const { w, d } = getPlacementProfile(door.blockDefinitionId, door.rotation, door.rotationX || 0, door.rotationY || 0).dimensions;
    const [x, y] = [door.x + w / 2, door.y + d / 2];
    const around = blocks.filter(block => Math.abs(block.x - x) < 6 && Math.abs(block.y - y) < 6).length;
    const known = homes.some(home => (door.assemblyId && home.assemblyId === door.assemblyId) || Math.hypot(home.x - x, home.y - y) < 4.5);
    if (around <= LEAST_PIECES || known) continue;
    const across = w >= d ? { x: 0, y: 1 } : { x: 1, y: 0 };
    // Afuera es el lado donde antes se llega a un lugar libre
    for (let away = 1.2; away < 9; away += 0.5) {
      const side = [1, -1].find(way => ground.isFree(x + across.x * way * away, y + across.y * way * away));
      if (!side) continue;
      const out = { x: across.x * side, y: across.y * side };
      homes.push({ id: door.instanceId, x: x + out.x * away, y: y + out.y * away, out, assemblyId: door.assemblyId });
      break;
    }
  }
  return homes;
}

export type Doing = 'walk' | 'run' | 'stand' | 'wave' | 'chat' | 'cheer' | 'ask';

export interface Neighbour extends Place {
  id: string;
  /** Quién es: cuerpo, pelo y colores salen de aquí. */
  look: number;
  heading: number;
  doing: Doing;
  /** Segundos que le quedan a lo que hace. */
  left: number;
  goal: Place | null;
  home: Home;
  /** Cuánto se ve, de 0 a 1: entra y sale creciendo. */
  shown: number;
  /** Lleva la cuenta de sus pasos. */
  walked: number;
  t: number;
}

export interface Visitor extends Place { /** Un vehículo: hay que hacerse a un lado. */ wheels: boolean }

const turnTo = (from: number, to: number, most: number) => {
  const off = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, off));
};

export class Neighbourhood {
  readonly people: Neighbour[] = [];
  private homes: Home[] = [];
  private ground = new Ground(1, 1);
  private seed = 7;
  private moved = 0;

  private random(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Cambió lo construido. Devuelve a quienes acaban de mudarse. */
  settle(homes: Home[], ground: Ground): Neighbour[] {
    this.ground = ground;
    this.homes = homes;
    const newcomers: Neighbour[] = [];
    homes.forEach(home => {
      const old = this.people.find(person => person.home.id === home.id);
      if (old) { old.home = home; return; }
      const person: Neighbour = {
        id: home.id, look: this.moved++, x: home.x, y: home.y, heading: Math.atan2(home.out.y, home.out.x), doing: 'wave', left: 3.5, goal: null, home, shown: 0, walked: 0, t: this.random() * 9
      };
      this.people.push(person);
      newcomers.push(person);
    });
    // Si le construyeron encima, se corre al lugar libre más cercano
    this.people.forEach(person => {
      person.goal = person.goal && ground.isClear(person, person.goal) ? person.goal : null;
      if (ground.isFree(person.x, person.y)) return;
      const spot = ground.findNear(person) ?? person.home;
      [person.x, person.y] = [spot.x, spot.y];
    });
    return newcomers;
  }

  /** Alguien que pueda pedir algo ahora: que se vea y no esté en otra cosa. */
  findAsker(isInView: (person: Neighbour) => boolean): Neighbour | null {
    return this.people.find(person => person.shown > 0.9 && (person.doing === 'stand' || person.doing === 'walk') && isInView(person)) ?? null;
  }

  ask(person: Neighbour): void {
    Object.assign(person, { doing: 'ask', left: Infinity, goal: null });
  }

  /** Terminó de pedir, contento o no: sigue con su vida. */
  release(id: string): void {
    const person = this.people.find(other => other.id === id);
    if (person?.doing === 'ask') Object.assign(person, { doing: 'stand', left: 1 });
  }

  /** Todos festejan, y el que lo pidió va a ver. */
  celebrate(id: string | null, at: Place | null): void {
    this.people.forEach(person => { if (person.doing !== 'ask' || person.id === id) Object.assign(person, { doing: 'cheer', left: person.id === id ? 3.2 : 2 + this.random(), goal: null }); });
    const asker = this.people.find(person => person.id === id);
    const spot = at && this.ground.findNear(at, 7);
    if (asker && spot && this.ground.isClear(asker, spot)) asker.goal = spot;
  }

  /** `camera`: a quién saludan. `calm`: se quedan en su puerta, sin pasear. */
  update(time: number, camera: Place, visitor: Visitor | null, calm: boolean): void {
    for (let i = this.people.length - 1; i >= 0; i--) {
      const person = this.people[i];
      const stays = this.homes.some(({ id }) => id === person.home.id);
      person.shown = calm ? Number(stays) : Math.max(0, Math.min(1, person.shown + (stays ? 1 : -1) * time / 0.6));
      if (!stays && person.shown <= 0) { this.people.splice(i, 1); continue; }
      if (calm) {
        Object.assign(person, { x: person.home.x, y: person.home.y, heading: Math.atan2(person.home.out.y, person.home.out.x), doing: person.doing === 'ask' ? 'ask' : 'stand', goal: null, t: 0 });
        continue;
      }
      person.t += time;
      person.left -= time;
      this.live(person, time, camera, visitor);
    }
  }

  private live(person: Neighbour, time: number, camera: Place, visitor: Visitor | null): void {
    const near = visitor && Math.hypot(visitor.x - person.x, visitor.y - person.y);
    if (visitor && near !== null && visitor.wheels && near < 3.4 && person.doing !== 'run') {
      // Se hace a un lado, y nadie lo pasa a llevar
      const angle = Math.atan2(person.y - visitor.y, person.x - visitor.x);
      const spot = [0, 0.7, -0.7, 1.4, -1.4].map(turn => ({ x: person.x + Math.cos(angle + turn) * 3, y: person.y + Math.sin(angle + turn) * 3 })).find(place => this.ground.isClear(person, place));
      if (spot) Object.assign(person, { doing: 'run', goal: spot, left: 2 });
    } else if (visitor && near !== null && !visitor.wheels && near < 3.2 && (person.doing === 'walk' || person.doing === 'stand')) {
      Object.assign(person, { doing: 'wave', left: 2.4, goal: null });
    }
    const face = (to: Place) => { person.heading = turnTo(person.heading, Math.atan2(to.y - person.y, to.x - person.x), 5 * time); };
    if (person.doing === 'walk' || person.doing === 'run') {
      const { goal } = person;
      const away = goal ? Math.hypot(goal.x - person.x, goal.y - person.y) : 0;
      if (!goal || away < 0.12 || person.left <= 0) {
        this.rest(person);
        return;
      }
      face(goal);
      const step = Math.min(away, (person.doing === 'run' ? RUN : WALK) * time);
      const next = { x: person.x + (goal.x - person.x) / away * step, y: person.y + (goal.y - person.y) / away * step };
      if (!this.ground.isFree(next.x, next.y)) { this.rest(person); return; }
      person.x = next.x;
      person.y = next.y;
      person.walked += step;
      return;
    }
    if (person.doing === 'wave' || person.doing === 'ask' || person.doing === 'cheer') face(visitor ?? camera);
    if (person.left > 0) return;
    if (person.goal) { Object.assign(person, { doing: 'walk', left: 12 }); return; }
    this.chooseNext(person);
  }

  private rest(person: Neighbour): void {
    Object.assign(person, { doing: 'stand', goal: null, left: 1 + this.random() * 2.5 });
  }

  private chooseNext(person: Neighbour): void {
    const chance = this.random();
    const friend = this.people.find(other => other !== person && other.doing === 'stand' && Math.hypot(other.x - person.x, other.y - person.y) < 3);
    if (friend && chance < 0.55) {
      [[person, friend], [friend, person]].forEach(([one, other]) => Object.assign(one, { doing: 'chat', left: 4 + this.random() * 3, heading: Math.atan2(other.y - one.y, other.x - one.x) }));
      return;
    }
    if (chance > 0.86) { Object.assign(person, { doing: 'wave', left: 2.4 }); return; }
    for (let i = 0; i < 10; i++) {
      const angle = this.random() * Math.PI * 2;
      const away = 2.5 + this.random() * 8;
      // Pasea cerca de su casa
      const goal = { x: person.home.x + Math.cos(angle) * away, y: person.home.y + Math.sin(angle) * away };
      if (!this.ground.isFree(goal.x, goal.y) || !this.ground.isClear(person, goal)) continue;
      Object.assign(person, { doing: 'walk', goal, left: 12 });
      return;
    }
    this.rest(person);
  }
}
