/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Humo de colores y fuego de cohete. Nada parpadea: todo crece y se apaga suave.
 */

import * as THREE from 'three';

const COUNT = 110;
const LIFE = 3.2;
const SPACING = 0.45;
/** Los colores de las diez energías ORBI, en orden de arcoíris. */
const COLORS = ['#ff3b5c', '#ff7a1a', '#ffd400', '#b6ff00', '#2effc7', '#00e5ff', '#1e90ff', '#9b6bff', '#ff3bd4', '#ffffff'];

/** Estela de bolitas. Son una sola llamada de dibujo. */
export class RainbowTrail {
  readonly root: THREE.InstancedMesh;
  private readonly puffs: { at: THREE.Vector3; age: number }[] = [];
  private readonly last = new THREE.Vector3(Infinity, 0, 0);
  private next = 0;

  constructor() {
    this.root = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 8), new THREE.MeshLambertMaterial({ emissive: 0x333333 }), COUNT
    );
    const [hidden, color] = [new THREE.Matrix4().makeScale(0, 0, 0), new THREE.Color()];
    for (let i = 0; i < COUNT; i++) {
      this.root.setMatrixAt(i, hidden);
      this.root.setColorAt(i, color.set(COLORS[i % COLORS.length]));
      this.puffs.push({ at: new THREE.Vector3(), age: LIFE });
    }
    this.root.frustumCulled = false;
    this.root.raycast = () => {};
  }

  update(time: number, source: THREE.Vector3 | null, size: number): void {
    if (source && (this.last.x === Infinity || this.last.distanceTo(source) > SPACING * size)) {
      this.last.copy(source);
      const puff = this.puffs[this.next];
      puff.at.copy(source);
      puff.age = 0;
      this.next = (this.next + 1) % COUNT;
    }
    const matrix = new THREE.Matrix4();
    this.puffs.forEach((puff, i) => {
      if (puff.age >= LIFE) return;
      puff.age = Math.min(LIFE, puff.age + time);
      const t = puff.age / LIFE;
      const scale = size * 0.42 * Math.min(1, t * 6) * Math.sqrt(1 - t);
      matrix.makeScale(scale, scale, scale).setPosition(puff.at);
      this.root.setMatrixAt(i, matrix);
    });
    this.root.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.root.removeFromParent();
    this.root.geometry.dispose();
    (this.root.material as THREE.Material).dispose();
    this.root.dispose();
  }
}

const FIRE_LENGTH = 5.5;

/** Fuego bajo un cohete: tres conos que se alargan al subir. Cuelga hacia abajo desde su origen. */
export class RocketFire {
  readonly root = new THREE.Group();
  private power = 0;
  private seconds = 0;

  constructor(width: number, private readonly calm: boolean) {
    [['#ff7a1a', 1, 1], ['#ffc21a', 0.7, 0.75], ['#fff6cf', 0.4, 0.5]].forEach(([color, wide, long]) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(width * 0.5 * (wide as number), FIRE_LENGTH * (long as number), 16)
          .rotateX(Math.PI).translate(0, -FIRE_LENGTH / 2 * (long as number), 0),
        new THREE.MeshBasicMaterial({ color: color as string, transparent: true, opacity: 0.85, depthWrite: false })
      );
      cone.raycast = () => {};
      this.root.add(cone);
    });
  }

  /** `thrust` va de 0 a 1. */
  update(time: number, thrust: number): void {
    this.seconds += time;
    this.power += (thrust - this.power) * (1 - Math.exp(-time * 7));
    const wave = this.calm ? 0 : Math.sin(this.seconds * 9) * 0.08;
    this.root.visible = this.power > 0.03;
    this.root.scale.set(0.5 + this.power * 0.5, Math.max(0.01, this.power * (1 + wave)), 0.5 + this.power * 0.5);
  }

  dispose(): void {
    this.root.removeFromParent();
    this.root.children.forEach(cone => {
      (cone as THREE.Mesh).geometry.dispose();
      ((cone as THREE.Mesh).material as THREE.Material).dispose();
    });
  }
}
