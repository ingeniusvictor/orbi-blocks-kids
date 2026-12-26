/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Un paisaje de maxi bloques por energía, dentro de un círculo de radio 5. El mismo dibujo es
 * la isla que se ve en el multiverso y el lugar que rodea la mesa al llegar.
 */

import { BrickKit } from './brickKit';

export type Landmark = (kit: BrickKit) => void;

const TAU = Math.PI * 2;

export const tree = (k: BrickKit, x: number, z: number, size: number, leaves: string) => k.at(x, 0, z, size, 0, t => t
  .cylinder(0, 0, 0, 0.28, 1.2, '#9a5b2e')
  .box(0, 1.1, 0, 2, 1, 2, leaves).box(0, 2.1, 0, 1.2, 0.9, 1.2, leaves, { studs: true }));

export const cloud = (k: BrickKit, x: number, y: number, z: number, size: number, phase = 0) => k.move(x, y, z, { bob: 0.25, pace: 0.7, phase }, c => c
  .ball(0, 0, 0, size, '#ffffff').ball(size, -0.15 * size, 0.1, size * 0.7, '#f4fbff').ball(-size, -0.12 * size, 0, size * 0.75, '#f4fbff'));

export const solarPanel = (k: BrickKit, x: number, z: number) => k
  .cylinder(x, 0, z, 0.12, 0.9, '#cbd5e1')
  .box(x, 0.85, z, 2.2, 0.14, 1.5, '#f8fafc', { turn: [0.5, 0, 0] })
  .box(x - 0.52, 0.94, z + 0.04, 0.95, 0.12, 1.3, '#1e40af', { turn: [0.5, 0, 0] })
  .box(x + 0.52, 0.94, z + 0.04, 0.95, 0.12, 1.3, '#1d4ed8', { turn: [0.5, 0, 0] });

const foton: Landmark = k => {
  k.box(-1, 0, -2.4, 6, 1, 3, '#f7b733', { studs: true }).box(-1.5, 1, -2.6, 3, 1, 2, '#ffc94d', { studs: true });
  k.move(1.6, 4.4, -2.4, { spin: [0, 0, 0.18] }, s => {
    s.ball(0, 0, 0, 1.5, '#ffd60a', { glow: true });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      s.box(Math.cos(a) * 2.3, Math.sin(a) * 2.3 - 0.45, 0, 0.36, 0.9, 0.36, i % 2 ? '#ff9f1c' : '#ffe566', { glow: true, turn: [0, 0, a - Math.PI / 2] });
    }
  });
  solarPanel(k, -2.6, 1.6);
  solarPanel(k, 0.1, 2.3);
  solarPanel(k, 2.8, 1.5);
};

const hydro: Landmark = k => {
  for (let i = 0; i < 5; i++) for (let level = 0; level < 3; level++) {
    if (i === 2 && level === 2) continue;
    k.box(-4 + i * 2, level * 1.15, -2.2, 1.96, 1.1, 1.6, (i + level) % 2 ? '#dbeafe' : '#93c5fd', { studs: level === 2 || (i === 2 && level === 1) });
  }
  k.box(0, 0.1, -1.25, 1.7, 2.7, 0.3, '#38bdf8', { glow: true }).box(-0.4, 0.1, -1.08, 0.3, 2.5, 0.12, '#e0f7ff', { glow: true }).box(0.45, 0.1, -1.08, 0.25, 2.5, 0.12, '#bae6fd', { glow: true });
  k.cylinder(0, 0, 1.4, 3.6, 0.22, '#0ea5e9').cylinder(0, 0.02, 1.4, 2.9, 0.24, '#38bdf8');
  k.move(1, 0.35, 1.7, { bob: 0.12, pace: 1.4 }, b => b
    .box(0, 0, 0, 2.4, 0.6, 1.2, '#ff315a').box(-0.2, 0.6, 0, 1, 0.7, 0.8, '#ffffff', { studs: true })
    .cylinder(0.75, 0.6, 0, 0.1, 1.8, '#9a5b2e').box(0.45, 1.3, 0, 0.7, 0.9, 0.08, '#ffd60a'));
};

