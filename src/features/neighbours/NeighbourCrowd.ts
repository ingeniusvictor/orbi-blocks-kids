/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los vecinos dibujados con bloques: personas originales, chiquitas y distintas entre sí. No son
 * piezas de la creación, no se guardan con ella y no reciben los toques.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { Neighbour } from './neighbourhood';

const SKINS = ['#f7c59f', '#c98b5e', '#8d5a3b', '#ffd9b8', '#a86f47'];
const HAIRS = ['#3b2417', '#1f1a1a', '#b5651d', '#f2c14e', '#7a3b2e', '#d9d9e3'];
const SHIRTS = ['#ff315a', '#168bff', '#4ade80', '#ffd60a', '#8b5cff', '#ff6a00', '#ff2bd6', '#00c2b2'];
const PANTS = ['#1e3a8a', '#475569', '#7c2d12', '#166534', '#6b21a8'];

interface Doll { group: THREE.Group; body: THREE.Group; arms: THREE.Group[]; legs: THREE.Group[]; size: number }

export class NeighbourCrowd {
  readonly group = new THREE.Group();
  private readonly bricks = new BrickSet(undefined, true);
  private readonly dolls = new Map<string, Doll>();

  constructor(private readonly columns: number, private readonly rows: number) {
    this.group.name = 'neighbours';
  }

  /** Dónde flota el globo de alguien. */
  getHead(id: string): THREE.Vector3 | null {
    const doll = this.dolls.get(id);
    return doll ? doll.group.position.clone().setY(doll.group.position.y + 2.05 * doll.size) : null;
  }

  toScene({ x, y }: { x: number; y: number }): THREE.Vector3 {
    return new THREE.Vector3(x - this.columns / 2, 0, y - this.rows / 2);
  }

  /** `step`: alto del piso con botones. */
  draw(people: readonly Neighbour[]): void {
    this.dolls.forEach((doll, id) => {
      if (people.some(person => person.id === id)) return;
      doll.group.removeFromParent();
      this.dolls.delete(id);
    });
    people.forEach(person => {
      let doll = this.dolls.get(person.id);
      if (!doll) {
        doll = this.create(person.look);
        this.dolls.set(person.id, doll);
        this.group.add(doll.group);
      }
      this.pose(doll, person);
    });
  }

  dispose(): void {
    this.bricks.dispose();
    this.group.removeFromParent();
  }

  private pose({ group, body, arms, legs, size }: Doll, person: Neighbour): void {
    const { doing, t, walked } = person;
    const wave = (perSecond: number, shift = 0) => Math.sin((t * perSecond + shift) * Math.PI * 2);
    group.position.copy(this.toScene(person)).setY(0.18);
    group.rotation.y = Math.PI / 2 - person.heading;
    group.scale.setScalar(Math.max(0.001, size * person.shown));
    const moving = doing === 'walk' || doing === 'run';
    const stride = moving ? Math.sin(walked * 4.6) * (doing === 'run' ? 0.95 : 0.65) : 0;
    legs[0].rotation.x = stride;
    legs[1].rotation.x = -stride;
    const hop = doing === 'cheer' ? Math.abs(wave(1.1)) * 0.42 : 0;
    body.position.y = hop + (moving ? Math.abs(Math.cos(walked * 4.6)) * 0.05 : t === 0 ? 0 : wave(0.35) * 0.012);
    legs.forEach(leg => { leg.position.y = 0.52 + hop; });
    body.rotation.set(0, doing === 'chat' ? wave(0.3) * 0.12 : 0, moving ? Math.sin(walked * 4.6) * 0.05 : 0);
    const [right, left] = arms;
    const raised = doing === 'cheer' ? 2.7 + wave(1.6) * 0.25 : 0;
    right.rotation.set(-stride * 0.9, 0, 0);
    left.rotation.set(stride * 0.9, 0, 0);
    if (raised) { right.rotation.z = -raised; left.rotation.z = raised; }
    else if (doing === 'wave' || doing === 'ask') right.rotation.z = -2.5 + wave(1.3) * 0.35;
    else if (doing === 'chat') right.rotation.x = -0.9 + wave(0.7) * 0.4;
  }

  private create(look: number): Doll {
    const pick = <T>(list: readonly T[], k: number) => list[(look * k + k) % list.length];
    const [skin, hair, shirt, pants] = [pick(SKINS, 3), pick(HAIRS, 5), pick(SHIRTS, 3), pick(PANTS, 2)];
    const build = (draw: (kit: BrickKit) => void) => {
      const kit = new BrickKit();
      draw(kit);
      return this.bricks.build(kit);
    };
    const body = build(k => {
      k.box(0, 0.5, 0, 0.72, 0.62, 0.46, shirt).box(0, 0.5, 0, 0.74, 0.12, 0.48, pants)
        .cylinder(0, 1.1, 0, 0.13, 0.12, skin).cylinder(0, 1.18, 0, 0.35, 0.52, skin)
        .ball(-0.13, 1.47, 0.33, [0.045, 0.07, 0.04], '#1c1917').ball(0.13, 1.47, 0.33, [0.045, 0.07, 0.04], '#1c1917');
      for (let i = -2; i <= 2; i++) k.ball(i * 0.055, 1.31 + Math.abs(i) * 0.018, 0.345, 0.024, '#7f1d1d');
      if (look % 2) k.ball(0, 0.86, 0.24, 0.09, '#ffffff');
      const style = look % 5;
      if (style === 0) k.box(0, 1.62, -0.03, 0.78, 0.26, 0.76, hair, { studs: true });
      else if (style === 1) k.ball(0, 1.64, -0.04, [0.41, 0.28, 0.41], hair).ball(-0.42, 1.52, -0.08, 0.17, hair).ball(0.42, 1.52, -0.08, 0.17, hair);
      else if (style === 2) k.cylinder(0, 1.66, 0, 0.37, 0.2, shirt).box(0, 1.66, 0.34, 0.5, 0.07, 0.36, shirt);
      else if (style === 3) k.ball(0, 1.64, -0.05, [0.41, 0.27, 0.41], hair).box(0, 1.02, -0.3, 0.6, 0.7, 0.2, hair);
      else k.cylinder(0, 1.62, 0, 0.55, 0.08, '#f2c14e').cylinder(0, 1.66, 0, 0.34, 0.24, '#f2c14e');
    });
    // Brazos y piernas cuelgan de su articulación
    const arms = [-1, 1].map(side => {
      const arm = build(k => { k.box(0, -0.46, 0, 0.19, 0.5, 0.22, shirt).ball(0, -0.52, 0, 0.12, skin); });
      arm.position.set(side * 0.47, 1.06, 0);
      body.add(arm);
      return arm;
    });
    const legs = [-1, 1].map(side => {
      const leg = build(k => { k.box(0, -0.5, 0, 0.3, 0.5, 0.36, pants).box(0, -0.52, 0.05, 0.32, 0.16, 0.48, '#1f2937'); });
      leg.position.set(side * 0.19, 0.52, 0);
      return leg;
    });
    const group = new THREE.Group();
    group.add(body, ...legs);
    // Uno de cada tres es un niño
    return { group, body, arms, legs, size: look % 3 === 2 ? 0.7 : 0.9 };
  }
}
