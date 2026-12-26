/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La búsqueda durante el paseo: una chispa espera escondida, unas luces señalan el camino si
 * hace falta y, al encontrarla, acompaña a ENERGY. No hay reloj, fallo ni final.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { BODY_HEIGHT, WalkState } from '../explorer/walkSimulation';
import { isBlocked, WalkWorld } from '../explorer/walkWorld';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { PortalWorld } from '../multiverse/worlds';
import { findHidingPlace, HidingPlace, isFound, Place } from './hidingPlace';
import { drawSpark } from './sparkCharacter';

export type SparkEvent = 'spark-near' | 'spark-found';

const SIZE = 0.34;
/** Altura de la chispa sobre el lugar donde se esconde. */
const HOVER = 0.75;
const NEAR_DISTANCE = 3.5;
/** Paseando este rato sin verla, las luces salen solas. */
const PATIENCE = 20;
const HINT_TIME = 7;
const LIGHTS = 3;

const ease = (time: number, rate: number) => 1 - Math.exp(-time * rate);

export class SparkHunt {
  readonly root = new THREE.Group();
  /** `null` si la creación no deja ningún sitio libre: ese paseo queda sin chispa. */
  readonly place: HidingPlace | null;
  found = false;
  private readonly bricks = new BrickSet();
  private readonly spark: THREE.Group;
  private readonly lights: THREE.Group[];
  private near = false;
  private hint = 0;
  private searching = 0;
  private seconds = 0;
  private since = 0;

  constructor(
    energy: Pick<PortalWorld, 'id' | 'hex'>, private readonly world: WalkWorld, blocks: BlockInstance[], start: WalkState, viewer: Place,
    private readonly calm: boolean, private readonly tableWidth: number, private readonly tableDepth: number,
    random: () => number = Math.random
  ) {
    const build = (draw: (k: BrickKit) => void) => {
      const kit = new BrickKit();
      draw(kit);
      return this.bricks.build(kit);
    };
    this.place = findHidingPlace(world, blocks, start, viewer, random);
    this.spark = build(k => drawSpark(k, energy));
    this.spark.scale.setScalar(SIZE);
    this.spark.visible = !!this.place;
    this.lights = Array.from({ length: LIGHTS }, (_, i) => build(k => k
      .ball(0, 0, 0, 0.17 - i * 0.025, '#ffffff', { glow: true }).ring(0, 0, 0, 0.24 - i * 0.03, energy.hex, { glow: true, turn: [Math.PI / 2, 0, 0] })));
    this.lights.forEach(light => { light.visible = false; });
    this.root.add(this.spark, ...this.lights);
    if (this.place) this.toScene(this.place, HOVER, this.spark.position);
  }

  showHint(): void {
    if (!this.found) this.hint = HINT_TIME;
  }

  update(time: number, state: WalkState, camera: THREE.Camera, onEvent: (event: SparkEvent) => void): void {
    if (!this.place) return;
    this.seconds += time;
    if (this.found) this.accompany(time, state, camera);
    else this.wait(time, state, camera, onEvent);
  }

  private wait(time: number, state: WalkState, camera: THREE.Camera, onEvent: (event: SparkEvent) => void): void {
    const place = this.place!;
    const away = Math.hypot(place.x - state.x, place.y - state.y);
    const level = Math.abs(place.h - state.h);
    if (isFound(state, place)) {
      this.found = true;
      this.lights.forEach(light => { light.visible = false; });
      onEvent('spark-found');
      return;
    }
    // Se ríe al acercarse, y otra vez si uno se aleja y vuelve
    const near = away < NEAR_DISTANCE && level < 2.5;
    if (near && !this.near) onEvent('spark-near');
    this.near = near || (this.near && away < NEAR_DISTANCE * 1.6);

    this.toScene(place, HOVER, this.spark.position);
    if (!this.calm) this.spark.position.y += Math.abs(Math.sin(this.seconds * (near ? 5 : 2.4))) * 0.16;
    this.turnTo(camera);

    // Solo cuenta mientras se camina: quedarse mirando no pide ayuda
    if (Math.hypot(state.vx, state.vy) > 0.5) this.searching += time;
    if (this.searching > PATIENCE) {
      this.searching = 0;
      this.showHint();
    }
    this.hint = Math.max(0, this.hint - time);
    const trail = this.hint > 0 ? place.getTrail(state, LIGHTS) : [];
    this.lights.forEach((light, i) => {
      light.visible = i < trail.length;
      if (!light.visible) return;
      const bounce = this.calm ? 0 : Math.max(0, Math.sin(this.seconds * 6 - i * 0.9)) * 0.25;
      const goal = this.toScene(trail[i], 0.45 + bounce, new THREE.Vector3());
      // Las luces pasan de una casilla a otra sin saltos, y aparecen ya en su sitio
      if (this.calm || light.position.distanceTo(goal) > 1.6) light.position.copy(goal);
      else light.position.lerp(goal, ease(time, 10));
    });
  }

  private accompany(time: number, state: WalkState, camera: THREE.Camera): void {
    this.since += time;
    // Va a su hombro, del lado de la cámara para que siempre se vea
    const sideways = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize();
    const h = state.h + BODY_HEIGHT + 0.2;
    const side = [0.85, -0.85].find(offset =>
      !isBlocked(this.world, state.x + sideways.x * offset, state.y + sideways.z * offset, SIZE, h - 0.4, h + 0.5));
    // Entre dos paredes va sobre su cabeza
    const goal = this.toScene(state, BODY_HEIGHT + (side ? 0.2 : 0.75), new THREE.Vector3()).addScaledVector(sideways, side ?? 0);
    if (!this.calm) goal.y += Math.sin(this.seconds * 3) * 0.1;
    this.spark.position.lerp(goal, ease(time, 6));
    this.turnTo(camera);
    // Una vuelta de alegría al unirse
    if (!this.calm && this.since < 1) this.spark.rotation.y += this.since * Math.PI * 4;
  }

  private turnTo(camera: THREE.Camera): void {
    const { x, z } = this.spark.position;
    this.spark.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
  }

  private toScene(place: Place, above: number, into: THREE.Vector3): THREE.Vector3 {
    return into.set(place.x - this.tableWidth / 2, place.h + above, place.y - this.tableDepth / 2);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.bricks.dispose();
  }
}
