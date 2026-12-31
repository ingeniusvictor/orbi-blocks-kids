/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Matemática con bloques: contar, comparar, juntar, seguir un orden y reconocer formas. Una parte
 * se hace en la mesa, con las piezas de verdad, y otra se responde tocando un dibujo. Las cantidades
 * crecen de a poco, a medida que el niño acierta.
 */

import { ENERGY_COLORS } from '../../data/energyColorCatalog';
import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { Line } from '../heroTalk/lessons';
import { getConnectedGroups } from '../livingBuilds/vehicleAssembly';

const SQUARE = 'block_2x2';
const LONG = 'orbi_block_2x4';
const COLUMN = 'block_alto_1x1';

const put = (blockDefinitionId: string, colorId: string, x: number, y: number, z = 0): BlockInstance => ({
  instanceId: `sum-${x}-${y}-${z}`, blockDefinitionId, colorId, x, y, z, rotation: 0
} as BlockInstance);

/* ——— En la mesa ——— */

export interface TableGame {
  id: string;
  text: string;
  end: string;
  goal: number;
  /** Cuánto lleva con lo que puso desde que empezó. */
  count: (fresh: BlockInstance[]) => number;
  picture: BlockInstance[];
  /** Hay que descubrirlo: el dibujo y la mano ayudan solo si pasa un rato. */
  isSearch?: boolean;
  /** Lo que señala la mano: una pieza de la bandeja o un color. */
  piece?: string;
  color?: string;
}

const getTop = (group: BlockInstance[]) => Math.max(0, ...group.map(block =>
  (block.z || 0) + getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions.h));
/** Pisos de la torre más alta: cuántas piezas hay una sobre otra. */
const countFloors = (blocks: BlockInstance[]) => Math.max(0, ...getConnectedGroups(blocks).map(group => new Set(group.map(block => block.z || 0)).size));
const countKind = (id: string) => (fresh: BlockInstance[]) => fresh.filter(block => block.blockDefinitionId === id).length;
const countColor = (id: string) => (fresh: BlockInstance[]) => fresh.filter(block => block.colorId === id).length;

export const TABLE_GAMES: readonly TableGame[] = [
  {
    id: 'three', text: 'Pon tres bloques cuadrados. ¡Yo cuento contigo!', end: '¡Uno, dos, tres! Pusiste tres bloques.', goal: 3,
    count: countKind(SQUARE), piece: SQUARE, picture: [put(SQUARE, 'foton', 0, 0), put(SQUARE, 'hydro', 3, 0), put(SQUARE, 'kinetrix', 6, 0)]
  },
  {
    id: 'two-red', text: 'Busca el color rojo y pon dos piezas rojas.', end: '¡Dos rojas! Una y una son dos.', goal: 2,
    count: countColor('kinetrix'), isSearch: true, color: 'kinetrix', picture: [put(SQUARE, 'kinetrix', 0, 0), put(LONG, 'kinetrix', 3, 0)]
  },
  {
    id: 'triangle', text: '¿Qué pieza parece un tobogán? ¡Búscala y ponla!', end: '¡La rampa! Si la miras de lado, es un triángulo.', goal: 1,
    count: countKind('orbi_rampa_2x2'), isSearch: true, piece: 'orbi_rampa_2x2', picture: [put('orbi_rampa_2x2', 'magne', 0, 0)]
  },
  {
    id: 'tower-four', text: 'Haz una torre de cuatro pisos, uno sobre otro.', end: '¡Cuatro pisos! Uno, dos, tres y cuatro.', goal: 4,
    count: countFloors, piece: SQUARE, picture: [0, 1, 2, 3].map(z => put(SQUARE, ['hydro', 'aero', 'foton', 'termo'][z], 0, 0, z))
  },
  {
    id: 'circle', text: '¿Qué pieza tiene círculos que giran? ¡Ponla en la mesa!', end: '¡Las ruedas! Son círculos. Cuéntalas: son cuatro.', goal: 1,
    count: countKind('motion-01-chassis-2x4'), isSearch: true, piece: 'motion-01-chassis-2x4', picture: [put('motion-01-chassis-2x4', 'kinetrix', 0, 0)]
  },
  {
    id: 'three-colors', text: 'Pon tres piezas de tres colores distintos.', end: '¡Tres colores! Ninguno se repite.', goal: 3,
    count: fresh => new Set(fresh.map(block => block.colorId)).size, color: 'aton', picture: [put(SQUARE, 'aton', 0, 0), put(SQUARE, 'magne', 3, 0), put(SQUARE, 'aero', 6, 0)]
  },
  {
    id: 'road', text: 'Haz un camino largo con tres bloques largos.', end: '¡Qué camino! Tres largos juntos son seis cuadrados.', goal: 3,
    count: countKind(LONG), piece: LONG, picture: [0, 4, 8].map(x => put(LONG, 'aton', x, 0))
  },
  {
    id: 'thin', text: 'Busca la pieza más alta y flaquita. ¡Pon dos!', end: '¡Dos columnas! Cada una mide lo mismo que dos cuadrados, uno sobre otro.', goal: 2,
    count: countKind(COLUMN), isSearch: true, piece: COLUMN, picture: [put(COLUMN, 'quantum', 0, 0), put(COLUMN, 'quantum', 3, 0)]
  },
  {
    id: 'tall-short', text: 'Haz dos torres: una alta y una baja.', end: '¡Una alta y una baja! La alta tiene más pisos.', goal: 2, piece: SQUARE,
    count: fresh => {
      const tops = [...new Set(getConnectedGroups(fresh).map(getTop))];
      return tops.length === 0 ? 0 : tops.length > 1 ? 2 : 1;
    },
    picture: [...[0, 1, 2].map(z => put(SQUARE, 'hydro', 0, 0, z)), put(SQUARE, 'foton', 4, 0)]
  },
  {
    id: 'five', text: 'Ahora cinco piezas, las que tú quieras. ¡Contemos!', end: '¡Cinco! Como los dedos de tu mano.', goal: 5,
    count: fresh => fresh.length, piece: SQUARE, picture: [put(SQUARE, 'foton', 0, 0), put(LONG, 'hydro', 3, 0), put(COLUMN, 'aton', 8, 0), put(SQUARE, 'kinetrix', 0, 3), put('orbi_rampa_2x2', 'magne', 3, 3)]
  }
];

