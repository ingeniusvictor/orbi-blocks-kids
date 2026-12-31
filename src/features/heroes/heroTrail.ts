/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El fuego de manos y pies, la estela de chispas y la sombra que marca dónde va volando un héroe.
 */

import * as THREE from 'three';
import { Thruster } from './heroBody';

const FLAMES = 4;
const PUFFS = 36;
const PUFF_SECONDS = 0.75;
const UP = new THREE.Vector3(0, 1, 0);
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

export class HeroTrail {
  readonly group = new THREE.Group();
  private readonly outer: THREE.InstancedMesh;
  private readonly inner: THREE.InstancedMesh;
  private readonly puffs: THREE.InstancedMesh;
  private readonly shadow: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private readonly marks = Array.from({ length: PUFFS }, () => ({ at: new THREE.Vector3(), size: 0, age: PUFF_SECONDS }));
  private next = 0;
  private wait = 0;
  private seconds = 0;

  constructor(color: string) {
    // La punta queda en -y y la base en el origen
    const cone = new THREE.ConeGeometry(0.5, 1, 10, 1, true).rotateX(Math.PI).translate(0, -0.5, 0);
    const paint = (tint: THREE.ColorRepresentation, opacity: number) => new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    this.outer = new THREE.InstancedMesh(cone, paint(color, 0.6), FLAMES);
    this.inner = new THREE.InstancedMesh(cone.clone(), paint('#fffbe6', 0.95), FLAMES);
    this.puffs = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), paint(new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.25), 0.7), PUFFS);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b1026', transparent: true, opacity: 0, depthWrite: false }));
    [this.outer, this.inner, this.puffs, this.shadow].forEach(part => {
      part.frustumCulled = false;
      part.raycast = () => {};
      this.group.add(part);
    });
    this.group.name = 'hero_trail';
    this.clear();
  }

  /** Sin fuego, sin estela y sin sombra. */
  clear(): void {
    [this.outer, this.inner, this.puffs].forEach(mesh => {
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, HIDDEN);
      mesh.instanceMatrix.needsUpdate = true;
    });
    this.marks.forEach(mark => { mark.age = PUFF_SECONDS; });
    this.shadow.material.opacity = 0;
  }

  update(time: number, thrusters: readonly Thruster[], size: number, speed: number, at: THREE.Vector3, ground: number, shown: number): void {
    this.seconds += time;
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < FLAMES; i++) {
      const thruster = thrusters[i];
      if (!thruster) {
        this.outer.setMatrixAt(i, HIDDEN);
        this.inner.setMatrixAt(i, HIDDEN);
        continue;
      }
      // El fuego titila sin parpadear
      const flicker = 0.88 + Math.sin(this.seconds * 31 + i * 2.1) * 0.07 + Math.sin(this.seconds * 47 + i) * 0.05;
      const long = size * thruster.power * (4 + Math.min(1, speed / 14) * 3) * flicker;
      const wide = size * (0.9 + thruster.power * 0.8);
      const turn = new THREE.Quaternion().setFromUnitVectors(UP.clone().negate(), thruster.direction);
      this.outer.setMatrixAt(i, matrix.compose(thruster.at, turn, new THREE.Vector3(wide, long, wide)));
      this.inner.setMatrixAt(i, matrix.compose(thruster.at, turn, new THREE.Vector3(wide * 0.5, long * 0.55, wide * 0.5)));
    }
    this.wait -= time;
    if (speed > 6 && thrusters.length > 0 && this.wait <= 0) {
      this.wait = 0.045;
      const from = thrusters[this.next % thrusters.length];
      Object.assign(this.marks[this.next % PUFFS], { at: from.at.clone().addScaledVector(from.direction, size * 2), size: size * 0.42, age: 0 });
      this.next++;
    }
    this.marks.forEach((mark, i) => {
      mark.age += time;
      const left = Math.max(0, 1 - mark.age / PUFF_SECONDS);
      this.puffs.setMatrixAt(i, left > 0 ? matrix.makeScale(mark.size * left, mark.size * left, mark.size * left).setPosition(mark.at) : HIDDEN);
    });
    [this.outer, this.inner, this.puffs].forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
    const high = Math.max(0, at.y - ground);
    this.shadow.position.set(at.x, ground + 0.12, at.z);
    this.shadow.scale.setScalar(Math.max(0.01, size * 4.2 * (1 + high * 0.03)));
    this.shadow.material.opacity = shown * Math.max(0, 0.24 - high * 0.012);
  }

  dispose(): void {
    [this.outer, this.inner, this.puffs, this.shadow].forEach(part => {
      part.geometry.dispose();
      (part.material as THREE.Material).dispose();
    });
    [this.outer, this.inner, this.puffs].forEach(mesh => mesh.dispose());
    this.group.removeFromParent();
  }
}
