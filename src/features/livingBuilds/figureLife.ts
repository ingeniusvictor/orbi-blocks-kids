/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo construido responde cuando se lo toca o cuando ENERGY se acerca: el pato salta, la fuente
 * tira agua, el semáforo cambia. Mueve solo los dibujos y los deja exactamente donde estaban.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { findFlyers } from '../flight/flyerAssembly';
import { findSpinners, Spinner } from '../flight/spinners';
import { findVehicles } from './vehicleAssembly';

type Move = 'hop' | 'sway' | 'rock' | 'stomp' | 'shake';
export type LifeSound =
  | 'quack' | 'bark' | 'roar' | 'robot' | 'giggle' | 'splash' | 'bell' | 'horn' | 'whistle' | 'siren'
  | 'ship' | 'rustle' | 'chime' | 'whirr' | 'whoosh' | 'boing' | 'beep';

interface Burst { colors: string[]; count: number; up: number; spread: number; gravity: number; size: number; seconds: number }

export interface Reaction { sound: LifeSound; move?: Move; door?: boolean; lights?: boolean; burst?: Burst }

const WATER: Burst = { colors: ['#00e5ff', '#8be9ff', '#ffffff'], count: 60, up: 7, spread: 2.2, gravity: 12, size: 0.25, seconds: 2.6 };
const LEAVES: Burst = { colors: ['#a6ff00', '#54d62c', '#d8ff7a'], count: 16, up: 2, spread: 2.6, gravity: 2.4, size: 0.2, seconds: 0.4 };
const PETALS: Burst = { colors: ['#ff2bd6', '#ffd60a', '#ff315a', '#8b5cff'], count: 20, up: 3.4, spread: 2, gravity: 3, size: 0.17, seconds: 0.4 };
const STEAM: Burst = { colors: ['#ffffff', '#e8eefc'], count: 12, up: 3, spread: 0.7, gravity: -0.6, size: 0.3, seconds: 1.2 };
const FIRE: Burst = { colors: ['#ff6a00', '#ffd60a', '#ff315a'], count: 26, up: 1.2, spread: 3.4, gravity: 1, size: 0.26, seconds: 0.8 };

/** Cada figura lista responde a su manera. Las que faltan no hacen nada. */
const FIGURES: Record<string, Reaction> = {
  house: { sound: 'bell', door: true }, apartments: { sound: 'bell', door: true }, castle: { sound: 'chime', door: true },
  shop: { sound: 'bell', move: 'hop' }, bridge: { sound: 'boing', move: 'sway' },
  fountain: { sound: 'splash', burst: WATER }, 'traffic-light': { sound: 'beep', lights: true }, lamp: { sound: 'chime', lights: true },
  'orbi-train-starter': { sound: 'whistle', move: 'hop', burst: STEAM }, car: { sound: 'horn', move: 'hop' }, bus: { sound: 'horn', move: 'hop' },
  'dump-truck': { sound: 'horn', move: 'hop' }, 'fire-truck': { sound: 'siren', move: 'hop' },
  'orbi-airplane-starter': { sound: 'whirr' }, helicopter: { sound: 'whirr' }, rocket: { sound: 'whoosh', move: 'shake', burst: FIRE },
  'furnished-house': { sound: 'bell', door: true }, bed: { sound: 'boing', move: 'hop' }, sofa: { sound: 'boing', move: 'hop' },
  table: { sound: 'giggle', move: 'hop' }, kitchen: { sound: 'whistle', burst: STEAM }, television: { sound: 'robot', lights: true },
  bookcase: { sound: 'rustle', move: 'sway' }, bathtub: { sound: 'splash', burst: WATER }, 'desk-lamp': { sound: 'chime', lights: true },
  boat: { sound: 'ship', move: 'rock' }, lighthouse: { sound: 'chime', lights: true },
  tree: { sound: 'rustle', move: 'sway', burst: LEAVES }, 'big-tree': { sound: 'rustle', move: 'sway', burst: LEAVES },
  flower: { sound: 'chime', move: 'sway', burst: PETALS }, garden: { sound: 'chime', move: 'sway', burst: PETALS },
  slide: { sound: 'boing', move: 'hop' }, duck: { sound: 'quack', move: 'hop' }, dog: { sound: 'bark', move: 'hop' },
  dinosaur: { sound: 'roar', move: 'stomp' }, robot: { sound: 'robot', move: 'hop' }
};