export const turbine = (k: BrickKit, x: number, z: number, size: number, speed: number) => k.at(x, 0, z, size, 0.25, t => {
  t.cylinder(0, 0, 0, 0.42, 0.5, '#22d3ee').cylinder(0, 0.4, 0, 0.2, 4.4, '#ffffff').box(0, 4.6, 0, 0.6, 0.6, 1, '#ffffff');
  t.move(0, 4.9, 0.62, { spin: [0, 0, speed] }, r => {
    r.ball(0, 0, 0, 0.3, '#00e5ff');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      r.box(Math.cos(a) * 1.25, Math.sin(a) * 1.25 - 1.05, 0, 0.36, 2.1, 0.12, '#f0fdff', { turn: [0, 0, a - Math.PI / 2] });
    }
  });
});

const aero: Landmark = k => {
  k.box(0, 0, -1.6, 7, 0.8, 3, '#7dd3fc', { studs: true }).box(2, 0, 2, 3, 0.6, 2, '#a5f3fc', { studs: true });
  k.at(0, 0.8, 0, 1, 0, up => { turbine(up, -2.2, -1.8, 1, 0.9); turbine(up, 1.8, -1.6, 0.8, 1.2); });
  cloud(k, -2.6, 2.1, 2, 0.75);
  cloud(k, 3.2, 3.4, 1.2, 0.6, 2);
  k.move(0.2, 3.3, 2.3, { bob: 0.35, pace: 0.6, phase: 1 }, b => b
    .ball(0, 0.9, 0, 0.85, '#ff6a00').ring(0, 0.85, 0, 0.84, '#ffd60a', { turn: [Math.PI / 2, 0, 0] }).box(0, -0.75, 0, 0.55, 0.45, 0.55, '#9a5b2e'));
};

const termo: Landmark = k => {
  const rings = [[8, '#5b3a34'], [6.4, '#6d4038'], [4.8, '#82483a'], [3.4, '#9a4d33']] as const;
  rings.forEach(([width, color], level) => k.box(0, level * 1.05, -0.6, width, 1.05, width * 0.86, color, { studs: true }));
  k.box(0, 4.2, -0.6, 1.9, 0.3, 1.6, '#ff6a00', { glow: true });
  [0.2, -0.3, 0.35, 0].forEach((shift, i) => k
    .box(shift, 3.18 - i * 1.05, 0.95 + i * 0.68, 1.1 - i * 0.08, 1.08, 0.2, i % 2 ? '#ff8c1a' : '#ff5a00', { glow: true }).box(shift, 3.12 - i * 1.05, 1.2 + i * 0.68, 1, 0.14, 0.72, '#ffb020', { glow: true }));
  for (let i = 0; i < 3; i++) k.move(-0.5 + i * 0.5, 5.2 + i * 0.35, -0.6, { bob: 0.5, pace: 1.1, phase: i * 2 }, b => b.box(0, 0, 0, 0.45, 0.45, 0.45, i === 1 ? '#ffd60a' : '#ff6a00', { glow: true }));
};

const magne: Landmark = k => {
  k.box(0, 0, -1.4, 6, 0.9, 3, '#c026d3', { studs: true });
  for (const side of [-1, 1]) {
    k.box(side * 1.9, 3, -1.4, 1.2, 2, 1.2, '#ff2bd6').box(side * 1.9, 5, -1.4, 1.22, 0.9, 1.22, '#e2e8f0', { studs: true });
  }
  k.box(0, 1.6, -1.4, 3, 1.2, 1.2, '#ff2bd6').box(-1.62, 2, -1.4, 1.2, 1.2, 1.2, '#ff2bd6', { turn: [0, 0, 0.75] }).box(1.62, 2, -1.4, 1.2, 1.2, 1.2, '#ff2bd6', { turn: [0, 0, -0.75] }).box(0, 0.9, -1.4, 1.2, 0.8, 1.2, '#a21caf');
  ['#ffd60a', '#00e5ff', '#a6ff00'].forEach((color, i) => k.move(-0.9 + i * 0.9, 4.3 + (i % 2) * 0.9, -1.4, { bob: 0.28, pace: 1.3, phase: i * 1.7, spin: [0, 0.5, 0] }, b => b.box(0, -0.3, 0, 0.62, 0.62, 0.62, color)));
  k.ring(0, 1.1, 2, 1.2, '#f5a8ff', { glow: true, turn: [Math.PI / 2, 0, 0] }).ring(0, 1.1, 2, 0.7, '#ff7be9', { glow: true, turn: [Math.PI / 2, 0, 0] }).box(0, 0, 2, 1, 1, 1, '#7e22ce', { studs: true });
};

