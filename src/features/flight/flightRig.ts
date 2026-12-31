/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hace volar los dibujos ya colocados de una nave. Nunca toca los datos de la creación: al volver
 * a construir, cada dibujo está en su lugar exacto.
 */

import * as THREE from 'three';
import { rememberPlaces, RestPlaces, restorePlaces } from '../livingBuilds/drawings';
import { Rider } from '../livingBuilds/rider';
import { Seat } from '../livingBuilds/rides';
import { RainbowTrail, RocketFire } from './flightEffects';
import {
  createFlightState, createFlightWorld, FlightEvent, FlightInput, FlightState, FlightWorld, getHeightAt, Obstacle, STEP, stepFlight
} from './flightSimulation';
import { Flyer } from './flyerAssembly';

export interface FlightSession {
  kind: 'fly';
  flyer: Flyer;
  /** Lo construido, sin la nave. Los adornos del mundo los agrega el lienzo. */
  obstacles: Obstacle[];
  /** `smoke`: deja una estela de colores. */
  input: { current: FlightInput & { smoke?: boolean } };
  reducedMotion: boolean;
  seat?: Seat;
  /** Desde dónde parte, si ya se había movido. Al terminar dice dónde quedó. */
  live?: { current: FlightState | null };
  onEvent: (event: FlightEvent) => void;
  /** Se llama en cada fotograma, para el sonido. `effort` va de 0 a 1. */
  onFrame: (effort: number, airborne: boolean) => void;
}

const MAX_FRAME_TIME = 0.1;
/** Vueltas de las hélices, en radianes por segundo. */
const SPIN = { idle: 5, flying: 21, calm: 3 };
/** Al rodar va sobre los botones del suelo y no hundida en ellos. */
const STUD_CLEARANCE = 0.2;
/** Entre estas alturas el cielo pasa de día a espacio. */
const SPACE = { from: 26, to: 52 };
const UP = new THREE.Vector3(0, 1, 0);

export class FlightRig {
  state: FlightState;
  readonly shadowsStale = true;
  /** Qué tan arriba está: 0 con cielo de día y 1 en el espacio. */
  space = 0;
  private readonly world: FlightWorld;
  private readonly rider: Rider | null = null;
  private readonly trail = new RainbowTrail();
  private readonly fire: RocketFire | null = null;
  private readonly pivot: THREE.Vector3;
  private readonly cameraTarget = new THREE.Vector3();
  private cameraReady = false;
  private pending = 0;
  private spin = 0;
  private spinSpeed = 0;
  private bank = 0;
  private pitch = 0;
  private lift = 0;

  constructor(
    private readonly session: FlightSession,
    private readonly getPiece: (id: string) => THREE.Object3D | undefined,
    private readonly tableWidth: number,
    private readonly tableDepth: number,
    scene: THREE.Object3D,
    private readonly rest: RestPlaces = new Map(),
    scenery: Obstacle[] = []
  ) {
    const { flyer, live, seat, reducedMotion } = session;
    this.state = live?.current ?? createFlightState(flyer);
    this.world = createFlightWorld(tableWidth, tableDepth, [...session.obstacles, ...scenery]);
    rememberPlaces(flyer.blockIds, getPiece, rest);
    this.pivot = this.toScene(flyer.center.x, flyer.center.y).setY(flyer.base);
    scene.add(this.trail.root);
    if (seat) {
      this.rider = new Rider(this.toScene(seat.x, seat.y).setY(seat.h), flyer.heading, reducedMotion);
      scene.add(this.rider.root);
    }
    if (flyer.kind === 'rocket') {
      this.fire = new RocketFire(2.8, reducedMotion);
      scene.add(this.fire.root);
    }
  }

  private toScene(x: number, y: number): THREE.Vector3 {
    return new THREE.Vector3(x - this.tableWidth / 2, 0, y - this.tableDepth / 2);
  }