const EYES = 'CREATURE-01';
const DOOR = 'HABITAT-01';

/** Qué hace un conjunto de piezas. Lo armado a mano también vive si tiene ojos, puerta, ruedas o algo que gire. */
export function getReaction(group: BlockInstance[]): Reaction | null {
  const type = group[0]?.starterBuildType;
  if (type && FIGURES[type] && group.every(block => block.starterBuildType === type)) return FIGURES[type];
  const has = (id: string) => group.some(block => block.blockDefinitionId === id);
  if (has(EYES)) return { sound: 'giggle', move: 'hop' };
  if (findFlyers(group).length > 0 || findSpinners(group).length > 0) return { sound: 'whirr' };
  if (findVehicles(group).length > 0) return { sound: 'horn', move: 'hop' };
  if (has(DOOR)) return { sound: 'bell', door: true };
  return null;
}

const SECONDS: Record<Move, number> = { hop: 1.3, sway: 2.2, rock: 2.8, stomp: 1.9, shake: 1.4 };
const LIGHT_SECONDS = 3.2;
const DOOR_SECONDS = 2.6;
const SPIN_SECONDS = 3;
const MAX_FRAME_TIME = 0.1;

/** Cómo está la figura en ese momento: cuánto sube y cuánto se inclina a cada lado. */
export function getLifePose(move: Move, t: number): { lift: number; tiltX: number; tiltZ: number } {
  const total = SECONDS[move];
  if (t <= 0 || t >= total) return { lift: 0, tiltX: 0, tiltZ: 0 };
  const left = 1 - t / total;
  const wave = (perSecond: number) => Math.sin(t * perSecond * Math.PI * 2);
  if (move === 'hop') return { lift: Math.abs(Math.sin(t / total * Math.PI * 3)) * 0.9 * Math.sqrt(left), tiltX: 0, tiltZ: wave(1.15) * 0.07 * left };
  if (move === 'stomp') return { lift: Math.abs(Math.sin(t / total * Math.PI * 4)) * 0.45 * left, tiltX: 0, tiltZ: wave(1.05) * 0.1 * left };
  if (move === 'sway') return { lift: 0, tiltX: wave(0.9) * 0.05 * left, tiltZ: wave(0.7) * 0.07 * left };
  if (move === 'rock') return { lift: Math.sin(t / total * Math.PI) * 0.15, tiltX: wave(0.7) * 0.12 * left, tiltZ: wave(0.45) * 0.05 * left };
  return { lift: Math.sin(t / total * Math.PI) * 0.35, tiltX: wave(5) * 0.012, tiltZ: wave(6) * 0.012 };
}

interface Playing {
  key: string;
  reaction: Reaction;
  ids: string[];
  rest: Map<string, THREE.Vector3>;
  pivot: THREE.Vector3;
  top: number;
  spinners: { ids: Set<string>; center: THREE.Vector3; axis: THREE.Vector3 }[];
  /** Piezas que se encienden, de a una o todas juntas. */
  lights: string[];
  together: boolean;
  borrowed: { mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }[];
  t: number;
  total: number;
}

interface Drop { at: THREE.Vector3; speed: THREE.Vector3; gravity: number; size: number; age: number; wait: number }
const DROPS = 120;
const DROP_LIFE = 1.5;

export class FigureLife {
  private readonly playing = new Map<string, Playing>();
  private readonly drops: Drop[] = [];
  private readonly spray: THREE.InstancedMesh;
  private next = 0;

