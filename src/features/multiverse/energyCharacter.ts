/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ENERGY, el protagonista dorado de ORBI. Va por partes para que pueda caminar.
 */

import { BrickKit } from './brickKit';

const GOLD = '#ffc21a';
const LIGHT = '#ffe04a';
const STEEL = '#cbd5e1';

export function drawEnergyBody(k: BrickKit): void {
  k.ball(0, 0, 0, 1.7, '#f4f7fb')
    .ball(0, 0.1, 0.97, [1.29, 1.29, 0.78], '#10131f')
    .ring(0, 0.1, 1.2, 1.17, GOLD);
  for (const side of [-1, 1]) {
    k.ball(side * 0.42, 0.28, 1.66, [0.19, 0.29, 0.14], LIGHT, { glow: true })
      .ball(side * 1.6, 0.1, 0, 0.42, STEEL);
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.24;
    k.ball(Math.sin(a) * 0.34, 0.02 - Math.cos(a) * 0.34, 1.73, 0.055, LIGHT, { glow: true });
  }
  // Núcleo de energía a la espalda: se ve al caminar
  const back = { turn: [Math.PI / 2, 0, 0] as [number, number, number] };
  k.cylinder(0, -0.15, -1.55, 0.95, 0.5, GOLD, back).cylinder(0, -0.2, -1.72, 0.68, 0.4, '#10131f', back)
    .ball(0, 0, -1.9, [0.42, 0.42, 0.16], LIGHT, { glow: true });
  k.cylinder(0, 1.55, 0, 0.45, 0.4, GOLD).cylinder(0, 1.9, 0, 0.13, 0.55, STEEL).ball(0, 2.65, 0, 0.36, LIGHT, { glow: true });
}

export function drawEnergyHand(k: BrickKit, side: number): void {
  k.ball(side * 1.95, -0.35, 0.25, 0.5, GOLD);
}

export function drawEnergyFoot(k: BrickKit, side: number): void {
  k.box(side * 0.65, -2.15, 0.25, 0.95, 0.6, 1.15, GOLD);
}

export function drawEnergy(k: BrickKit): void {
  drawEnergyBody(k);
  for (const side of [-1, 1]) {
    drawEnergyHand(k, side);
    drawEnergyFoot(k, side);
  }
}