export const getTableLines = ({ id, text, end }: TableGame): { ask: Line; end: Line } => ({ ask: { key: id, text }, end: { key: `${id}-end`, text: end } });

/* ——— Con dibujos ——— */

export type Shape = 'círculo' | 'triángulo' | 'cuadrado' | 'rectángulo';

export type Card =
  | { kind: 'number'; n: number }
  | { kind: 'tower'; floors: number; colorId: string }
  | { kind: 'group'; n: number; colorId: string }
  | { kind: 'color'; colorId: string }
  | { kind: 'shape'; shape: Shape };

export interface NumberQuestion {
  ask: Line;
  /** Lo que hay que mirar para responder. */
  picture?: BlockInstance[];
  cards: Card[];
  /** Posición de la respuesta. */
  right: number;
  answer: Line;
}

const NAMES = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

/** Al poner cada pieza. */
export const getCountLine = (n: number): Line => ({ key: `n${n}`, text: `¡Llevamos ${NAMES[n]}!` });
export const MOST_COUNTED = 10;
const getTotalLine = (n: number): Line => ({ key: `son${n}`, text: n === 1 ? '¡Muy bien! Hay solo uno.' : `¡Muy bien! En total, ${NAMES[n]}.` });

const LINES = {
  count: { key: 'count', text: '¿Cuántos bloques hay? Cuéntalos con el dedo.' },
  sum: { key: 'sum', text: 'Juntamos los amarillos con los azules. ¿Cuántos hay en total?' },
  taller: { key: 'taller', text: '¿Cuál torre es la más alta?' },
  shorter: { key: 'shorter', text: '¿Cuál torre es la más baja?' },
  more: { key: 'more', text: '¿Dónde hay más bloques?' },
  next: { key: 'next', text: 'Mira los colores en orden. ¿Cuál viene ahora?' },
  tallerYes: { key: 'taller-yes', text: '¡Sí! Esa es la más alta: tiene más pisos.' },
  shorterYes: { key: 'shorter-yes', text: '¡Sí! Esa es la más bajita.' },
  moreYes: { key: 'more-yes', text: '¡Sí! Ahí hay más bloques.' },
  nextYes: { key: 'next-yes', text: '¡Sí! Los colores se repiten en orden.' }
} satisfies Record<string, Line>;

const SHAPES: Record<Shape, { ask: Line; answer: Line }> = {
  círculo: { ask: { key: 'circle-ask', text: '¿Cuál es el círculo?' }, answer: { key: 'circle-yes', text: '¡El círculo! Es redondo, como una rueda.' } },
  triángulo: { ask: { key: 'triangle-ask', text: '¿Cuál es el triángulo?' }, answer: { key: 'triangle-yes', text: '¡El triángulo! Tiene tres puntas, como un techo.' } },
  cuadrado: { ask: { key: 'square-ask', text: '¿Cuál es el cuadrado?' }, answer: { key: 'square-yes', text: '¡El cuadrado! Sus cuatro lados son iguales.' } },
  rectángulo: { ask: { key: 'rectangle-ask', text: '¿Cuál es el rectángulo?' }, answer: { key: 'rectangle-yes', text: '¡El rectángulo! Es largo, como una puerta.' } }
};

