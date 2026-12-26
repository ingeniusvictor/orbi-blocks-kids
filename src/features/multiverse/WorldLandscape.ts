/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que rodea la mesa: cielo, suelo y paisaje de maxi bloques de cada mundo. Está siempre fuera
 * de la mesa y más abajo que ella, así que no estorba al construir ni cambia el color de una pieza.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet, createRandom } from './brickKit';
import { cloud, LANDMARKS, solarPanel, tree, turbine } from './landmarks';
import { createSkyDome, createStars, disposeDrawing } from './sky';
import { getPortalByWorldId } from './worlds';

/** Suelo del paisaje: la mesa queda en alto, como una isla. */
const FLOOR = -5;
const SKY_RADIUS = 420;
/** Distancia entre el borde de la mesa y lo primero que se dibuja. */
const CLEARANCE = 7;
const PLOTS = 9;

type Filler = (kit: BrickKit, random: () => number) => void;
interface Scenery {
  top: string; horizon: string; ground: string; hills: readonly string[]; stars?: boolean; filler: Filler;
  /** En un mundo entero, si lo de siempre no le va: ahí las calles y el agua ya están en el suelo. */
  wild?: Filler;
}

const pick = <T,>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)];

export const drawHill = (k: BrickKit, x: number, z: number, size: number, color: string) => {
  for (let i = 0; i < 3; i++) k.box(x + i * 0.3, i * size * 0.32, z, size * (2.4 - i * 0.7), size * 0.32, size * (1.9 - i * 0.55), color, { studs: i === 2 });
};
const cube = (k: BrickKit, x: number, y: number, z: number, size: number, color: string, phase: number) =>
  k.move(x, y, z, { bob: 0.4, pace: 0.7, phase, spin: [0, 0.25, 0] }, c => c.box(0, -size / 2, 0, size, size, size, color));
const forest = (k: BrickKit, random: () => number, leaves: readonly string[]) => {
  for (let i = 0; i < 4; i++) tree(k, (random() - 0.5) * 9, (random() - 0.5) * 7, 0.7 + random() * 0.6, pick(leaves, random));
};

