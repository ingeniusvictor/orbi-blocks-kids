/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vocabulario para escribir figuras con las piezas de la bandeja. Cada llamada es una pieza real,
 * en casillas enteras: `x` hacia la derecha, `y` hacia el frente y `z` hacia arriba.
 */

import { BlockInstance } from '../../types';

/** Nombres cortos de las piezas que usan las figuras. El primer número es el largo sobre `x`. */
const PIECES = {
  c1: 'block_1x1', c2: 'block_1x2', c3: 'block_1x3', c4: 'block_base_1x4', c6: 'orbi_block_1x6',
  s2: 'block_2x2', s3: 'orbi_block_2x3', s4: 'orbi_block_2x4', column: 'block_alto_1x1',
  half4: 'core-half-1x4', cap: 'core-half-2x2',
  r1: 'soft-rounded-1x1', r2: 'soft-rounded-1x2', r3: 'soft-rounded-1x3', r4: 'soft-rounded-1x4',
  rs2: 'soft-rounded-2x2', rs3: 'soft-rounded-2x3', rs4: 'soft-rounded-2x4',
  ramp: 'orbi_rampa_2x2', ramp1: 'block_inclinado_1x2', curve: 'orbi_techo_curvo_2x2', curve1: 'orbi_media_curva_1x2',
  arch2: 'block_arco_2x1', arch4: 'orbi_arco_largo_4x1',
  door: 'HABITAT-01', window: 'HABITAT-02', gate: 'orbi_marco_puerta_2x3', fence: 'orbi_valla_1x3',
  trunk: 'NATURE-01', leaves: 'orbi_copa_arbol', eyes: 'CREATURE-01',
  chassis4: 'motion-01-chassis-2x4', chassis6: 'motion-02-chassis-2x6', wagon: 'motion-12-open-wagon-2x4',
  nose: 'motion-04-front-curved-2x2', boiler: 'motion-05-boiler-curved-2x2', cab: 'motion-06-train-cab-2x2',
  roof: 'motion-07-rounded-roof-2x2', chimney: 'motion-08-chimney-1x1', dome: 'motion-09-steam-dome-1x1',
  dumper: 'MECH-03', turntable: 'MECH-02', blades: 'MECH-05',
  cockpit: 'avi-01-small-plane-cockpit', heliCockpit: 'avi-09-heli-cockpit', hull4: 'avi-03-fuselage-long', hull2: 'avi-02-fuselage-short',
  wing: 'avi-04-wing-straight', tail: 'avi-06-vertical-tail', propeller: 'avi-07-propeller-front', gear: 'avi-08-landing-gear'
} as const;

export type PieceName = keyof typeof PIECES;

export type Turn = 0 | 90 | 180 | 270;

export type Energy = 'foton' | 'hydro' | 'aero' | 'termo' | 'magne' | 'aton' | 'kinetrix' | 'h2nova' | 'quantum' | 'gaia';

export type Piece = Omit<BlockInstance, 'instanceId'>;

export function piece(name: PieceName, x: number, y: number, z: number, colorId: Energy, rotation: Turn = 0, extra?: Partial<Piece>): Piece {
  return { blockDefinitionId: PIECES[name], x, y, z, rotation, colorId, ...extra };
}

const BRICKS: [number, PieceName][] = [[6, 'c6'], [4, 'c4'], [3, 'c3'], [2, 'c2'], [1, 'c1']];

/** Hilera de ladrillos de un piso, con los bloques más largos que quepan. `first` corta el primero para trabar las juntas. */
export function row(axis: 'x' | 'y', x: number, y: number, z: number, length: number, colorId: Energy, first?: number): Piece[] {
  const bricks: Piece[] = [];
  for (let at = 0; at < length;) {
    const limit = at === 0 && first ? Math.min(first, length) : length - at;
    const [size, name] = BRICKS.find(([n]) => n <= limit)!;
    bricks.push(axis === 'x' ? piece(name, x + at, y, z, colorId) : piece(name, x, y + at, z, colorId, 90));
    at += size;
  }
  return bricks;
}

/** Repite algo piso a piso o lado a lado. */
export const repeat = (times: number, build: (i: number) => Piece | Piece[]): Piece[] =>
  Array.from({ length: times }, (_, i) => build(i)).flat();
