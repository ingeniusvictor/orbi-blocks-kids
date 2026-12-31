/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pone a ENERGY en la escena, le abre las puertas y lo sigue con la cámara. No modifica la
 * creación: al salir, las puertas vuelven a quedar cerradas.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { PortalWorld } from '../multiverse/worlds';
import { findNearRide, RideSpot } from '../livingBuilds/rides';
import { SparkEvent, SparkHunt } from '../sparks/sparkHunt';
import { EnergyFigure, STRIDE } from './energyFigure';
import { BODY_HEIGHT, createWalkState, createWalkStateNear, STEP, stepWalk, WalkCommand, WalkEvent, WalkState } from './walkSimulation';
import { createWalkWorld, isBlocked, WalkWorld } from './walkWorld';

/** `right` y `forward` son relativos a la pantalla, de -1 a 1. */
export interface WalkInput {
  right: number;
  forward: number;
  jump: boolean;
  /** Giro de cámara pendiente, en radianes, pedido al arrastrar el dedo. */
  look: number;
  /** Se pidió una pista para encontrar la chispa. */
  hint: boolean;
}

export interface WalkSession {
  kind: 'walk';
  blocks: BlockInstance[];
  /** Casillas de la mesa por fila y columna. */
  cells: boolean[][];
  /** Dónde el suelo no tiene botones. */
  isSmooth?: WalkWorld['isSmooth'];
  input: { current: WalkInput };
  reducedMotion: boolean;
  /** En un mundo entero se mira más de frente, para ver lo que hay a lo lejos. */
  openWorld?: boolean;
  /** Dónde parte, si se acaba de bajar de algo. */
  start?: { x: number; y: number; heading: number };
  /** Vehículos y naves donde están ahora. */
  rides?: RideSpot[];
  /** Cambió lo que tiene al lado para subirse: su `id`, o `null`. */
  onNearRide?: (id: string | null) => void;
  /** Energía cuya chispa se esconde en este paseo. */
  spark?: Pick<PortalWorld, 'id' | 'hex'>;
  onEvent: (event: WalkEvent | SparkEvent | 'step' | 'door') => void;
}

export const createWalkInput = (): WalkInput => ({ right: 0, forward: 0, jump: false, look: 0, hint: false });

interface Door { id: string; x: number; y: number; h: number; open: number; side: number }

/** Distancia de la cámara a ENERGY. */
const DISTANCE = 6.6;
const MAX_FRAME_TIME = 0.1;
const CAMERA_TURN = 0.7;
const DOOR_REACH = 2;
const DOOR_ANGLE = 1.9;
/** Inclinaciones de cámara, de la preferida a la más alta. */
const TILTS = [0.5, 0.75, 1.0];
/** Con el mundo delante: más abajo y mirando por encima de ENERGY. */
const OPEN_WORLD_TILT = 0.24;
const OPEN_WORLD_LIFT = 1.3;
/** Desde dónde se mira cuando hay que apartar lo que tapa. */
const OPEN_TILT = 0.75;
/** Lo apartado tarda un poco en volver: así no parpadea al pasar junto a una pared. */
const COVERED_TIME = 0.4;

export class WalkRig {
  state: WalkState;
  readonly world: WalkWorld;
  /** Algo que da sombra cambió en este cuadro. */
  shadowsStale = false;
  readonly hunt: SparkHunt | null = null;
  private readonly figure: EnergyFigure;
  private readonly doors: Door[] = [];
  private readonly focus = new THREE.Vector3();
  private readonly place = new THREE.Vector3();
  private readonly gaze = new THREE.Vector3();
  private readonly tilts: number[];
  private yaw: number;
  private pending = 0;
  private steps = 0;
  private ready = false;
  private greeting = true;
  private nearRide: string | null = null;
  private covered = 0;
  private aside = new Set<string>();
  private readonly boxes = new Map<string, THREE.Box3>();