export const SCENERY: Record<string, Scenery> = {
  mesa: {
    top: '#3f9bf0', horizon: '#e4f5ff', ground: '#8fd16a', hills: ['#79c257', '#a5dc7c'],
    filler: (k, random) => { forest(k, random, ['#3fae58', '#5cc46a', '#f59e42']); }
  },
  foton: {
    top: '#2f9bf5', horizon: '#ffedb0', ground: '#f6cf6b', hills: ['#f2bd4b', '#fbd77f'],
    filler: (k, random) => {
      for (let i = 0; i < 3; i++) solarPanel(k, -4 + i * 4, (random() - 0.5) * 4);
      tree(k, 1.5, 4.5, 0.8, '#7cc04b');
    }
  },
  hydro: {
    top: '#1473e6', horizon: '#c9efff', ground: '#2ea3ee', hills: ['#f4dfa6', '#efd48e'],
    filler: (k, random) => {
      k.cylinder(0, 0, 0, 4, 0.5, '#f4dfa6');
      tree(k, -1, 0, 1, '#35b56a');
      tree(k, 1.6, 1, 0.7, '#4bc47a');
      k.move(5.5, 0.3, 2, { bob: 0.15, pace: 1.2, phase: random() * 6 }, b => b
        .box(0, 0, 0, 2.2, 0.6, 1.1, '#ff315a').box(0, 0.6, 0, 0.9, 0.7, 0.8, '#ffffff', { studs: true }));
    }
  },
  aero: {
    top: '#2f9df5', horizon: '#f0fbff', ground: '#cdeefa', hills: ['#ffffff', '#e6f7ff'],
    filler: (k, random) => {
      cloud(k, -3, 1.2, 0, 1.7, random() * 6);
      cloud(k, 3, 2.6, -2, 1.3, random() * 6);
      if (random() < 0.5) turbine(k, 0.5, 1.5, 1.2, 0.8);
    }
  },
  termo: {
    top: '#33204d', horizon: '#ff9d5c', ground: '#6a3d38', hills: ['#57322f', '#7a463c'],
    filler: (k, random) => {
      drawHill(k, -2.5, 0, 2.6, '#57322f');
      k.cylinder(3, 0, 1.5, 2.2, 0.12, '#ff7a1a', { glow: true }).cylinder(3, 0.02, 1.5, 1.5, 0.14, '#ffb52e', { glow: true });
      cube(k, 3, 2.2, 1.5, 0.5, '#ffb52e', random() * 6);
    }
  },
  magne: {
    top: '#3b1a78', horizon: '#ffb0ec', ground: '#a262cc', hills: ['#8a48b8', '#c07fe0'],
    filler: (k, random) => {
      k.box(-2, 0, 0, 1.2, 3, 1.2, '#ff2bd6').box(-2, 3, 0, 1.24, 1, 1.24, '#e2e8f0', { studs: true });
      cube(k, 1.5, 3, 0, 1.1, '#ffd60a', random() * 6);
      cube(k, 3.4, 4.6, 1, 0.8, '#00e5ff', random() * 6);
    }
  },
  aton: {
    top: '#179a86', horizon: '#efffc2', ground: '#9ad14f', hills: ['#82bd3d', '#b4e06f'],
    filler: (k, random) => {
      forest(k, random, ['#4cb648', '#79cf4e']);
      k.move(0, 5, 0, { bob: 0.3, pace: 0.8, phase: random() * 6 }, m => m
        .ball(-1, 0, 0, 0.9, '#a6ff00').ball(1, 0.5, 0, 0.7, '#00e5ff').cylinder(0, -0.6, 0, 0.18, 1.6, '#ffffff', { turn: [0, 0, 1.35] }));
    }
  },
  kinetrix: {
    top: '#2c7df0', horizon: '#ffe3d6', ground: '#86c766', hills: ['#6fb352', '#9dd77c'],
    filler: (k, random) => {
      k.box(0, 0, 0, 13, 0.14, 3, '#475569');
      for (let i = 0; i < 4; i++) k.box(-4.5 + i * 3, 0.14, 0, 1.4, 0.04, 0.2, '#ffffff');
      for (let i = 0; i < 7; i++) k.box(-6 + i * 2, 0, 1.8, 1.9, 0.5, 0.5, i % 2 ? '#ffffff' : '#ff315a');
      forest(k, random, ['#3fae58']);
    },
    wild: (k, random) => forest(k, random, ['#3fae58', '#5cc46a', '#f59e42'])
  },
  h2nova: {
    top: '#0e9fb0', horizon: '#ddfff7', ground: '#7fdccb', hills: ['#5ecbb8', '#a4ecdf'],
    filler: (k, random) => {
      k.cylinder(-2, 0, 0, 1.2, 3, '#f0fdfa').ball(-2, 3, 0, 1.2, '#f0fdfa').cylinder(-2, 1, 0, 1.24, 0.6, '#00d6a8');
      for (let i = 0; i < 2; i++) k.move(1.5 + i * 2.6, 3 + i * 1.5, 1, { bob: 0.5, pace: 0.8, phase: random() * 6 }, b => b.ball(0, 0, 0, 0.9, '#7cf7df').ball(1, 0.3, 0, 0.6, '#ffffff'));
    }
  },
  quantum: {
    top: '#0c0730', horizon: '#7c4be0', ground: '#3d2780', hills: ['#33206e', '#553a9e'], stars: true,
    filler: (k, random) => {
      cube(k, -2.5, 3, 0, 1.6, '#8b5cff', random() * 6);
      cube(k, 1.5, 5, -1, 1.1, '#00e5ff', random() * 6);
      k.cone(2.5, 0, 1.5, 0.9, 3.4, '#c4a5ff').cone(4, 0, 0.5, 0.6, 2.2, '#7ee8ff');
    }
  },
  gaia: {
    top: '#3a9bf2', horizon: '#fff3d0', ground: '#7bd15c', hills: ['#5fbd49', '#96de76'],
    filler: (k, random) => {
      forest(k, random, ['#2f9e55', '#4cb648', '#86cf4e']);
      for (let i = 0; i < 6; i++) {
        const [x, z] = [(random() - 0.5) * 11, (random() - 0.5) * 9];
        k.cylinder(x, 0, z, 0.08, 0.6, '#2f8f4a').ball(x, 0.75, z, 0.32, pick(['#ff2bd6', '#ffd60a', '#ff6a00', '#ffffff'], random));
      }
    }
  },
  city: {
    top: '#2f8ef0', horizon: '#e4f4ff', ground: '#8ecb6d', hills: ['#79b95a', '#a2d984'],
    filler: (k, random) => {
      for (let i = 0; i < 3; i++) {
        const levels = 2 + Math.floor(random() * 4);
        const [x, z] = [-4 + i * 3.6, (random() - 0.5) * 4];
        for (let level = 0; level < levels; level++) {
          k.box(x, level * 1.1, z, 2, 1.06, 2, ['#ff8a3d', '#4aa3ff', '#ffd23f', '#ff6fd0'][(i + Math.floor(random() * 2)) % 4])
            .box(x, level * 1.1 + 0.3, z + 1, 1.1, 0.5, 0.06, '#fff3b0', { glow: true });
        }
        k.box(x, levels * 1.1, z, 2.2, 0.3, 2.2, '#ffffff', { studs: true });
      }
      tree(k, 5, 3, 0.8, '#3fae58');
    }
  }
};