export const getNumberLines = (): Line[] => [
  ...Array.from({ length: MOST_COUNTED }, (_, i) => getCountLine(i + 1)),
  ...Array.from({ length: MOST_COUNTED }, (_, i) => getTotalLine(i + 1)),
  ...Object.values(LINES),
  ...Object.values(SHAPES).flatMap(({ ask, answer }) => [ask, answer]),
  ...TABLE_GAMES.flatMap(game => Object.values(getTableLines(game)))
];

/** Hasta cuánto se cuenta, según cuántas ha acertado. */
export const getReach = (solved: number): number => (solved < 4 ? 3 : solved < 10 ? 5 : MOST_COUNTED);

const PLAIN = ENERGY_COLORS.filter(color => !color.isGaia).map(color => color.id);
/** Colores que no se confunden entre sí. */
const CLEAR = ['foton', 'hydro', 'kinetrix', 'aton', 'quantum'];
const TURNS = ['count', 'taller', 'shape', 'sum', 'next', 'more', 'count', 'shorter', 'shape', 'sum'] as const;

/** Una pregunta nueva cada vez. `turn` va cambiando de tema y `chance` da un número de 0 a 1. */
export function makeNumberQuestion(turn: number, solved: number, chance: () => number = Math.random): NumberQuestion {
  const reach = getReach(solved);
  const between = (from: number, to: number) => from + Math.floor(chance() * (to - from + 1));
  const mix = <T,>(list: readonly T[]): T[] => {
    const left = [...list];
    return list.map(() => left.splice(Math.floor(chance() * left.length), 1)[0]);
  };
  const inRows = (n: number, color: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => put(SQUARE, color(i), (i % 5) * 3, Math.floor(i / 5) * 3));
  const numbers = (n: number): { cards: Card[]; right: number } => {
    const others = mix(Array.from({ length: reach + 1 }, (_, i) => i + 1).filter(each => each !== n)).slice(0, 2);
    const shown = [n, ...others].sort((a, b) => a - b);
    return { cards: shown.map(each => ({ kind: 'number', n: each })), right: shown.indexOf(n) };
  };
  const choose = (cards: { card: Card; right?: boolean }[]): { cards: Card[]; right: number } => {
    const mixed = mix(cards);
    return { cards: mixed.map(({ card }) => card), right: mixed.findIndex(({ right }) => right) };
  };

  switch (TURNS[turn % TURNS.length]) {
    case 'count': {
      const n = between(reach > 5 ? 4 : 1, reach);
      const color = PLAIN[between(0, PLAIN.length - 1)];
      return { ask: LINES.count, picture: inRows(n, () => color), ...numbers(n), answer: getTotalLine(n) };
    }
    case 'sum': {
      const a = between(1, Math.max(1, reach - 2));
      const b = between(1, reach - a);
      return { ask: LINES.sum, picture: [...inRows(a, () => 'foton'), ...inRows(b, () => 'hydro').map(block => ({ ...block, instanceId: `${block.instanceId}-b`, y: block.y + 5 }))], ...numbers(a + b), answer: getTotalLine(a + b) };
    }
    case 'taller':
    case 'shorter': {
      const tallest = TURNS[turn % TURNS.length] === 'taller';
      const heights = mix([1, 2, 3, 4, 5]).slice(0, 3);
      const wanted = tallest ? Math.max(...heights) : Math.min(...heights);
      const colors = mix(PLAIN);
      return {
        ask: tallest ? LINES.taller : LINES.shorter,
        ...choose(heights.map((floors, i) => ({ card: { kind: 'tower', floors, colorId: colors[i] }, right: floors === wanted }))),
        answer: tallest ? LINES.tallerYes : LINES.shorterYes
      };
    }
    case 'more': {
      const [few, many] = [between(1, Math.max(1, reach - 2)), reach];
      const color = PLAIN[between(0, PLAIN.length - 1)];
      return {
        ask: LINES.more,
        ...choose([many, few].map((n, i) => ({ card: { kind: 'group', n, colorId: color }, right: i === 0 }))),
        answer: LINES.moreYes
      };
    }
    case 'next': {
      const [a, b, c] = mix(CLEAR);
      const row = [a, b, a, b];
      return {
        ask: LINES.next, picture: row.map((color, i) => put(SQUARE, color, i * 2, 0)),
        ...choose([{ card: { kind: 'color', colorId: a }, right: true }, { card: { kind: 'color', colorId: b } }, { card: { kind: 'color', colorId: c } }]),
        answer: LINES.nextYes
      };
    }
    case 'shape': {
      const [wanted, ...others] = mix(Object.keys(SHAPES) as Shape[]);
      return { ...SHAPES[wanted], ...choose([wanted, ...others.slice(0, 2)].map((shape, i) => ({ card: { kind: 'shape', shape }, right: i === 0 }))) };
    }
  }
}