  constructor(
    private readonly session: WalkSession,
    private readonly getPiece: (id: string) => THREE.Object3D | undefined,
    private readonly tableWidth: number,
    private readonly tableDepth: number,
    scene: THREE.Object3D,
    camera: THREE.Camera
  ) {
    this.world = createWalkWorld(session.blocks, getPiece, session.cells, tableWidth, tableDepth, session.isSmooth);
    this.state = session.start ? createWalkStateNear(this.world, session.start) : createWalkState(this.world, session.blocks, {
      x: camera.position.x + tableWidth / 2, y: camera.position.z + tableDepth / 2
    });
    this.yaw = this.state.heading;
    this.tilts = session.openWorld ? [OPEN_WORLD_TILT, ...TILTS] : TILTS;
    if (session.spark) {
      const back = Math.cos(this.tilts[0]) * DISTANCE;
      this.hunt = new SparkHunt(session.spark, this.world, session.blocks, this.state, {
        x: this.state.x - Math.cos(this.yaw) * back,
        y: this.state.y - Math.sin(this.yaw) * back,
        h: this.state.h + BODY_HEIGHT * 0.8 + Math.sin(this.tilts[0]) * DISTANCE
      }, session.reducedMotion, tableWidth, tableDepth);
      scene.add(this.hunt.root);
    }
    // Recibe al niño mirándolo; al caminar se da vuelta. Si viene de un auto, ya se conocen
    if (session.start) this.greeting = false;
    else this.state.heading += Math.PI;
    this.figure = new EnergyFigure(session.reducedMotion);
    scene.add(this.figure.root);
    session.blocks.forEach(block => {
      const piece = getPiece(block.instanceId);
      if (piece) this.boxes.set(block.instanceId, new THREE.Box3().setFromObject(piece));
      const leaf = piece && getDoorLeaf(piece);
      if (!leaf) return;
      const at = leaf.getWorldPosition(new THREE.Vector3());
      this.doors.push({
        id: block.instanceId, x: at.x + tableWidth / 2, y: at.z + tableDepth / 2, h: at.y, open: 0, side: 1
      });
    });
  }

  update(elapsed: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3): void {
    const { input, onEvent } = this.session;
    const time = Math.min(elapsed, MAX_FRAME_TIME);
    this.shadowsStale = false;
    this.yaw += input.current.look;
    input.current.look = 0;

    this.pending += time;
    while (this.pending >= STEP) {
      const { state, events } = stepWalk(this.state, this.getCommand(), this.world);
      this.state = state;
      events.forEach(onEvent);
      this.pending -= STEP;
    }
    const steps = Math.floor(this.state.distance * STRIDE * 2);
    if (steps !== this.steps && this.state.grounded) onEvent('step');
    this.steps = steps;

    const x = this.state.x - this.tableWidth / 2;
    const z = this.state.y - this.tableDepth / 2;
    this.greeting = this.greeting && this.state.distance === 0 && this.state.grounded;
    this.figure.update(time, this.state, x, z, this.greeting);
    this.moveDoors(time);
    const near = findNearRide(this.session.rides ?? [], this.state);
    if (near !== this.nearRide) this.session.onNearRide?.(near);
    this.nearRide = near;
    this.followWithCamera(time, camera, target, x, z);
    if (input.current.hint) this.hunt?.showHint();
    input.current.hint = false;
    this.hunt?.update(time, this.state, camera, onEvent);
  }

