/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La chispa de cada energía: una bolita con cara y, en la cabeza, algo propio de su mundo.
 * Mide unas dos unidades y mira hacia +z.
 */

import { BrickKit } from '../multiverse/brickKit';
import { PortalWorld } from '../multiverse/worlds';

const TAU = Math.PI * 2;
const INK = '#10131f';
const WHITE = '#ffffff';

const HATS: Record<string, (k: BrickKit, color: string) => void> = {
  foton: k => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      k.ball(Math.cos(a) * 1.3, Math.sin(a) * 1.3, -0.1, [0.2, 0.2, 0.2], '#fff3a3', { glow: true });
    }
  },
  hydro: (k, color) => k.cone(0, 0.8, 0, 0.55, 1.1, color).ball(0.35, 0.55, 0.62, 0.16, WHITE, { glow: true }),
  aero: k => k.cylinder(0, 0.9, 0, 0.08, 0.6, WHITE).box(0, 1.5, 0, 2, 0.12, 0.34, WHITE).box(0, 1.5, 0, 0.34, 0.12, 2, WHITE),
  termo: k => k.cone(0, 0.8, 0, 0.5, 1.2, '#ffd60a', { glow: true }).cone(-0.55, 0.6, 0, 0.32, 0.8, '#ff9f1c', { glow: true })
    .cone(0.55, 0.6, 0, 0.32, 0.8, '#ff9f1c', { glow: true }),
  magne: k => [-1, 1].forEach(side => k.box(side * 0.6, 0.7, 0, 0.36, 0.7, 0.36, '#f8fafc').box(side * 0.6, 1.35, 0, 0.38, 0.3, 0.38, INK)),
  aton: k => k.ring(0, 0, 0, 1.45, WHITE, { turn: [1.2, 0.5, 0] }).ring(0, 0, 0, 1.45, WHITE, { turn: [1.2, -0.5, 0] }),
  kinetrix: k => k.box(0.12, 1.25, 0, 0.36, 0.85, 0.3, '#ffd60a', { turn: [0, 0, -0.5], glow: true })
    .box(-0.12, 0.8, 0, 0.36, 0.85, 0.3, '#ffd60a', { turn: [0, 0, -0.5], glow: true }),
  h2nova: k => k.ball(-0.45, 1.2, 0, 0.36, WHITE).ball(0.5, 1.35, 0, 0.28, WHITE).ball(0.05, 1.8, 0, 0.2, WHITE),
  quantum: k => [-1, 1].forEach(side => k.ring(side * 0.45, 1.4, 0, 0.42, '#e9d5ff', { glow: true })),
  gaia: k => k.cylinder(0, 0.9, 0, 0.09, 0.6, '#15803d').ball(-0.38, 1.6, 0, [0.42, 0.2, 0.26], '#16a34a', { turn: [0, 0, -0.4] })
    .ball(0.38, 1.6, 0, [0.42, 0.2, 0.26], '#22c55e', { turn: [0, 0, 0.4] })
};

export function drawSpark(k: BrickKit, { id, hex }: Pick<PortalWorld, 'id' | 'hex'>): void {
  k.ball(0, 0, 0, 1, hex, { glow: true });
  for (const side of [-1, 1]) {
    k.ball(side * 0.36, 0.14, 0.88, [0.17, 0.25, 0.12], INK).ball(side * 0.36 + 0.06, 0.23, 0.98, 0.07, WHITE, { glow: true });
  }
  for (let i = -3; i <= 3; i++) k.ball(Math.sin(i * 0.3) * 0.3, -0.08 - Math.cos(i * 0.3) * 0.22, 0.95, 0.05, INK);
  HATS[id]?.(k, hex);
}
