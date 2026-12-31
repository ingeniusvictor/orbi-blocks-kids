/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Muebles y una casa ya amueblada, hechos con las mismas piezas de la bandeja. Todos caben bajo un
 * techo normal, que empieza en el tercer piso. El frente mira hacia `y`.
 */

import { Energy, piece as p, Piece, repeat, row } from './brickwork';
import { moveTo, quarterTurn } from './groupPlacement';

export const bed = (blanket: Energy = 'hydro'): Piece[] => [
  p('s4', 0, 0, 0, 'termo'), p('c2', 0, 0, 1, 'termo', 90), p('r2', 0, 0, 2, 'termo', 90),
  p('r2', 1, 0, 1, 'gaia', 90), p('rs2', 2, 0, 1, blanket)
];

export const table = (): Piece[] => [
  p('c2', 0, 0, 0, 'termo', 90), p('c2', 3, 0, 0, 'termo', 90), p('s4', 0, 0, 1, 'gaia'),
  // Fruta
  p('r1', 1, 0, 2, 'kinetrix'), p('r1', 2, 1, 2, 'aton'),
  // Pisos para sentarse
  p('r1', 1, 2, 0, 'foton'), p('r1', 2, 2, 0, 'foton')
];

export const sofa = (): Piece[] => [
  p('s4', 0, 0, 0, 'magne'), p('r4', 0, 0, 1, 'magne'), p('r1', 0, 1, 1, 'quantum'), p('r1', 3, 1, 1, 'quantum')
];

/** Refrigerador, hornillas y lavaplatos. */
export const kitchen = (): Piece[] => [
  p('column', 0, 0, 0, 'aero'), p('r1', 0, 0, 2, 'aero'),
  p('c3', 1, 0, 0, 'gaia'), p('dome', 1, 0, 1, 'kinetrix'), p('dome', 2, 0, 1, 'kinetrix'), p('chimney', 3, 0, 1, 'hydro')
];

export const television = (): Piece[] => [
  p('c4', 0, 0, 0, 'termo'), p('c1', 0, 0, 1, 'quantum'), p('window', 1, 0, 1, 'foton'), p('c1', 3, 0, 1, 'quantum')
];

export const bookcase = (): Piece[] => [
  p('c3', 0, 0, 0, 'termo'), p('c1', 0, 0, 1, 'kinetrix'), p('c1', 1, 0, 1, 'foton'), p('c1', 2, 0, 1, 'hydro'), p('c3', 0, 0, 2, 'termo')
];

export const bathtub = (): Piece[] => [
  p('r4', 0, 0, 0, 'gaia'), p('r4', 0, 2, 0, 'gaia'), p('c1', 0, 1, 0, 'gaia'), p('c1', 3, 1, 0, 'gaia'), p('c2', 1, 1, 0, 'aero'),
  p('dome', 1, 1, 1, 'gaia'), p('dome', 2, 1, 1, 'aero'), p('chimney', 0, 1, 1, 'foton')
];

export const deskLamp = (): Piece[] => [p('column', 0, 0, 0, 'quantum'), p('dome', 0, 0, 2, 'foton')];

const at = (pieces: Piece[], x: number, y: number): Piece[] => moveTo(pieces, { x, y, z: 0 });

/** Casa de 12x8 con dormitorio, comedor, cocina y un sillón. */
export const furnishedHouse = (): Piece[] => [
  // Muros
  ...row('x', 0, 0, 0, 12, 'h2nova'), ...row('x', 0, 7, 0, 5, 'h2nova'), ...row('x', 7, 7, 0, 5, 'h2nova'),
  ...row('y', 0, 1, 0, 6, 'h2nova'), ...row('y', 11, 1, 0, 6, 'h2nova'),
  p('door', 5, 7, 0, 'foton'),
  ...[0, 7].flatMap(y => [0, 3, 4, 7, 8, 11].map(x => p('column', x, y, 1, 'h2nova'))),
  ...[1, 9].flatMap(x => [p('window', x, 0, 1, 'gaia'), p('window', x, 7, 1, 'gaia')]), p('window', 5, 0, 1, 'gaia'),
  ...[0, 11].flatMap(x => [
    p('column', x, 1, 1, 'h2nova'), p('window', x, 2, 1, 'gaia', 90), p('window', x, 4, 1, 'gaia', 90), p('column', x, 6, 1, 'h2nova')
  ]),
  // Techo
  ...repeat(6, i => [p('s4', i * 2, 0, 3, 'quantum', 90), p('s4', i * 2, 4, 3, 'quantum', 90)]),
  ...repeat(6, i => [p('ramp', i * 2, 6, 4, 'quantum', 90), p('ramp', i * 2, 0, 4, 'quantum', 270), p('rs4', i * 2, 2, 4, 'quantum', 90)]),
  p('chimney', 9, 3, 5, 'kinetrix'),
  // Adentro
  ...at(bed(), 1, 1), ...at(deskLamp(), 5, 1), ...at(kitchen(), 7, 1), ...at(table(), 7, 3), ...at(quarterTurn(quarterTurn(sofa())), 1, 5)
];