  private getCommand(): WalkCommand {
    const { right, forward, jump } = this.session.input.current;
    // Al ir hacia un lado la cámara acompaña girando despacio. Con movimiento reducido no gira sola
    if (!this.session.reducedMotion) this.yaw += right * CAMERA_TURN * STEP;
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw);
    return { x: cos * forward - sin * right, y: sin * forward + cos * right, jump };
  }

  private moveDoors(time: number): void {
    this.doors.forEach(door => {
      // Los dibujos pueden rehacerse a mitad del paseo: se vuelven a buscar
      const piece = this.getPiece(door.id);
      const leaf = piece && getDoorLeaf(piece);
      if (!leaf) return;
      const near = Math.hypot(this.state.x - door.x, this.state.y - door.y) < DOOR_REACH
        && Math.abs(this.state.h + BODY_HEIGHT / 2 - door.h) < 2;
      if (near && door.open === 0) {
        // Se abre hacia el lado contrario al que llega ENERGY
        const from = leaf.parent!.worldToLocal(new THREE.Vector3(
          this.state.x - this.tableWidth / 2, door.h, this.state.y - this.tableDepth / 2
        ));
        door.side = from.z > 0 ? 1 : -1;
        this.session.onEvent('door');
      }
      const goal = Number(near);
      if (Math.abs(goal - door.open) > 0.01) this.shadowsStale = true;
      door.open = this.session.reducedMotion ? goal : door.open + (goal - door.open) * (1 - Math.exp(-time * 9));
      if (door.open < 0.01 && !near) door.open = 0;
      leaf.rotation.y = door.open * DOOR_ANGLE * door.side;
    });
  }

  private followWithCamera(
    time: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3, x: number, z: number
  ): void {
    // En pantallas verticales cabe menos a los lados: se mira desde más lejos
    const distance = DISTANCE * Math.max(1, 1.05 / camera.aspect);
    this.focus.set(x, this.state.h + BODY_HEIGHT * 0.8, z);
    const clear = this.tilts.find(tilt => this.isViewClear(tilt, distance));
    this.covered = clear === undefined ? COVERED_TIME : Math.max(0, this.covered - time);
    const open = this.covered > 0;
    const tilt = open ? OPEN_TILT : clear!;
    this.place.set(
      this.focus.x - Math.cos(this.yaw) * Math.cos(tilt) * distance,
      this.focus.y + Math.sin(tilt) * distance,
      this.focus.z - Math.sin(this.yaw) * Math.cos(tilt) * distance
    );
    this.setAside(open ? this.getCovering() : new Set());

    if (!this.ready) {
      this.ready = true;
      this.gaze.copy(target);
      if (this.session.reducedMotion) {
        this.gaze.copy(this.focus);
        camera.position.copy(this.place);
      }
    }
    camera.position.lerp(this.place, 1 - Math.exp(-time * 4));
    this.gaze.lerp(this.focus, 1 - Math.exp(-time * 7));
    target.copy(this.gaze);
    camera.lookAt(this.gaze.x, this.gaze.y + (this.session.openWorld ? OPEN_WORLD_LIFT : 0), this.gaze.z);
  }

  /** ¿Se ve a ENERGY desde ahí, sin piezas por delante? */
  private isViewClear(tilt: number, distance: number): boolean {
    const x = this.focus.x + this.tableWidth / 2, y = this.focus.z + this.tableDepth / 2;
    const flat = Math.cos(tilt), rise = Math.sin(tilt);
    for (let reach = 0.6; reach < distance; reach += 0.25) {
      const h = this.focus.y + rise * reach;
      if (h > this.world.top + 0.3) return true;
      const px = x - Math.cos(this.yaw) * flat * reach, py = y - Math.sin(this.yaw) * flat * reach;
      if (isBlocked(this.world, px, py, 0.2, h - 0.2, h + 0.2)) return false;
    }
    return true;
  }

  /** Piezas entre la cámara y ENERGY, en un cono que se abre hacia la cámara. */
  private getCovering(): Set<string> {
    const covering = new Set<string>();
    const point = new THREE.Vector3();
    const floor = this.state.h + 0.3;
    this.boxes.forEach((box, id) => {
      if (box.max.y <= floor) return;
      for (let t = 0; t <= 1; t += 1 / 16) {
        point.lerpVectors(this.focus, this.place, t);
        if (box.distanceToPoint(point) > 0.6 + t * 0.8) continue;
        covering.add(id);
        return;
      }
    });
    return covering;
  }

  /** Como en una casa de muñecas: se aparta lo que tapa y vuelve apenas deja de tapar. */
  private setAside(covering: Set<string>): void {
    const changed = covering.size !== this.aside.size || [...covering].some(id => !this.aside.has(id));
    this.shadowsStale = this.shadowsStale || changed;
    this.aside.forEach(id => {
      const piece = !covering.has(id) && this.getPiece(id);
      if (piece) piece.visible = true;
    });
    // En cada cuadro, porque el dibujo de una pieza puede rehacerse a mitad del paseo
    covering.forEach(id => {
      const piece = this.getPiece(id);
      if (piece) piece.visible = false;
    });
    this.aside = covering;
  }

  dispose(): void {
    this.figure.dispose();
    this.hunt?.dispose();
    this.setAside(new Set());
    this.doors.forEach(({ id }) => {
      const piece = this.getPiece(id);
      const leaf = piece && getDoorLeaf(piece);
      if (leaf) leaf.rotation.y = 0;
    });
  }
}

function getDoorLeaf(piece: THREE.Object3D): THREE.Object3D | undefined {
  let leaf: THREE.Object3D | undefined;
  piece.traverse(object => { if (object.userData.isDoorLeaf) leaf = object; });
  return leaf;
}