export const getSceneryId = (worldId: string): string => getPortalByWorldId(worldId)?.id ?? 'mesa';

interface Plot { group: THREE.Group; angle: number; distance: number; shown: number }

export class WorldLandscape {
  readonly group = new THREE.Group();
  /** Color al que se funde la lejanía. */
  readonly horizon: string;
  private readonly bricks = new BrickSet();
  private readonly backdrop = new THREE.Group();
  private readonly plots: Plot[] = [];
  private seconds = 0;
  /** Al llegar todo está ya en su sitio: solo se mueve cuando gira la cámara. */
  private settled = false;

  constructor(readonly sceneryId: string, columns: number, rows: number) {
    const scenery = SCENERY[sceneryId];
    this.horizon = scenery.horizon;
    this.group.name = 'world_landscape';
    this.backdrop.add(createSkyDome(scenery.top, scenery.horizon, SKY_RADIUS), this.createGround(scenery));
    if (scenery.stars) this.backdrop.add(createStars(260, SKY_RADIUS * 0.95, 2.2));
    this.group.add(this.backdrop);

    const random = createRandom(41 + sceneryId.length * 7 + sceneryId.charCodeAt(0));
    const base = new BrickKit();
    this.drawTableBase(base, columns, rows, scenery.hills[0]);
    this.group.add(this.bricks.build(base));

    // El primer lote queda al fondo, justo enfrente de quien construye
    for (let i = 0; i < PLOTS; i++) {
      const angle = (i / PLOTS) * Math.PI * 2;
      const main = i === 0;
      const size = main ? 2.1 : 1.35;
      const reachX = columns / 2 + CLEARANCE + 6 * size;
      const reachZ = rows / 2 + CLEARANCE + 5 * size;
      const [x, z] = [Math.sin(angle) * reachX * 1.05, -Math.cos(angle) * reachZ];
      const kit = new BrickKit();
      kit.at(0, 0, 0, size, -Math.atan2(x, -z) * 0.6, plot => {
        if (main && LANDMARKS[sceneryId]) LANDMARKS[sceneryId](plot);
        else scenery.filler(plot, random);
        drawHill(plot, (random() - 0.5) * 6, -8 - random() * 3, 3.2 + random() * 1.5, pick(scenery.hills, random));
      });
      const group = this.bricks.build(kit);
      group.position.set(x, FLOOR, z);
      this.group.add(group);
      this.plots.push({ group, angle: Math.atan2(x, z), distance: Math.hypot(x, z), shown: 1 });
    }
  }

  /** Aparta lo que quedaría entre quien mira y la mesa. */
  update(elapsed: number, camera: THREE.Camera, calm: boolean): void {
    if (!calm) this.seconds += elapsed;
    this.bricks.animate(this.seconds);
    const { x, z } = camera.position;
    const facing = Math.atan2(x, z);
    const cameraDistance = Math.hypot(x, z);
    this.plots.forEach(plot => {
      const apart = Math.abs(Math.atan2(Math.sin(plot.angle - facing), Math.cos(plot.angle - facing)));
      const wanted = apart < 0.75 && cameraDistance > plot.distance * 0.45 ? 0 : 1;
      plot.shown = calm || !this.settled ? wanted : THREE.MathUtils.damp(plot.shown, wanted, 6, elapsed);
      plot.group.visible = plot.shown > 0.02;
      plot.group.scale.setScalar(Math.max(0.001, plot.shown));
    });
    this.settled = true;
  }

  dispose(): void {
    disposeDrawing(this.backdrop);
    this.bricks.dispose();
    this.group.removeFromParent();
  }

  /** Suelo que se funde con el horizonte, con una sombra suave bajo la mesa. */
  private createGround({ ground, horizon }: Scenery): THREE.Mesh {
    const geometry = new THREE.RingGeometry(0.1, SKY_RADIUS, 48, 24);
    const position = geometry.getAttribute('position');
    const [near, far, mixed] = [new THREE.Color(ground), new THREE.Color(horizon), new THREE.Color()];
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const away = Math.hypot(position.getX(i), position.getY(i));
      mixed.copy(near).lerp(far, THREE.MathUtils.smoothstep(away, 45, 220)).toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = FLOOR;
    mesh.raycast = () => {};
    return mesh;
  }

  private drawTableBase(k: BrickKit, columns: number, rows: number, color: string): void {
    k.box(0, FLOOR, 0, columns * 0.8, -FLOOR - 1, rows * 0.78, color)
      .box(0, FLOOR, 0, columns * 0.88, 1, rows * 0.86, color);
  }
}