  update(elapsed: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3): void {
    const { flyer, input, reducedMotion, live, onEvent, onFrame } = this.session;
    const time = Math.min(elapsed, MAX_FRAME_TIME);
    this.pending += time;
    while (this.pending >= STEP) {
      const { state, events } = stepFlight(flyer, this.state, input.current, this.world);
      this.state = state;
      events.forEach(onEvent);
      this.pending -= STEP;
    }
    const { state } = this;
    if (live) live.current = state;
    this.space = THREE.MathUtils.smoothstep(state.alt, SPACE.from, SPACE.to);

    const ease = (rate: number) => 1 - Math.exp(-time * rate);
    const lively = reducedMotion ? 0 : 1;
    const isPlane = flyer.kind === 'plane';
    this.bank += ((state.airborne ? state.turn * (isPlane ? 0.55 : 0.2) : 0) * lively - this.bank) * ease(5);
    const nose = isPlane ? state.rise * 0.045 : -state.speed * 0.035;
    this.pitch += ((state.airborne ? nose : 0) * lively - this.pitch) * ease(4);
    this.lift += (Number(!state.airborne && Math.abs(state.speed) > 0.05) * STUD_CLEARANCE - this.lift) * ease(8);

    const awake = state.airborne || input.current.climb > 0 || input.current.forward > 0;
    this.spinSpeed += ((reducedMotion ? SPIN.calm : awake ? SPIN.flying : SPIN.idle) - this.spinSpeed) * ease(2.5);
    this.spin = (this.spin + this.spinSpeed * time) % (Math.PI * 2);

    const forward = new THREE.Vector3(Math.cos(flyer.heading), 0, Math.sin(flyer.heading));
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const turn = new THREE.Quaternion().setFromAxisAngle(UP, flyer.heading - state.heading)
      .multiply(new THREE.Quaternion().setFromAxisAngle(right, this.pitch))
      .multiply(new THREE.Quaternion().setFromAxisAngle(forward, this.bank));
    const position = this.toScene(state.x, state.y).setY(state.alt + this.lift);
    this.movePieces(turn, position);
    this.rider?.follow(this.pivot, turn, position);
    this.rider?.update(time, state.airborne, state.rise);

    if (this.fire) {
      this.fire.root.position.copy(position);
      this.fire.root.quaternion.copy(turn);
      this.fire.update(time, state.airborne ? (state.rise > 0.5 ? 1 : 0.45) : 0);
    }
    const length = flyer.bounds.front - flyer.bounds.back;
    const tail = flyer.kind === 'rocket' ? new THREE.Vector3(0, -1.2, 0) : forward.clone().multiplyScalar(-length / 2 - 0.4).setY(1.8);
    this.trail.update(time, input.current.smoke ? tail.applyQuaternion(turn).add(position) : null, isPlane ? 1.3 : 1);

    this.followWithCamera(time, camera, target, position);
    onFrame(state.airborne ? 0.55 + 0.45 * Math.min(1, Math.abs(state.speed) / 12 + Math.max(0, state.rise) / 9) : awake ? 0.4 : 0.1, state.airborne);
  }

  private movePieces(turn: THREE.Quaternion, position: THREE.Vector3): void {
    const { flyer } = this.session;
    const spinning = new Map<string, { center: THREE.Vector3; turn: THREE.Quaternion }>();
    flyer.spinners.forEach(({ blockIds, center, axis }) => {
      const own = { center: this.toScene(center.x, center.y).setY(center.h), turn: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis), this.spin) };
      blockIds.forEach(id => spinning.set(id, own));
    });
    flyer.blockIds.forEach(id => {
      const piece = this.getPiece(id);
      const rest = this.rest.get(id);
      if (!piece || !rest) return;
      const own = spinning.get(id);
      piece.position.copy(rest);
      piece.quaternion.copy(turn);
      if (own) {
        piece.position.sub(own.center).applyQuaternion(own.turn).add(own.center);
        piece.quaternion.multiply(own.turn);
      }
      piece.position.sub(this.pivot).applyQuaternion(turn).add(position);
    });
  }

  private followWithCamera(time: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3, position: THREE.Vector3): void {
    const { flyer, reducedMotion: steady } = this.session;
    const { bounds, top, base } = flyer;
    // Con ENERGY de pie arriba
    const height = top - base + 1.4;
    const size = Math.max(bounds.front - bounds.back, (bounds.right - bounds.left) * 0.8, height);
    // En pantallas verticales cabe menos a los lados: se mira desde más lejos
    // Lo alto y angosto se mira desde más lejos: así se ve el fuego del cohete
    const distance = (7 + size * (flyer.kind === 'rocket' ? 1.45 : 0.95)) * Math.max(1, 1.15 / camera.aspect);
    // Con movimiento reducido la cámara acompaña, pero no gira
    const heading = steady ? flyer.heading : this.state.heading;
    const forward = new THREE.Vector3(Math.cos(heading), 0, Math.sin(heading));
    const focus = position.clone().addScaledVector(forward, steady ? 0 : 1.5);
    focus.y += height * 0.5;
    const place = focus.clone().addScaledVector(forward, -distance * 0.9);
    // En el espacio se mira de frente, para ver las estrellas y los planetas
    place.y += distance * THREE.MathUtils.lerp(steady ? 0.6 : 0.34, 0.04, this.space);
    // La cámara tampoco atraviesa los edificios
    const under = getHeightAt(this.world, place.x + this.tableWidth / 2, place.z + this.tableDepth / 2);
    place.y = Math.max(place.y, under + 1.5);

    if (!this.cameraReady) {
      this.cameraReady = true;
      this.cameraTarget.copy(target);
      if (steady) {
        this.cameraTarget.copy(focus);
        camera.position.copy(place);
      }
    }
    camera.position.lerp(place, 1 - Math.exp(-time * 3.2));
    this.cameraTarget.lerp(focus, 1 - Math.exp(-time * 6));
    target.copy(this.cameraTarget);
    camera.lookAt(this.cameraTarget);
  }

  /** `stay`: queda donde aterrizó; si no, cada dibujo vuelve a su lugar de construcción. */
  dispose(stay = false): void {
    this.rider?.dispose();
    this.fire?.dispose();
    this.trail.dispose();
    if (!stay) restorePlaces(this.rest, this.getPiece);
  }
}
