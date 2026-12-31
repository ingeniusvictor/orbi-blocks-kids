/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ENERGY con manos y pies que se mueven. Mira hacia +z.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { drawEnergyBody, drawEnergyFoot, drawEnergyHand } from '../multiverse/energyCharacter';
import { BODY_HEIGHT, WALK_SPEED, WalkState } from './walkSimulation';

/** Alto del dibujo sin escalar, desde los pies hasta la antena. */
const DRAWN_HEIGHT = 5.16;
const FEET = 2.15;
const SCALE = BODY_HEIGHT / DRAWN_HEIGHT;
/** Pasos por casilla caminada. */
export const STRIDE = 1.1;

const ease = (time: number, rate: number) => 1 - Math.exp(-time * rate);

export class EnergyFigure {
  readonly root = new THREE.Group();
  private readonly bricks = new BrickSet();
  private readonly pose = new THREE.Group();
  private readonly body: THREE.Group;
  private readonly hands: THREE.Group[];
  private readonly feet: THREE.Group[];
  private readonly glow: THREE.Group;
  private readonly shadow: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private seconds = 0;
  private stretch = 0;
  private lean = 0;
  private float = 0;
  private wave = 0;
  private height: number | null = null;

  constructor(private readonly calm: boolean) {
    const build = (draw: (k: BrickKit) => void) => {
      const kit = new BrickKit();
      draw(kit);
      return this.bricks.build(kit);
    };
    this.body = build(drawEnergyBody);
    this.hands = [-1, 1].map(side => build(k => drawEnergyHand(k, side)));
    this.feet = [-1, 1].map(side => build(k => drawEnergyFoot(k, side)));
    this.glow = build(k => [-0.65, 0.65].forEach(x => k.ball(x, -2.35, 0.25, [0.42, 0.3, 0.5], '#fff3a3', { glow: true })));
    this.pose.add(this.body, ...this.hands, ...this.feet, this.glow);
    this.pose.scale.setScalar(SCALE);

    // Sombra propia, siempre justo debajo: muestra dónde va a caer y evita recalcular en cada
    // cuadro las sombras de toda la creación, que es lo más caro de dibujar
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x1e1b4b, transparent: true, opacity: 0, depthWrite: false })
    );
    this.shadow.raycast = () => {};
    this.root.add(this.pose, this.shadow);
  }

  /** `x`, `z` en la escena. */
  update(time: number, state: WalkState, x: number, z: number, greeting: boolean): void {
    this.seconds += time;
    const speed = Math.hypot(state.vx, state.vy) / WALK_SPEED;
    // Los escalones pequeños se suben suave, sin saltos de imagen
    const jumpsAhead = this.height === null || !state.grounded || Math.abs(state.h - this.height) > 0.6;
    this.height = jumpsAhead ? state.h : this.height! + (state.h - this.height!) * ease(time, 22);
    this.wave += (Number(greeting) - this.wave) * ease(time, 8);
    this.float += (Number(state.floating) - this.float) * ease(time, 10);

    const lively = this.calm ? 0 : 1;
    const stretch = state.grounded ? 0 : Math.max(-0.12, Math.min(0.12, state.vh * 0.02));
    this.stretch += (stretch * lively - this.stretch) * ease(time, 14);
    this.lean += (speed * 0.16 * lively - this.lean) * ease(time, 8);

    const step = state.distance * STRIDE * Math.PI * 2;
    const stride = state.grounded ? speed : 0;
    const idle = Math.sin(this.seconds * 2) * 0.05 * lively;
    this.feet.forEach((foot, i) => {
      const swing = Math.sin(step + i * Math.PI);
      foot.position.z = swing * 0.75 * stride - (state.grounded ? 0 : 0.2);
      foot.position.y = Math.max(0, Math.cos(step + i * Math.PI)) * 0.5 * stride;
    });
    this.hands.forEach((hand, i) => {
      hand.position.z = -Math.sin(step + i * Math.PI) * 0.6 * stride;
      hand.position.y = idle * 2 + (state.grounded ? 0 : 0.7 * lively);
      // Al llegar saluda con la mano derecha
      const waving = i === 0 ? this.wave : 0;
      hand.position.y += waving * 1.5;
      hand.position.x = -waving * (0.15 + 0.3 * lively * Math.sin(this.seconds * 7));
    });
    this.body.position.y = idle + Math.abs(Math.sin(step)) * 0.16 * stride * lively;
    this.glow.visible = this.float > 0.05;
    this.glow.scale.set(1, this.float * (1 + 0.15 * lively * Math.sin(this.seconds * 9)), 1);
    this.glow.position.y = (this.glow.scale.y - 1) * 2.2;

    this.root.position.set(x, 0, z);
    this.pose.position.y = this.height + FEET * SCALE * (1 + this.stretch);
    this.pose.scale.set(SCALE * (1 - this.stretch / 2), SCALE * (1 + this.stretch), SCALE * (1 - this.stretch / 2));
    // El dibujo mira a +z; el rumbo 0 es +x
    this.pose.rotation.set(this.lean, Math.PI / 2 - state.heading, 0, 'YXZ');

    const away = this.height - state.ground;
    this.shadow.position.y = state.ground + 0.03;
    this.shadow.material.opacity = 0.34 + Math.min(0.12, away * 0.1);
    this.shadow.scale.setScalar(Math.max(0.55, 1 - away * 0.06));
  }

  /** Montado en algo que se mueve, su sombra propia quedaría flotando. */
  hideShadow(): void {
    this.shadow.visible = false;
  }

  dispose(): void {
    this.root.removeFromParent();
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    this.bricks.dispose();
  }
}
