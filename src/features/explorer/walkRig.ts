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
import { addPieces, createWalkWorld, getGround, isBlocked, WalkWorld } from './walkWorld';
import { Ground, Spot } from '../figures/groupPlacement';
import { HeldFigure } from '../figures/HeldFigure';
import { findRooms, isInside, Room } from '../interiors/rooms';
import { carryTo, findSpotAhead } from '../walkBuild/buildAhead';

/** Un punto de lo que se ve, de -1 a 1. `y` crece hacia arriba. */
export interface Glance { x: number; y: number }

/** `right` y `forward` son relativos a la pantalla, de -1 a 1. */
export interface WalkInput {
  right: number;
  forward: number;
  jump: boolean;
  /** Giro de cámara pendiente, en radianes, pedido al arrastrar el dedo. */
  look: number;
  /** Se tocó el mundo: ENERGY camina hasta ahí. */
  goTo: Glance | null;
  /** Dedo que lleva a ENERGY, mientras no se levante. */
  lead: Glance | null;
  /** Dónde se ve ENERGY y cuánto ocupa a lo alto. Lo escribe el paseo. */
  seen: (Glance & { reach: number }) | null;
  /** Se pidió una pista para encontrar la chispa. */
  hint: boolean;
  /** Lo que ENERGY lleva para poner, o `null` si va con las manos libres. */
  hand: BlockInstance[] | null;
  /** Se pidió ponerlo. */
  place: boolean;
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
  /** Medidas del mundo. Sin ellas no se construye paseando. */
  ground?: Ground;
  /** Puso lo que llevaba: las piezas ya en su lugar. */
  onBuild?: (pieces: BlockInstance[]) => void;
  /** ¿Lo que lleva cabe donde está mirando? */
  onCanBuild?: (can: boolean) => void;
  /** Entró o salió de una casa. */
  onIndoors?: (indoors: boolean) => void;
  /** Energía cuya chispa se esconde en este paseo. */
  spark?: Pick<PortalWorld, 'id' | 'hex'>;
  onEvent: (event: WalkEvent | SparkEvent | 'step' | 'door') => void;
}

export const createWalkInput = (): WalkInput => ({ right: 0, forward: 0, jump: false, look: 0, goTo: null, lead: null, seen: null, hint: false, hand: null, place: false });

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
/** Al construir se mira más desde arriba: ENERGY no debe tapar lo que pone. */
const BUILD_TILTS = [0.62, 0.85, 1.05];
const BUILD_LIFT = -0.9;
/** Y desde un poco más lejos, para que quepa lo que va creciendo. */
const BUILD_DISTANCE = 1.25;
/** Dentro de una casa, como en una casa de muñecas. */
const ROOM_TILT = 0.95;
/** Para salir hay que cruzar la puerta entera: en el umbral el techo no parpadea. */
const ROOM_EXIT = 0.95;
/** A esta distancia de donde se tocó, ya llegó. */
const ARRIVED = 0.2;
/** Lo más lejos que va con un toque. */
const LONGEST_TRIP = 18;
/** Sin acercarse durante este rato, deja de intentarlo. */
const GIVE_UP = 0.8;
/** Lo apartado tarda un poco en volver: así no parpadea al pasar junto a una pared. */
const COVERED_TIME = 0.4;

