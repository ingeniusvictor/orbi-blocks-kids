/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La energía de cada héroe hecha dibujo alrededor suyo mientras enseña: rayos de luz, agua que
 * gira, líneas de un imán, electrones, moléculas de agua. Es lo que se ve si no se oye.
 */

import * as THREE from 'three';

/** Dónde va una partícula y qué tan grande es. `x`, `y` y `z` en casillas, con los pies en el origen. */
export interface Speck { x: number; y: number; z: number; size: number; tint: number }

/** `i` de `n` partículas, a los `t` segundos. `tint` elige el color de la lista. */
type Pattern = (i: number, n: number, t: number) => Speck;

const TURN = Math.PI * 2;
const loop = (x: number) => x - Math.floor(x);
/** Un número fijo para cada partícula, entre 0 y 1. */
const own = (i: number, k = 1) => loop(Math.sin(i * 12.9898 * k + k * 78.233) * 43758.5453);
const fade = (x: number) => Math.sin(Math.min(1, Math.max(0, x)) * Math.PI);

export const PATTERNS: Record<string, { colors: string[]; at: Pattern }> = {
  // La luz sale en todas direcciones, en línea recta
  foton: {
    colors: ['#ffd60a', '#fff3b0', '#ff9f1c'],
    at: (i, n, t) => {
      const ray = i % 14;
      const along = loop(Math.floor(i / 14) / Math.ceil(n / 14) + t * 0.32);
      const angle = ray / 14 * TURN;
      const away = 6 + along * 8;
      return { x: Math.cos(angle) * away, y: 7 + Math.sin(angle) * away * 0.8, z: -2.4, size: fade(along) * 0.34, tint: ray % 3 };
    }
  },
  // Dos corrientes de agua que suben girando
  hydro: {
    colors: ['#168bff', '#8bd3ff', '#ffffff'],
    at: (i, n, t) => {
      const up = loop(i / n + t * 0.13);
      const angle = up * TURN * 2 + (i % 2) * Math.PI + t * 0.5;
      const wide = 6.2 + Math.sin(up * Math.PI) * 1.4;
      return { x: Math.cos(angle) * wide, y: up * 13.5, z: Math.sin(angle) * wide * 0.7, size: fade(up) * (0.3 + own(i) * 0.16), tint: i % 5 === 0 ? 2 : i % 2 };
    }
  },
  // El viento en remolino
  aero: {
    colors: ['#00e5ff', '#ffffff', '#a5f3fc'],
    at: (i, n, t) => {
      const lane = i % 5;
      const along = loop(Math.floor(i / 5) / (n / 5) + t * (0.16 + lane * 0.03));
      const angle = along * TURN * 1.35 + lane * 1.3;
      const wide = 5.4 + lane * 0.8;
      return { x: Math.cos(angle) * wide, y: 1.6 + lane * 2.6 + Math.sin(angle * 2) * 0.5, z: Math.sin(angle) * wide * 0.75, size: fade(along) * 0.3, tint: lane % 3 };
    }
  },
  // El calor sube
  termo: {
    colors: ['#ff6a00', '#ffd60a', '#ff315a'],
    at: (i, n, t) => {
      const up = loop(own(i) + t * (0.12 + own(i, 2) * 0.12));
      const angle = own(i, 3) * TURN;
      const wide = 4.6 + own(i, 4) * 3;
      return { x: Math.cos(angle) * wide + Math.sin(t * 1.3 + i) * 0.4, y: up * 13.5, z: Math.sin(angle) * wide * 0.7, size: fade(up) * (0.2 + own(i, 5) * 0.24), tint: i % 3 };
    }
  },
  // Las líneas de un imán salen por un polo y entran por el otro
  magne: {
    colors: ['#ff2bd6', '#8bd3ff', '#ffffff'],
    at: (i, n, t) => {
      const line = i % 6;
      const along = loop(Math.floor(i / 6) / (n / 6) + t * 0.11);
      const angle = 0.28 + along * (Math.PI - 0.56);
      const away = (6.6 + (line % 3) * 1.9) * Math.sin(angle) ** 2 + 0.8;
      const side = line < 3 ? 1 : -1;
      return { x: side * away * Math.sin(angle), y: 6.8 + away * Math.cos(angle) * 1.15, z: -0.5, size: 0.27, tint: along < 0.5 ? 0 : 1 };
    }
  },
  // Electrones alrededor de un núcleo
  aton: {
    colors: ['#a6ff00', '#ffd60a', '#ffffff'],
    at: (i, n, t) => {
      const orbit = i % 3;
      const back = Math.floor(i / 3) / (n / 3);
      const angle = t * (1.5 + orbit * 0.25) + orbit * 2.1 - back * 2.6;
      const tilt = orbit / 3 * Math.PI;
      const [u, v] = [Math.cos(angle) * 8.2, Math.sin(angle) * 2.9];
      return { x: u * Math.cos(tilt) - v * Math.sin(tilt), y: 7 + (u * Math.sin(tilt) + v * Math.cos(tilt)) * 0.85, z: Math.sin(angle) * 3.6, size: back < 0.05 ? 0.62 : 0.24 * (1 - back) ** 1.4, tint: back < 0.05 ? 1 : 0 };
    }
  },
  // Pelotas que rebotan y ruedan alrededor
  kinetrix: {
    colors: ['#ff315a', '#ffd60a', '#168bff'],
    at: (i, n, t) => {
      const ball = i % 9;
      const back = Math.floor(i / 9) / (n / 9);
      const now = t - back * 0.42;
      const angle = ball / 9 * TURN + now * 0.8;
      const jump = Math.abs(Math.sin(now * 2.1 + ball * 0.9));
      return { x: Math.cos(angle) * 6.8, y: 0.6 + jump * (3 + (ball % 3) * 1.5), z: Math.sin(angle) * 5, size: back === 0 ? 0.62 : 0.26 * (1 - back), tint: ball % 3 };
    }
  },
  // Agua: un oxígeno y dos hidrógenos
  h2nova: {
    colors: ['#ff5d73', '#ffffff', '#00ffc6'],
    at: (i, n, t) => {
      const molecule = Math.floor(i / 3);
      const part = i % 3;
      const count = Math.ceil(n / 3);
      const angle = molecule / count * TURN + t * 0.22;
      const spin = t * 0.9 + molecule * 1.7;
      const [cx, cy, cz] = [Math.cos(angle) * 7.4, 6.8 + Math.sin(t * 0.6 + molecule * 1.9) * 4.4, Math.sin(angle) * 4.6];
      if (part === 0) return { x: cx, y: cy, z: cz, size: 0.52, tint: 0 };
      const bond = spin + (part === 1 ? 0.91 : -0.91);
      return { x: cx + Math.cos(bond) * 0.72, y: cy + Math.sin(bond) * 0.72, z: cz + 0.1, size: 0.3, tint: 1 };
    }
  },
  // Cada chispa está a la vez en dos lugares, más en uno que en otro
  quantum: {
    colors: ['#8b5cff', '#00e5ff', '#ffffff'],
    at: (i, n, t) => {
      const pair = Math.floor(i / 2);
      const angle = own(pair, 2) * TURN + t * 0.12;
      const wide = 5.4 + own(pair, 3) * 3;
      const share = 0.5 + Math.sin(t * 0.9 + pair * 1.4) * 0.42;
      const side = i % 2 ? 1 : -1;
      return { x: Math.cos(angle) * wide * side, y: 1.6 + own(pair, 4) * 11, z: Math.sin(angle) * 3.4 * side, size: 0.44 * (side > 0 ? share : 1 - share), tint: pair % 3 };
    }
  },
  // Hojas y semillas que bajan meciéndose
  gaia: {
    colors: ['#4ade80', '#a3e635', '#fbbf24'],
    at: (i, n, t) => {
      const down = loop(own(i) + t * (0.05 + own(i, 2) * 0.05));
      const angle = own(i, 3) * TURN + t * 0.25;
      const wide = 4.8 + own(i, 4) * 3.4;
      return { x: Math.cos(angle) * wide + Math.sin(t * 1.1 + i * 2) * 0.7, y: 13.5 * (1 - down), z: Math.sin(angle) * wide * 0.7, size: fade(down) * 0.36, tint: i % 3 };
    }
  },
  // Todas las energías dan vueltas juntas
  city: {
    colors: ['#ffd60a', '#168bff', '#00e5ff', '#ff6a00', '#ff2bd6', '#a6ff00', '#ff315a', '#00ffc6', '#8b5cff', '#4ade80'],
    at: (i, n, t) => {
      const lane = i % 10;
      const back = Math.floor(i / 10) / (n / 10);
      const angle = lane / 10 * TURN + t * 0.9 - back * 0.5;
      return { x: Math.cos(angle) * 7.4, y: 6.8 + Math.sin(angle * 2 + t * 0.6) * 3.6, z: Math.sin(angle) * 4.8, size: 0.5 * (1 - back) ** 1.3, tint: lane };
    }
  }
};