  constructor(
    private readonly scene: THREE.Object3D,
    private readonly getPiece: (id: string) => THREE.Object3D | undefined,
    private readonly say: (sound: LifeSound) => void
  ) {
    this.spray = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 7), new THREE.MeshLambertMaterial({ emissive: 0x2a2a2a }), DROPS
    );
    const [hidden, white] = [new THREE.Matrix4().makeScale(0, 0, 0), new THREE.Color(1, 1, 1)];
    for (let i = 0; i < DROPS; i++) {
      this.spray.setMatrixAt(i, hidden);
      this.spray.setColorAt(i, white);
      this.drops.push({ at: new THREE.Vector3(), speed: new THREE.Vector3(), gravity: 0, size: 0, age: DROP_LIFE, wait: 0 });
    }
    this.spray.frustumCulled = false;
    this.spray.raycast = () => {};
    this.spray.visible = false;
    scene.add(this.spray);
  }

  /** Despierta un conjunto. `outside`: no toca las puertas, que durante el paseo se abren solas. Devuelve si hizo algo. */
  play(group: BlockInstance[], tableWidth: number, tableDepth: number, { calm = false, outside = false } = {}): boolean {
    const reaction = getReaction(group);
    if (!reaction || (outside && reaction.door)) return false;
    const key = group[0].assemblyId ?? group[0].instanceId;
    if (this.playing.has(key)) return false;
    this.say(reaction.sound);

    const ids = group.map(block => block.instanceId);
    const box = new THREE.Box3();
    const rest = new Map<string, THREE.Vector3>();
    group.forEach(block => {
      const piece = this.getPiece(block.instanceId);
      if (!piece) return;
      const { w, d, h } = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
      const { x, y, z } = piece.position;
      rest.set(block.instanceId, piece.position.clone());
      box.expandByPoint(new THREE.Vector3(x - w / 2, y, z - d / 2)).expandByPoint(new THREE.Vector3(x + w / 2, y + h, z + d / 2));
    });
    if (rest.size === 0) return false;
    const pivot = box.getCenter(new THREE.Vector3()).setY(box.min.y);
    if (reaction.burst && !calm) this.burst(reaction.burst, new THREE.Vector3(pivot.x, box.max.y, pivot.z), reaction.burst === FIRE ? pivot : null);

    const toScene = ({ center }: Spinner) => new THREE.Vector3(center.x - tableWidth / 2, center.h, center.y - tableDepth / 2);
    const spinners = reaction.sound === 'whirr' && !calm
      ? findSpinners(group).map(spinner => ({ ids: new Set(spinner.blockIds), center: toScene(spinner), axis: new THREE.Vector3(...spinner.axis) })) : [];
    const isTraffic = group[0].starterBuildType === 'traffic-light';
    const lights = !reaction.lights ? [] : group
      .filter(block => (isTraffic ? block.blockDefinitionId === 'soft-rounded-1x1' : block.colorId === 'foton'))
      .sort((a, b) => (a.z || 0) - (b.z || 0)).map(block => block.instanceId);
    const total = Math.max(
      reaction.move && !calm ? SECONDS[reaction.move] : 0, reaction.door ? DOOR_SECONDS : 0,
      lights.length ? LIGHT_SECONDS : 0, spinners.length ? SPIN_SECONDS : 0, 0.1
    );
    this.playing.set(key, {
      key, reaction: calm ? { ...reaction, move: undefined } : reaction, ids, rest, pivot, top: box.max.y,
      spinners, lights, together: !isTraffic, borrowed: [], t: 0, total
    });
    return true;
  }

  /** Devuelve si algo se movió en este fotograma. */
  update(elapsed: number): boolean {
    const time = Math.min(elapsed, MAX_FRAME_TIME);
    const moving = this.playing.size > 0;
    this.playing.forEach(life => {
      life.t += time;
      if (life.t >= life.total) this.finish(life);
      else this.pose(life);
    });
    this.moveDrops(time);
    return moving;
  }

  private pose(life: Playing): void {
    const { reaction, t } = life;
    const { lift, tiltX, tiltZ } = reaction.move ? getLifePose(reaction.move, t) : { lift: 0, tiltX: 0, tiltZ: 0 };
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ));
    // Arranca y termina suave: vueltas completas, para acabar justo donde partió
    const spin = THREE.MathUtils.smootherstep(t / SPIN_SECONDS, 0, 1) * Math.PI * 2 * 7;
    life.rest.forEach((rest, id) => {
      const piece = this.getPiece(id);
      if (!piece) return;
      piece.position.copy(rest);
      piece.quaternion.copy(turn);
      const spinner = life.spinners.find(({ ids }) => ids.has(id));
      if (spinner) {
        const own = new THREE.Quaternion().setFromAxisAngle(spinner.axis, spin);
        piece.position.sub(spinner.center).applyQuaternion(own).add(spinner.center);
        piece.quaternion.multiply(own);
      }
      piece.position.sub(life.pivot).applyQuaternion(turn).add(life.pivot);
      piece.position.y += lift;
      if (reaction.door) turnDoor(piece, Math.sin(Math.min(1, t / DOOR_SECONDS) * Math.PI) ** 0.5 * 1.7);
    });
    this.shine(life);
  }

  /** Enciende con un material prestado: las piezas iguales comparten el suyo. */
  private shine(life: Playing): void {
    if (life.lights.length === 0) return;
    this.giveBack(life);
    const phase = life.t / life.total;
    const power = Math.sin(phase * Math.PI) ** 0.5;
    const chosen = life.together ? life.lights : [life.lights[Math.min(life.lights.length - 1, Math.floor(phase * life.lights.length))]];
    chosen.forEach(id => this.getPiece(id)?.traverse(part => {
      if (!(part instanceof THREE.Mesh) || part.userData.isCollision || !(part.material instanceof THREE.MeshStandardMaterial)) return;
      const material = part.material.clone();
      material.emissive.copy(material.color);
      material.emissiveIntensity = 0.25 + 0.75 * power;
      life.borrowed.push({ mesh: part, material: part.material });
      part.material = material;
    }));
  }

  private giveBack(life: Playing): void {
    life.borrowed.forEach(({ mesh, material }) => {
      (mesh.material as THREE.Material).dispose();
      mesh.material = material;
    });
    life.borrowed = [];
  }

  private finish(life: Playing): void {
    this.giveBack(life);
    life.rest.forEach((rest, id) => {
      const piece = this.getPiece(id);
      if (!piece) return;
      piece.position.copy(rest);
      piece.rotation.set(0, 0, 0);
      if (life.reaction.door) turnDoor(piece, 0);
    });
    this.playing.delete(life.key);
  }

  /** Deja todo en su lugar exacto de inmediato, por ejemplo al empezar a arrastrar. */
  stop(): void {
    this.playing.forEach(life => this.finish(life));
  }

  private burst({ colors, count, up, spread, gravity, size, seconds }: Burst, top: THREE.Vector3, base: THREE.Vector3 | null): void {
    for (let i = 0; i < count; i++) {
      const drop = this.drops[this.next];
      // Repartidas en espiral: parejo sin necesitar azar
      const angle = i * 2.39996;
      const out = spread * (0.35 + 0.65 * ((i * 0.618) % 1));
      drop.at.copy(base ?? top);
      drop.speed.set(Math.cos(angle) * out, up * (0.75 + 0.25 * ((i * 0.382) % 1)), Math.sin(angle) * out);
      Object.assign(drop, { gravity, size: size * (0.7 + 0.6 * ((i * 0.27) % 1)), age: 0, wait: (i / count) * seconds });
      this.spray.setColorAt(this.next, new THREE.Color(colors[i % colors.length]));
      this.next = (this.next + 1) % DROPS;
    }
    if (this.spray.instanceColor) this.spray.instanceColor.needsUpdate = true;
    this.spray.visible = true;
  }

  private moveDrops(time: number): void {
    if (!this.spray.visible) return;
    const matrix = new THREE.Matrix4();
    let alive = false;
    this.drops.forEach((drop, i) => {
      if (drop.age >= DROP_LIFE) return;
      alive = true;
      if (drop.wait > 0) {
        drop.wait -= time;
        return;
      }
      drop.age = Math.min(DROP_LIFE, drop.age + time);
      drop.speed.y -= drop.gravity * time;
      drop.at.addScaledVector(drop.speed, time);
      const t = drop.age / DROP_LIFE;
      const scale = drop.at.y < 0 ? 0 : drop.size * Math.min(1, t * 8) * Math.sqrt(1 - t);
      this.spray.setMatrixAt(i, matrix.makeScale(scale, scale, scale).setPosition(drop.at));
    });
    this.spray.instanceMatrix.needsUpdate = true;
    this.spray.visible = alive;
  }

  dispose(): void {
    this.stop();
    this.scene.remove(this.spray);
    this.spray.geometry.dispose();
    (this.spray.material as THREE.Material).dispose();
    this.spray.dispose();
  }
}

function turnDoor(piece: THREE.Object3D, angle: number): void {
  piece.traverse(part => { if (part.userData.isDoorLeaf) part.rotation.y = angle; });
}
