/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La caída corta de una pieza recién puesta. Solo mueve su dibujo: los datos de la creación
 * ya están en su sitio desde el primer instante, y al terminar el dibujo queda exacto.
 */

import * as THREE from 'three';

/** Qué piezas acaban de ponerse. Cada objeto nuevo es un aterrizaje nuevo. */
export interface Landing {
  ids: string[];
  /** Con «reducir movimiento» la pieza aparece en su sitio y solo se oye. */
  still: boolean;
}

export const DROP_HEIGHT = 0.6;
export const FALL_TIME = 0.08;
export const SETTLE_TIME = 0.2;
const SQUASH = 0.09;
/** Construir el dibujo puede retrasar un fotograma: la caída no se salta por eso. */
const MAX_FRAME_TIME = 0.04;
/** Un conjunto se arma piso por piso, pero nunca hace esperar más que esto. */
const LEVEL_GAP = 0.09;
const MAX_WAIT = 0.4;

/** Altura extra y aplastamiento en el segundo `t` desde que la pieza empieza a caer. */
export function getSnapPose(t: number): { lift: number; squash: number } {
  if (t < FALL_TIME) return { lift: DROP_HEIGHT * (1 - (Math.max(0, t) / FALL_TIME) ** 2), squash: 0 };
  const settled = Math.min(1, (t - FALL_TIME) / SETTLE_TIME);
  return { lift: 0, squash: settled === 1 ? 0 : SQUASH * Math.sin(settled * Math.PI * 2) * (1 - settled) };
}

/** Segundos que espera cada pieza de un conjunto, según su piso. */
export function getLevelDelays(heights: number[]): number[] {
  const levels = [...new Set(heights)].sort((a, b) => a - b);
  const gap = Math.min(LEVEL_GAP, MAX_WAIT / Math.max(1, levels.length - 1));
  return heights.map(height => levels.indexOf(height) * gap);
}

interface Fall { delay: number; elapsed: number; onLand?: () => void }

export class SnapMotion {
  private falls = new Map<string, Fall>();

  /** Los dibujos pueden rehacerse durante la caída (al seleccionar): se buscan en cada fotograma. */
  constructor(private readonly getPiece: (id: string) => THREE.Object3D | undefined) {}

  start(id: string, delay = 0, onLand?: () => void): void {
    this.falls.set(id, { delay, elapsed: 0, onLand });
    this.pose(id, 0);
  }

  /** Devuelve si algo se movió en este fotograma. */
  update(elapsed: number): boolean {
    const moving = this.falls.size > 0;
    this.falls.forEach((fall, id) => {
      fall.elapsed += Math.min(elapsed, MAX_FRAME_TIME);
      const t = fall.elapsed - fall.delay;
      if (t >= FALL_TIME && fall.onLand) {
        const land = fall.onLand;
        fall.onLand = undefined;
        land();
      }
      this.pose(id, t);
      if (t >= FALL_TIME + SETTLE_TIME) this.falls.delete(id);
    });
    return moving;
  }

  /** Deja todo en su sitio exacto de inmediato. */
  finish(): void {
    this.falls.forEach((_, id) => this.pose(id, Infinity));
    this.falls.clear();
  }

  private pose(id: string, t: number): void {
    const piece = this.getPiece(id);
    const body = piece?.children[0];
    if (!piece || !body) return;
    const { lift, squash } = getSnapPose(t);
    body.position.y = piece.userData.bodyHeight + lift;
    piece.scale.set(1 + squash * 0.4, 1 - squash, 1 + squash * 0.4);
  }
}