export class WalkRig {
  state: WalkState;
  readonly world: WalkWorld;
  /** Algo que da sombra cambió en este cuadro. */
  shadowsStale = false;
  readonly hunt: SparkHunt | null = null;
  private readonly figure: EnergyFigure;
  private doors: Door[] = [];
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
  private lift: number;
  private aside = new Set<string>();
  private readonly boxes = new Map<string, THREE.Box3>();
  private blocks: BlockInstance[];
  private rooms: Room[];
  private room: Room | null = null;
  private ghost: HeldFigure | null = null;
  private spot: Spot | null = null;
  private aimed: { key: string; hand: BlockInstance[] | null } = { key: '', hand: null };
  private canBuild = false;
  private trip: { x: number; y: number; led: boolean; nearest: number; tired: number } | null = null;
  private readonly ray = new THREE.Raycaster();
  private readonly mark = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.8, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.92, depthWrite: false })
  );

  constructor(
    private readonly session: WalkSession,
    private readonly getPiece: (id: string) => THREE.Object3D | undefined,
    private readonly tableWidth: number,
    private readonly tableDepth: number,
    private readonly scene: THREE.Object3D,
    camera: THREE.Camera,
    private readonly createGhost?: () => HeldFigure
  ) {
    this.blocks = session.blocks;
    this.rooms = findRooms(session.blocks);
    this.world = createWalkWorld(session.blocks, getPiece, session.cells, tableWidth, tableDepth, session.isSmooth);
    this.state = session.start ? createWalkStateNear(this.world, session.start) : createWalkState(this.world, session.blocks, {
      x: camera.position.x + tableWidth / 2, y: camera.position.z + tableDepth / 2
    });
    this.yaw = this.state.heading;
    this.lift = session.openWorld ? OPEN_WORLD_LIFT : 0;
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
    this.noticePieces(session.blocks);
  }

  /** Aprende dónde está cada pieza y qué puertas se abren. */
  private noticePieces(blocks: BlockInstance[]): void {
    blocks.forEach(block => {
      const piece = this.getPiece(block.instanceId);
      if (piece) this.boxes.set(block.instanceId, new THREE.Box3().setFromObject(piece));
      const leaf = piece && getDoorLeaf(piece);
      if (!leaf) return;
      const at = leaf.getWorldPosition(new THREE.Vector3());
      this.doors.push({
        id: block.instanceId, x: at.x + this.tableWidth / 2, y: at.z + this.tableDepth / 2, h: at.y, open: 0, side: 1
      });
    });
  }

  /** Cambió lo construido durante el paseo. Los dibujos ya tienen que estar en su lugar. */
  setBlocks(blocks: BlockInstance[]): void {
    if (blocks === this.blocks) return;
    const kept = new Set(blocks.map(block => block.instanceId));
    const added = blocks.filter(block => !this.boxes.has(block.instanceId));
    if (this.blocks.every(block => kept.has(block.instanceId))) {
      addPieces(this.world, added, this.getPiece, this.tableWidth, this.tableDepth);
    } else {
      // Se quitó algo: la chispa y ENERGY siguen usando el mismo mundo, con su contenido nuevo
      const { cells, isSmooth } = this.world;
      Object.assign(this.world, createWalkWorld(blocks, this.getPiece, cells, this.tableWidth, this.tableDepth, isSmooth));
      [...this.boxes.keys()].filter(id => !kept.has(id)).forEach(id => this.boxes.delete(id));
      this.doors = this.doors.filter(door => kept.has(door.id));
    }
    this.noticePieces(added);
    this.blocks = blocks;
    this.rooms = findRooms(blocks);
    this.room = null;
    this.aimed.key = '';
    this.shadowsStale = true;
  }

  update(elapsed: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3): void {
    const { input, onEvent } = this.session;
    const time = Math.min(elapsed, MAX_FRAME_TIME);
    this.shadowsStale = false;
    this.yaw += input.current.look;
    input.current.look = 0;
    this.readTouch(camera, time);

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
    this.noticeRoom();
    this.build();
    this.followWithCamera(time, camera, target, x, z);
    if (input.current.hint) this.hunt?.showHint();
    input.current.hint = false;
    this.hunt?.update(time, this.state, camera, onEvent);
  }

  private noticeRoom(): void {
    const { x, y, h } = this.state;
    const inside = this.room && isInside(this.room, x, y, h, ROOM_EXIT) ? this.room : this.rooms.find(room => isInside(room, x, y, h)) ?? null;
    if (!!inside !== !!this.room) this.session.onIndoors?.(!!inside);
    this.room = inside;
  }

  /** Muestra dónde caería lo que lleva y, si se pide, lo pone. */
  private build(): void {
    const { input, ground, onBuild, onCanBuild } = this.session;
    const { hand, place } = input.current;
    input.current.place = false;
    if (hand && this.greeting) {
      // Deja de saludar y se da vuelta: se construye hacia donde se mira
      this.greeting = false;
      this.state.heading = this.yaw;
    }
    const { x, y, h, heading } = this.state;
    const key = [x * 4, y * 4, h * 3, heading * 5].map(Math.round).join();
    if (hand !== this.aimed.hand || key !== this.aimed.key) {
      this.aimed = { key, hand };
      this.spot = hand && ground ? findSpotAhead(
        hand, this.state, this.blocks, ground, (px, py) => !isBlocked(this.world, px, py, 0.1, h + 0.5, h + BODY_HEIGHT)
      ) : null;
      if (hand) this.ghost ??= this.createGhost?.() ?? null;
      if (hand && this.spot) this.ghost?.update(carryTo(hand, this.spot), true, this.tableWidth, this.tableDepth);
      this.ghost?.show(!!this.spot);
    }
    if (place && hand && this.spot) {
      const pieces = carryTo(hand, this.spot);
      // Hasta que el mundo tenga la pieza nueva no se puede poner otra en el mismo sitio
      this.spot = null;
      this.ghost?.show(false);
      onBuild?.(pieces);
    }
    if (!!this.spot !== this.canBuild) onCanBuild?.(this.canBuild = !!this.spot);
  }

  private getCommand(): WalkCommand {
    const { right, forward, jump } = this.session.input.current;
    if (right || forward) this.trip = null;
    if (this.trip) return { ...this.getWayThere(this.trip), jump };
    // Al ir hacia un lado la cámara acompaña girando despacio. Con movimiento reducido no gira sola
    if (!this.session.reducedMotion) this.yaw += right * CAMERA_TURN * STEP;
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw);
    return { x: cos * forward - sin * right, y: sin * forward + cos * right, jump };
  }

  /** Un toque en el mundo manda a ENERGY hasta ahí, y un dedo que parte en él se lo lleva. */
  private readTouch(camera: THREE.Camera, time: number): void {
    const { goTo, lead } = this.session.input.current;
    this.session.input.current.goTo = null;
    const touched = lead ?? goTo;
    if (touched) this.trip = { ...this.findPlace(touched, camera), led: !!lead, nearest: Infinity, tired: 0 };
    else if (this.trip?.led) this.trip = null;
    const { trip, mark } = this;
    if (trip && !trip.led) {
      const left = Math.hypot(trip.x - this.state.x, trip.y - this.state.y);
      trip.tired = left < trip.nearest - 0.05 ? 0 : trip.tired + time;
      trip.nearest = Math.min(trip.nearest, left);
      if (left < ARRIVED || trip.tired > GIVE_UP) this.trip = null;
    }
    if (!this.trip || this.trip.led) return void mark.removeFromParent();
    if (!mark.parent) this.scene.add(mark);
    const { x, y } = this.trip;
    const ground = getGround(this.world, x, y, 0.3, this.state.h + BODY_HEIGHT) ?? this.state.ground;
    mark.position.set(x - this.tableWidth / 2, ground + 0.05, y - this.tableDepth / 2);
    const beat = this.session.reducedMotion ? 1 : 1 + Math.sin(performance.now() / 130) * 0.12;
    mark.scale.set(beat, 1, beat);
  }

  /** Lugar del mundo bajo un punto de la pantalla: lo construido o, si no hay nada, el suelo. */
  private findPlace(at: Glance, camera: THREE.Camera): { x: number; y: number } {
    this.ray.setFromCamera(new THREE.Vector2(at.x, at.y), camera);
    const { origin, direction } = this.ray.ray;
    const flat = Math.hypot(direction.x, direction.z) || 1;
    const floor = this.state.ground;
    // Hacia el cielo no hay suelo: va para ese lado
    const reach = direction.y < -0.01 ? (floor - origin.y) / direction.y : Infinity;
    const place = new THREE.Vector3();
    for (let t = 0.5; ; t += 0.2) {
      const isLast = t >= reach;
      place.copy(direction).multiplyScalar(isLast ? reach : t).add(origin);
      const [x, y] = [place.x + this.tableWidth / 2, place.z + this.tableDepth / 2];
      const away = Math.hypot(x - this.state.x, y - this.state.y);
      if (isLast && away <= LONGEST_TRIP) return { x, y };
      if (isLast || t * flat > LONGEST_TRIP + DISTANCE * 2) break;
      if (away < LONGEST_TRIP && isBlocked(this.world, x, y, 0.1, place.y - 0.1, place.y + 0.1)) return { x, y };
    }
    const [dx, dy] = [place.x + this.tableWidth / 2 - this.state.x, place.z + this.tableDepth / 2 - this.state.y];
    const far = Math.hypot(dx, dy) || 1;
    return { x: this.state.x + dx / far * LONGEST_TRIP, y: this.state.y + dy / far * LONGEST_TRIP };
  }

  private getWayThere({ x, y, led }: { x: number; y: number; led: boolean }): { x: number; y: number } {
    const [dx, dy] = [x - this.state.x, y - this.state.y];
    const left = Math.hypot(dx, dy);
    if (left < (led ? 0.5 : ARRIVED)) return { x: 0, y: 0 };
    // Como con el disco: la cámara acompaña despacio hacia el lado al que va
    if (!this.session.reducedMotion) this.yaw += Math.sin(Math.atan2(dy, dx) - this.yaw) * CAMERA_TURN * STEP;
    const pace = Math.min(1, left / 0.5) / left;
    return { x: dx * pace, y: dy * pace };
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
    const distance = DISTANCE * Math.max(1, 1.05 / camera.aspect) * (this.session.input.current.hand ? BUILD_DISTANCE : 1);
    this.focus.set(x, this.state.h + BODY_HEIGHT * 0.8, z);
    const tilts = this.session.input.current.hand ? BUILD_TILTS : this.tilts;
    const clear = tilts.find(tilt => this.isViewClear(tilt, distance));
    this.covered = clear === undefined ? COVERED_TIME : Math.max(0, this.covered - time);
    const open = this.covered > 0 || !!this.room;
    const tilt = this.room ? ROOM_TILT : open ? OPEN_TILT : clear!;
    this.place.set(
      this.focus.x - Math.cos(this.yaw) * Math.cos(tilt) * distance,
      this.focus.y + Math.sin(tilt) * distance,
      this.focus.z - Math.sin(this.yaw) * Math.cos(tilt) * distance
    );
    const aside = open ? this.getCovering() : new Set<string>();
    this.room?.roof.forEach(id => aside.add(id));
    this.setAside(aside);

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
    // Con las piezas a la vista, ENERGY sube en la pantalla: no debe quedar detrás de los botones
    const lift = this.session.input.current.hand ? BUILD_LIFT : this.session.openWorld && !this.room ? OPEN_WORLD_LIFT : 0;
    this.lift += (lift - this.lift) * (this.session.reducedMotion ? 1 : 1 - Math.exp(-time * 5));
    camera.lookAt(this.gaze.x, this.gaze.y + this.lift, this.gaze.z);
    camera.updateMatrixWorld();
    const top = this.place.set(x, this.state.h + BODY_HEIGHT, z).project(camera).y;
    const middle = this.place.set(x, this.state.h + BODY_HEIGHT / 2, z).project(camera);
    this.session.input.current.seen = { x: middle.x, y: middle.y, reach: Math.abs(top - middle.y) };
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
    const [point, near] = [new THREE.Vector3(), new THREE.Vector3()];
    const toCamera = this.place.clone().sub(this.focus).normalize();
    const floor = this.state.h + 0.3;
    this.boxes.forEach((box, id) => {
      if (box.max.y <= floor) return;
      for (let t = 0; t <= 1; t += 1 / 16) {
        point.lerpVectors(this.focus, this.place, t);
        // En una casa se mira casi desde arriba: tapan menos cosas
        if (box.clampPoint(point, near).distanceTo(point) > (this.room ? 0.4 + t * 0.4 : 0.6 + t * 0.8)) continue;
        // Lo que está detrás de ENERGY, como la cama que acaba de poner, no tapa nada
        if (near.sub(this.focus).dot(toCamera) < 0.4) continue;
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
    this.mark.removeFromParent();
    this.mark.geometry.dispose();
    this.mark.material.dispose();
    this.ghost?.dispose();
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