const COUNT = 70;

export class EnergyShow {
  readonly mesh: THREE.InstancedMesh;
  private readonly pattern: { colors: string[]; at: Pattern };
  private level = 0;
  private seconds = 0;

  constructor(worldId: string) {
    this.pattern = PATTERNS[worldId] ?? PATTERNS.city;
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), COUNT);
    this.mesh.name = 'energy_show';
    this.mesh.frustumCulled = false;
    this.mesh.raycast = () => {};
    this.mesh.visible = false;
    const colors = this.pattern.colors.map(color => new THREE.Color(color));
    for (let i = 0; i < COUNT; i++) this.mesh.setColorAt(i, colors[this.pattern.at(i, COUNT, 0).tint % colors.length]);
    this.draw();
  }

  /** `calm` lo muestra quieto: se entiende igual y nada se mueve. */
  update(time: number, wanted: boolean, calm: boolean): void {
    this.level = calm ? Number(wanted) : THREE.MathUtils.damp(this.level, Number(wanted), 3.5, time);
    this.mesh.visible = this.level > 0.02;
    if (!this.mesh.visible) return;
    if (!calm) this.seconds += time;
    this.draw();
  }

  private draw(): void {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < COUNT; i++) {
      const { x, y, z, size } = this.pattern.at(i, COUNT, this.seconds);
      const s = Math.max(1e-4, size * this.level);
      this.mesh.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(x, y, z));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
    this.mesh.removeFromParent();
  }
}