const aton: Landmark = k => {
  k.box(0, 0, -0.8, 5, 0.8, 4, '#65a30d', { studs: true }).cylinder(0, 0.8, -0.8, 0.5, 1, '#e2e8f0');
  ([[0, 0, 0], [0.55, 0.3, 0.2], [-0.5, 0.35, 0.1], [0.05, -0.45, 0.35], [0, 0.35, -0.5]] as const).forEach(([x, y, z], i) => k.ball(x, 3.7 + y, z - 0.8, 0.62, i % 2 ? '#f7ff8a' : '#a6ff00', { glow: i === 0 }));
  [0, 1, 2].forEach(i => k.at(0, 3.7, -0.8, 1, (i * Math.PI) / 3, o => o
    .ring(0, 0, 0, 2.5, '#d9f99d', { turn: [1.1, 0, 0] })
    .move(0, 0, 0, { spin: [0, 0.9 + i * 0.2, 0] }, e => e.ball(2.5, 0, 0, 0.32, ['#00e5ff', '#ff2bd6', '#ffd60a'][i], { glow: true }))));
  tree(k, -3.2, 2.2, 0.8, '#4ade80');
  tree(k, 3.3, 1.8, 0.65, '#22c55e');
};

const kinetrix: Landmark = k => {
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    k.box(Math.cos(a) * 3.7, 0, Math.sin(a) * 3, 1.5, 0.3, 1.35, '#334155', { turn: [0, -a, 0] });
    if (i % 2) k.box(Math.cos(a) * 4.5, 0, Math.sin(a) * 3.75, 0.5, 0.45, 0.5, i % 4 === 1 ? '#ff315a' : '#ffffff', { turn: [0, -a, 0] });
  }
  k.move(0, 0.3, 0, { spin: [0, 0.8, 0] }, c => c
    .box(3.1, 0.2, 0, 0.95, 0.45, 1.7, '#ff315a').box(3.1, 0.65, 0.1, 0.75, 0.4, 0.7, '#ffd60a', { studs: true })
    .cylinder(2.6, 0.2, 0.5, 0.26, 0.2, '#0f172a', { turn: [0, 0, Math.PI / 2] }).cylinder(3.6, 0.2, 0.5, 0.26, 0.2, '#0f172a', { turn: [0, 0, Math.PI / 2] })
    .cylinder(2.6, 0.2, -0.5, 0.26, 0.2, '#0f172a', { turn: [0, 0, Math.PI / 2] }).cylinder(3.6, 0.2, -0.5, 0.26, 0.2, '#0f172a', { turn: [0, 0, Math.PI / 2] }));
  k.box(0, 0, 0, 2.4, 0.8, 2, '#be123c', { studs: true });
  k.move(0, 2.9, 0, { spin: [0, 0, 0.5] }, g => {
    g.cylinder(0, -0.3, 0, 1.4, 0.6, '#ff315a', { turn: [Math.PI / 2, 0, 0] }).cylinder(0, -0.35, 0, 0.55, 0.7, '#ffd60a', { turn: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.box(Math.cos(a) * 1.55, Math.sin(a) * 1.55 - 0.28, 0, 0.56, 0.56, 0.58, '#ff315a', { turn: [0, 0, a] });
    }
  });
};

const h2nova: Landmark = k => {
  k.box(0, 0, -1.6, 7, 0.7, 3, '#2dd4bf', { studs: true });
  [-2.2, 0.1].forEach(x => k.cylinder(x, 0.7, -1.8, 0.95, 2.6, '#f0fdfa').ball(x, 3.3, -1.8, 0.95, '#f0fdfa').cylinder(x, 1.5, -1.8, 0.98, 0.5, '#00d6a8'));
  k.box(2.4, 0.7, -1.7, 1.6, 1.4, 1.6, '#0d9488', { studs: true });
  [[2.4, 4.1, -1.2, 0.7], [-2.6, 1.6, 2, 0.6], [1.2, 2.2, 2.2, 0.5]].forEach(([x, y, z, r], i) => k.move(x, y, z, { bob: 0.4, pace: 0.9, phase: i * 2.1 }, m => m
    .ball(-r * 0.75, 0, 0, r, '#00ffc6').ball(r * 0.75, 0, 0, r, '#7cf7df').cylinder(0, -r * 0.6, 0, r * 0.4, r * 1.2, '#ffffff', { turn: [0, 0, Math.PI / 2] })));
};

