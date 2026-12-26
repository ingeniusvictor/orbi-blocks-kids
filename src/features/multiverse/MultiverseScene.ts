/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El multiverso: ENERGY en el centro y una isla de maxi bloques por mundo girando a su alrededor.
 */

import * as THREE from 'three';
import { createToyRoom, giveToyShine, ToyRoom } from '../builder/engine/toyShine';
import { BrickKit, BrickSet } from './brickKit';
import { LANDMARKS } from './landmarks';
import { createSkyDome, createStars, disposeDrawing } from './sky';
import { PORTAL_WORLDS } from './worlds';

const RING = 17;
const STEP = (Math.PI * 2) / PORTAL_WORLDS.length;
const FOV = 40;
const HALF_VIEW = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const TRAVEL_SECONDS = 1.1;
/** Recorrido del dedo que deja de ser un toque. */
const DRAG_PX = 10;

/** ENERGY, el protagonista dorado del universo ORBI, armado con maxi piezas. */
export function drawEnergy(k: BrickKit): void {
  k.ball(0, 0, 0, 1.7, '#f4f7fb')
    .ball(0, 0.1, 0.78, [1.2, 1.2, 0.95], '#10131f')
    .ring(0, 0.1, 1.2, 1.17, '#ffc21a');
  for (const side of [-1, 1]) {
    k.ball(side * 0.42, 0.28, 1.6, [0.19, 0.29, 0.14], '#ffe04a', { glow: true })
      .ball(side * 1.95, -0.35, 0.25, 0.5, '#ffc21a')
      .ball(side * 1.6, 0.1, 0, 0.42, '#cbd5e1')
      .box(side * 0.65, -2.15, 0.25, 0.95, 0.6, 1.15, '#ffc21a');
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.24;
    k.ball(Math.sin(a) * 0.34, 0.02 - Math.cos(a) * 0.34, 1.68, 0.055, '#ffe04a', { glow: true });
  }
  k.cylinder(0, 1.55, 0, 0.45, 0.4, '#ffc21a').cylinder(0, 1.9, 0, 0.13, 0.55, '#cbd5e1').ball(0, 2.65, 0, 0.36, '#ffe04a', { glow: true });
}

function drawIsland(k: BrickKit, color: string, lit: boolean): void {
  k.cylinder(0, -0.7, 0, 6, 0.7, '#ffffff').cylinder(0, -0.3, 0, 5.75, 0.31, color)
    .cylinder(0, -1.7, 0, 5.1, 1.05, '#a16945').cylinder(0, -2.7, 0, 3.8, 1.05, '#8a5638').cylinder(0, -3.6, 0, 2.3, 0.95, '#6f432b');
  if (!lit) return;
  k.ring(0, -0.35, 0, 6.25, '#fff3a3', { glow: true, turn: [Math.PI / 2, 0, 0] });
}

export interface MultiverseOptions {
  /** Sin movimiento propio y sin vuelo al viajar. */
  calm: boolean;
  /** Mundos con el núcleo encendido. */
  lit: ReadonlySet<string>;
  /** Portada: las islas giran solas y ENERGY es el centro de la imagen. */
  showcase?: boolean;
  start?: number;
  onFocus?: (index: number) => void;
  onEnter?: (index: number) => void;
}

const wrapIndex = (index: number) => ((index % PORTAL_WORLDS.length) + PORTAL_WORLDS.length) % PORTAL_WORLDS.length;

