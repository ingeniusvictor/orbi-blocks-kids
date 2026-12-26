/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Kit de maxi bloques para dibujar paisajes: cientos de piezas con pocas llamadas de dibujo.
 * Es solo decorado. No crea piezas de la creación ni se puede construir encima.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type Shape = 'box' | 'stud' | 'cylinder' | 'cone' | 'ball' | 'ring';
type Vec = [number, number, number];

interface Look {
  /** Botones arriba, como un maxi bloque. */
  studs?: boolean;
  /** Brilla por sí mismo: luces, lava, soles. */
  glow?: boolean;
  /** Giro en radianes. */
  turn?: Vec;
}

/** Movimiento lento y suave. Se detiene por completo con «reducir movimiento». */
export interface Motion { spin?: Vec; bob?: number; pace?: number; phase?: number }

interface Batch { matrices: THREE.Matrix4[]; colors: THREE.Color[] }
interface Moving { motion: Motion; at: THREE.Matrix4; content: Layer }

export class Layer {
  readonly batches = new Map<string, Batch>();
  readonly moving: Moving[] = [];
}

export class BrickKit {
  constructor(readonly layer = new Layer(), private readonly base = new THREE.Matrix4()) {}

  private put(shape: Shape, at: Vec, size: Vec, color: string, { glow, turn = [0, 0, 0] }: Look): void {
    const key = `${shape}${glow ? '*' : ''}`;
    let batch = this.layer.batches.get(key);
    if (!batch) this.layer.batches.set(key, batch = { matrices: [], colors: [] });
    batch.matrices.push(this.base.clone().multiply(new THREE.Matrix4().compose(
      new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)
    )));
    batch.colors.push(new THREE.Color(color));
  }

  /** Bloque apoyado en `y`, centrado en `x`, `z`. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, look: Look = {}): this {
    this.put('box', [x, y + h / 2, z], [w, h, d], color, look);
    if (look.studs) {
      const [columns, rows] = [Math.max(1, Math.round(w)), Math.max(1, Math.round(d))];
      for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
        this.put('stud', [x + ((i + 0.5) / columns - 0.5) * w, y + h + 0.1, z + ((j + 0.5) / rows - 0.5) * d], [1, 1, 1], color, { glow: look.glow });
      }
    }
    return this;
  }

  cylinder(x: number, y: number, z: number, radius: number, h: number, color: string, look: Look = {}): this {
    this.put('cylinder', [x, y + h / 2, z], [radius, h, radius], color, look);
    return this;
  }

  cone(x: number, y: number, z: number, radius: number, h: number, color: string, look: Look = {}): this {
    this.put('cone', [x, y + h / 2, z], [radius, h, radius], color, look);
    return this;
  }

  /** `radius` admite tres medidas para achatar la bola. */
  ball(x: number, y: number, z: number, radius: number | Vec, color: string, look: Look = {}): this {
    this.put('ball', [x, y, z], typeof radius === 'number' ? [radius, radius, radius] : radius, color, look);
    return this;
  }

  ring(x: number, y: number, z: number, radius: number, color: string, look: Look = {}): this {
    this.put('ring', [x, y, z], [radius, radius, radius], color, look);
    return this;
  }

  /** Dibuja lo mismo en otro sitio, tamaño y orientación. */
  at(x: number, y: number, z: number, scale: number, turn: number, draw: (kit: BrickKit) => void): this {
    const here = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(scale, scale, scale)
    );
    draw(new BrickKit(this.layer, this.base.clone().multiply(here)));
    return this;
  }

  /** Un grupo que se mueve alrededor de `x`, `y`, `z`. */
  move(x: number, y: number, z: number, motion: Motion, draw: (kit: BrickKit) => void): this {
    const content = new Layer();
    draw(new BrickKit(content));
    this.layer.moving.push({ motion, at: this.base.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), content });
    return this;
  }
}

/** Geometrías y materiales compartidos por todo un paisaje. */
export class BrickSet {
  private readonly geometries: Record<Shape, THREE.BufferGeometry>;
  private readonly glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private readonly movers: { group: THREE.Group; motion: Motion }[] = [];

  /** `many`: hay cientos a la vista, así que cada curva lleva menos lados. */
  constructor(readonly material: THREE.Material = new THREE.MeshLambertMaterial({ color: 0xffffff }), many = false) {
    this.geometries = {
      box: new RoundedBoxGeometry(1, 1, 1, 1, 0.06),
      stud: new THREE.CylinderGeometry(0.29, 0.31, 0.2, many ? 8 : 12),
      cylinder: new THREE.CylinderGeometry(1, 1, 1, many ? 20 : 48),
      cone: new THREE.ConeGeometry(1, 1, many ? 16 : 32),
      ball: many ? new THREE.SphereGeometry(1, 18, 12) : new THREE.SphereGeometry(1, 32, 22),
      ring: many ? new THREE.TorusGeometry(1, 0.09, 8, 32) : new THREE.TorusGeometry(1, 0.09, 12, 64)
    };
  }

  build(kit: BrickKit): THREE.Group {
    return this.buildLayer(kit.layer);
  }

  private buildLayer(layer: Layer): THREE.Group {
    const group = new THREE.Group();
    layer.batches.forEach(({ matrices, colors }, key) => {
      const glow = key.endsWith('*');
      const mesh = new THREE.InstancedMesh(this.geometries[key.replace('*', '') as Shape], glow ? this.glow : this.material, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      colors.forEach((color, i) => mesh.setColorAt(i, color));
      mesh.computeBoundingSphere();
      mesh.raycast = () => {};
      group.add(mesh);
    });
    layer.moving.forEach(({ motion, at, content }) => {
      const outer = new THREE.Group();
      at.decompose(outer.position, outer.quaternion, outer.scale);
      const inner = this.buildLayer(content);
      outer.add(inner);
      group.add(outer);
      this.movers.push({ group: inner, motion });
    });
    return group;
  }

  animate(seconds: number): void {
    this.movers.forEach(({ group, motion }) => {
      const { spin, bob = 0, pace = 1, phase = 0 } = motion;
      if (spin) group.rotation.set(spin[0] * seconds, spin[1] * seconds, spin[2] * seconds);
      if (bob) group.position.y = Math.sin(seconds * pace + phase) * bob;
    });
  }

  dispose(): void {
    Object.values(this.geometries).forEach(geometry => geometry.dispose());
    this.glow.dispose();
    this.material.dispose();
  }
}

/** Azar repetible: el mismo mundo se ve igual cada vez que se visita. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