const quantum: Landmark = k => {
  k.box(0, 0, -1, 5, 0.8, 3, '#6d28d9', { studs: true }).box(-1.9, 0.8, -1, 1, 1, 1.4, '#8b5cff', { studs: true }).box(1.9, 0.8, -1, 1, 1, 1.4, '#8b5cff', { studs: true });
  k.cylinder(0, 3.45, -1, 1.75, 0.1, '#c4b5fd', { glow: true, turn: [Math.PI / 2, 0, 0] }).cylinder(0, 3.45, -0.96, 1.15, 0.12, '#ede9fe', { glow: true, turn: [Math.PI / 2, 0, 0] });
  k.move(0, 3.5, -1, { spin: [0, 0, 0.35] }, r => {
    r.ring(0, 0, 0, 2, '#8b5cff');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      r.box(Math.cos(a) * 2.05, Math.sin(a) * 2.05 - 0.25, 0, 0.5, 0.5, 0.6, i % 2 ? '#00e5ff' : '#a78bfa', { turn: [0, 0, a] });
    }
  });
  [[-3.4, 2.4, 1.4], [3.4, 2.9, 1.2], [-2.5, 5, -0.5], [2.9, 5.2, -0.4]].forEach(([x, y, z], i) => k.move(x, y, z, { bob: 0.3, pace: 0.8, phase: i, spin: [0.3, 0.4, 0] }, c => c.box(0, -0.4, 0, 0.8, 0.8, 0.8, i % 2 ? '#c084fc' : '#22d3ee')));
};

const RAINBOW = ['#ff315a', '#ff9f1c', '#ffd60a', '#4ade80', '#38bdf8', '#8b5cff'];

const gaia: Landmark = k => {
  k.box(-0.6, 0, -1.8, 6, 0.8, 3, '#4ade80', { studs: true });
  RAINBOW.forEach((color, band) => {
    const radius = 3.9 - band * 0.36;
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI;
      k.box(Math.cos(a) * radius, 0.4 + Math.sin(a) * radius, -2.6, 0.37, 0.95, 0.5, color, { turn: [0, 0, a] });
    }
  });
  tree(k, -1.2, 0.6, 1.25, '#16a34a');
  tree(k, 2.4, 1.2, 0.9, '#22c55e');
  tree(k, -3.4, 1.9, 0.75, '#65a30d');
  [['#ff2bd6', 0.6, 2.6], ['#ffd60a', -1.6, 3], ['#ff6a00', 3.6, 2.7]].forEach(([color, x, z]) => k
    .cylinder(x as number, 0, z as number, 0.07, 0.6, '#15803d').ball(x as number, 0.72, z as number, 0.26, color as string).ball(x as number, 0.76, (z as number) + 0.18, 0.12, '#ffffff'));
  k.move(1.2, 3.2, 1.6, { bob: 0.4, pace: 1.2, spin: [0, 0.4, 0] }, b => b.box(-0.3, 0, 0, 0.5, 0.08, 0.6, '#ff2bd6', { turn: [0, 0, 0.5] }).box(0.3, 0, 0, 0.5, 0.08, 0.6, '#ff2bd6', { turn: [0, 0, -0.5] }));
};

const city: Landmark = k => {
  const tower = (x: number, z: number, w: number, levels: number, color: string, roof: string) => {
    for (let i = 0; i < levels; i++) {
      k.box(x, i * 1.1, z, w, 1.06, w, color);
      for (const side of [-1, 1]) k.box(x + side * w * 0.22, i * 1.1 + 0.3, z + w / 2, w * 0.24, 0.5, 0.06, '#fff3b0', { glow: true });
    }
    k.box(x, levels * 1.1, z, w + 0.2, 0.35, w + 0.2, roof, { studs: true });
  };
  tower(-2.4, -1.8, 1.9, 4, '#ff6a00', '#ffd60a');
  tower(0.2, -2, 2, 5, '#168bff', '#ffffff');
  tower(2.7, -1.6, 1.8, 3, '#ff2bd6', '#a6ff00');
  tower(-3, 1.4, 1.6, 2, '#a6ff00', '#ff315a');
  k.box(0.6, 0, 1.6, 6, 0.12, 1.5, '#475569').box(-0.6, 0.12, 1.6, 0.9, 0.03, 0.14, '#ffffff').box(1.4, 0.12, 1.6, 0.9, 0.03, 0.14, '#ffffff');
  tree(k, 3.8, 3.2, 0.6, '#22c55e');
};

export const LANDMARKS: Record<string, Landmark> = {
  foton, hydro, aero, termo, magne, aton, kinetrix, h2nova, quantum, gaia, city
};