export class MultiverseScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 600);
  private readonly bricks: BrickSet;
  private readonly room: ToyRoom | null;
  private readonly ring = new THREE.Group();
  private readonly backdrop = new THREE.Group();
  private readonly islands: THREE.Group[] = [];
  private readonly resizer: ResizeObserver;
  private readonly seat = new THREE.Vector3();
  private readonly gaze = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();
  /** Posición en el anillo, en islas. Crece sin límite para girar siempre por el lado corto. */
  private turn: number;
  private goal: number;
  private frame = 0;
  private seconds = 0;
  private last = performance.now();
  private trip: { at: number; done: () => void } | null = null;
  private press: { id: number; x: number; y: number; turn: number; dragged: boolean } | null = null;
  private stale = true;

  /** Falla si el equipo no tiene WebGL: quien lo crea debe mostrar entonces solo los botones. */
  constructor(private readonly host: HTMLElement, private readonly options: MultiverseOptions) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    this.turn = this.goal = options.start ?? 0;

    this.backdrop.add(createSkyDome('#0a0f45', '#4b2fc4', 400, '#ff9ad5'), createStars(700, 380, 2.6));
    this.scene.add(this.backdrop, this.ring);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b9a6ff', 1.5));
    const sun = new THREE.DirectionalLight('#fff4dc', 2.1);
    sun.position.set(-9, 16, 14);
    this.scene.add(sun);

    this.bricks = new BrickSet(new THREE.MeshStandardMaterial({ roughness: 0.42 }));
    this.room = createToyRoom(this.renderer);
    PORTAL_WORLDS.forEach((world, i) => {
      const kit = new BrickKit();
      kit.move(0, 0, 0, { bob: 0.22, pace: 0.8, phase: i * 1.7 }, island => {
        drawIsland(island, world.hex, options.lit.has(world.id));
        island.at(0, 0, 0, 1, 0, LANDMARKS[world.id]);
      });
      const island = this.bricks.build(kit);
      island.position.set(Math.sin(i * STEP) * RING, 0, Math.cos(i * STEP) * RING);
      this.islands.push(island);
      this.ring.add(island);
    });
    const energy = this.bricks.build(new BrickKit().move(0, 0, 0, { bob: 0.35, pace: 1.1 }, drawEnergy));
    energy.position.set(0, options.showcase ? 5 : 6.8, 0);
    energy.scale.setScalar(options.showcase ? 2.4 : 1.35);
    this.scene.add(energy);
    giveToyShine(this.scene, this.room);

    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(host);
    this.resize();
    if (!options.showcase) this.listen();
    this.frame = requestAnimationFrame(this.draw);
  }

  focus(index: number): void {
    // Por el lado corto del anillo
    const away = wrapIndex(index - Math.round(this.goal));
    this.goal = Math.round(this.goal) + (away > PORTAL_WORLDS.length / 2 ? away - PORTAL_WORLDS.length : away);
    if (this.options.calm) this.turn = this.goal;
    this.stale = true;
  }

  /** Vuela hacia la isla de adelante y avisa al llegar. */
  travel(done: () => void): void {
    if (this.options.calm) done();
    else this.trip ??= { at: 0, done };
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizer.disconnect();
    disposeDrawing(this.backdrop);
    this.bricks.dispose();
    this.room?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.options.showcase) {
      const distance = Math.max(44, 15 / (HALF_VIEW * this.camera.aspect));
      this.seat.set(0, distance * 0.34, distance);
      this.gaze.set(0, this.camera.aspect > 1 ? 8 : 2, 0);
    } else {
      // La isla de adelante entra entera a lo ancho, también en un teléfono vertical
      // y, en una pantalla baja, por encima de los botones
      const short = height < 480;
      const distance = Math.max(short ? 31 : 25, 7.4 / (HALF_VIEW * this.camera.aspect));
      this.seat.set(0, 4 + distance * 0.36, RING + distance * 0.93);
      this.gaze.set(0, 4 - distance * (short ? 0.2 : 0.1), RING - 2);
    }
    this.stale = true;
  }

  private readonly draw = (now: number): void => {
    this.frame = requestAnimationFrame(this.draw);
    const elapsed = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const { calm, showcase } = this.options;
    if (calm && !this.stale) return;
    this.stale = false;

    if (!calm) this.seconds += elapsed;
    if (showcase) this.goal = this.turn = this.seconds * 0.09;
    else if (!this.press?.dragged) this.turn += (this.goal - this.turn) * (1 - Math.exp(-elapsed * 7));
    this.ring.rotation.y = -this.turn * STEP;
    // Las islas miran siempre a la cámara, así el paisaje se reconoce en todo el recorrido
    this.islands.forEach((island, i) => { island.rotation.y = -this.ring.rotation.y + Math.sin((i - this.turn) * STEP) * 0.35; });
    this.bricks.animate(this.seconds);

    let near = 0;
    if (this.trip) {
      this.trip.at += elapsed / TRAVEL_SECONDS;
      near = Math.min(1, this.trip.at);
      near = near * near * (3 - 2 * near);
    }
    this.camera.position.lerpVectors(this.seat, this.spot.set(0, 5, RING + 9), near);
    this.camera.lookAt(this.spot.copy(this.gaze).lerp(new THREE.Vector3(0, 2.5, RING), near));
    this.camera.updateMatrixWorld();
    this.room?.follow(this.camera);
    this.renderer.render(this.scene, this.camera);

    if (this.trip && this.trip.at >= 1) {
      const { done } = this.trip;
      this.trip = null;
      done();
    }
  };

  private listen(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', event => {
      if (this.press || this.trip) return;
      this.press = { id: event.pointerId, x: event.clientX, y: event.clientY, turn: this.turn, dragged: false };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      const { press } = this;
      if (!press || press.id !== event.pointerId) return;
      const moved = event.clientX - press.x;
      if (Math.hypot(moved, event.clientY - press.y) > DRAG_PX) press.dragged = true;
      if (press.dragged) {
        this.turn = press.turn - (moved / Math.min(canvas.clientWidth, 700)) * 1.6;
        this.stale = true;
      }
    });
    canvas.addEventListener('pointerup', event => {
      const { press } = this;
      if (!press || press.id !== event.pointerId) return;
      this.press = null;
      if (press.dragged) {
        // Un gesto corto también pasa de isla: a los cuatro años no se arrastra con precisión
        const moved = this.turn - press.turn;
        this.goal = Math.abs(moved) < 0.12 ? Math.round(press.turn) : Math.round(press.turn + Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved))));
        this.stale = true;
        if (this.options.calm) this.turn = this.goal;
        this.options.onFocus?.(wrapIndex(this.goal));
      } else {
        const touched = this.islandAt(event.clientX, event.clientY);
        if (touched !== null) this.options.onEnter?.(touched);
      }
    });
    canvas.addEventListener('pointercancel', () => {
      if (this.press) this.goal = Math.round(this.press.turn);
      this.press = null;
      this.stale = true;
    });
  }

  /** La isla más cercana a quien mira cuyo contorno en pantalla contiene el toque. */
  private islandAt(clientX: number, clientY: number): number | null {
    const view = this.renderer.domElement.getBoundingClientRect();
    let [found, foundDepth] = [null as number | null, Infinity];
    this.islands.forEach((island, i) => {
      const center = island.getWorldPosition(new THREE.Vector3()).setY(1.5);
      const depth = center.distanceTo(this.camera.position);
      center.project(this.camera);
      const x = view.left + ((center.x + 1) / 2) * view.width;
      const y = view.top + ((1 - center.y) / 2) * view.height;
      const reach = (6 / (depth * HALF_VIEW)) * (view.height / 2);
      if (Math.hypot(clientX - x, clientY - y) < reach && depth < foundDepth) [found, foundDepth] = [i, depth];
    });
    return found;
  }
}
