/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Figuras listas para poner en el mundo. Están hechas solo con piezas de la bandeja y todas se
 * pueden volver a armar a mano: `figures.test.ts` las construye pieza por pieza para comprobarlo.
 */

import { piece, Piece, repeat, row } from './brickwork';
import { bathtub, bed, bookcase, deskLamp, furnishedHouse, kitchen, sofa, table, television } from './furniture';
import { quarterTurn } from './groupPlacement';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../builder/data/aviationCatalog';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../builder/data/motionStarterKit';

export type FigureTheme = 'city' | 'home' | 'wheels' | 'sky' | 'nature' | 'play' | 'friends';

export interface Figure {
  id: string;
  name: string;
  emoji: string;
  theme: FigureTheme;
  pieces: Piece[];
  /** Tiene lo mejor adentro: su foto se saca sin el techo. */
  openPhoto?: boolean;
}

export const FIGURE_THEMES: { id: FigureTheme; name: string; emoji: string }[] = [
  { id: 'city', name: 'Ciudad', emoji: '🏙️' },
  { id: 'home', name: 'Para la casa', emoji: '🛋️' },
  { id: 'wheels', name: 'Ruedas', emoji: '🚗' },
  { id: 'sky', name: 'Cielo y mar', emoji: '✈️' },
  { id: 'nature', name: 'Naturaleza', emoji: '🌳' },
  { id: 'play', name: 'Jugar', emoji: '🏰' },
  { id: 'friends', name: 'Amigos', emoji: '🦕' }
];

const p = piece;

/** Casa de 8x6 con puerta que se cruza caminando. */
const house = (): Piece[] => [
  // Muros
  ...row('x', 0, 0, 0, 8, 'gaia'), ...row('x', 0, 5, 0, 3, 'gaia'), ...row('x', 5, 5, 0, 3, 'gaia'),
  ...row('y', 0, 1, 0, 4, 'gaia'), ...row('y', 7, 1, 0, 4, 'gaia'),
  p('door', 3, 5, 0, 'kinetrix'),
  ...[0, 7].flatMap(x => [
    p('column', x, 5, 1, 'gaia'), p('column', x, 0, 1, 'gaia'),
    p('column', x, 1, 1, 'gaia'), p('window', x, 2, 1, 'aero', 90), p('column', x, 4, 1, 'gaia')
  ]),
  p('window', 1, 5, 1, 'aero'), p('window', 5, 5, 1, 'aero'),
  p('window', 1, 0, 1, 'aero'), p('window', 5, 0, 1, 'aero'), p('column', 3, 0, 1, 'gaia'), p('column', 4, 0, 1, 'gaia'),
  // Techo a dos aguas
  ...repeat(4, i => [p('ramp', i * 2, 4, 3, 'termo', 90), p('ramp', i * 2, 0, 3, 'termo', 270)]),
  p('s4', 0, 2, 3, 'termo'), p('s4', 4, 2, 3, 'termo'),
  p('rs4', 0, 2, 4, 'termo'), p('rs4', 4, 2, 4, 'termo'),
  p('chimney', 6, 2, 5, 'kinetrix')
];

const apartments = (): Piece[] => {
  const floors: ('hydro' | 'magne' | 'foton')[] = ['hydro', 'magne', 'foton'];
  return [
    // Entrada
    p('door', 1, 3, 0, 'gaia'),
    ...repeat(3, z => [
      ...row('x', 0, 0, z, 4, 'termo'), ...row('y', 0, 1, z, 3, 'termo', z % 2 ? 1 : 2), ...row('y', 3, 1, z, 3, 'termo', z % 2 ? 1 : 2)
    ]),
    // Tres pisos iguales, cada uno de su color
    ...floors.flatMap((color, i) => {
      const z = 3 + i * 3;
      return [
        p('s4', 0, 0, z, color), p('s4', 0, 2, z, color),
        p('window', 0, 3, z + 1, color), p('window', 2, 3, z + 1, color),
        p('window', 0, 0, z + 1, color), p('window', 2, 0, z + 1, color),
        p('window', 0, 1, z + 1, color, 90), p('window', 3, 1, z + 1, color, 90)
      ];
    }),
    p('s4', 0, 0, 12, 'gaia'), p('s4', 0, 2, 12, 'gaia'),
    p('chimney', 0, 0, 13, 'kinetrix'), p('fence', 1, 3, 13, 'gaia'), p('c1', 3, 0, 13, 'aton')
  ];
};

const shop = (): Piece[] => [
  ...repeat(4, z => row('x', 0, 0, z, 6, 'h2nova', z % 2 ? 2 : 4)),
  ...[0, 5].flatMap(x => [
    ...repeat(3, z => p('c2', x, 1, z, 'h2nova', 90)),
    p('column', x, 3, 1, 'gaia')
  ]),
  p('c6', 0, 3, 0, 'foton'),
  p('c6', 0, 3, 3, 'gaia'), p('s3', 0, 1, 3, 'gaia'), p('s3', 3, 1, 3, 'gaia'),
  // Fruta en el mostrador
  p('r1', 1, 3, 1, 'kinetrix'), p('r1', 2, 3, 1, 'aton'), p('r1', 3, 3, 1, 'termo'), p('r1', 4, 3, 1, 'magne'),
  // Toldo a rayas
  p('ramp', 0, 3, 4, 'kinetrix', 90), p('ramp', 2, 3, 4, 'gaia', 90), p('ramp', 4, 3, 4, 'kinetrix', 90),
  p('rs4', 1, 1, 4, 'foton')
];

const lighthouse = (): Piece[] => [
  p('s4', 0, 0, 0, 'hydro'), p('s4', 0, 2, 0, 'hydro'),
  ...repeat(6, z => p('rs2', 1, 1, z + 1, z % 2 ? 'gaia' : 'kinetrix')),
  p('s4', 0, 1, 7, 'gaia'),
  p('window', 1, 1, 8, 'foton'), p('window', 1, 2, 8, 'foton'),
  p('roof', 1, 1, 10, 'kinetrix'), p('dome', 1, 1, 11, 'foton'), p('dome', 2, 1, 11, 'foton'), p('dome', 1, 2, 11, 'foton'), p('dome', 2, 2, 11, 'foton')
];

/** Puente que se cruza a pie o en auto. */
const bridge = (): Piece[] => [
  p('ramp', 0, 0, 0, 'aton', 180), p('ramp', 0, 2, 0, 'aton', 180),
  p('s4', 2, 0, 0, 'termo', 90),
  ...repeat(4, y => p('arch4', 4, y, 0, 'termo')),
  p('s4', 8, 0, 0, 'termo', 90),
  p('ramp', 10, 0, 0, 'aton'), p('ramp', 10, 2, 0, 'aton'),
  ...[0, 3].flatMap(y => [p('fence', 2, y, 1, 'gaia'), p('c2', 5, y, 1, 'foton'), p('fence', 7, y, 1, 'gaia')])
];

const fountain = (): Piece[] => [
  p('r3', 0, 0, 0, 'gaia'), p('r3', 3, 0, 0, 'gaia', 90), p('r3', 1, 3, 0, 'gaia'), p('r3', 0, 1, 0, 'gaia', 90),
  p('s2', 1, 1, 0, 'aero'), p('rs2', 1, 1, 1, 'aero'), p('leaves', 1, 1, 2, 'aero')
];

const trafficLight = (): Piece[] => [
  p('column', 0, 0, 0, 'hydro'), p('column', 0, 0, 2, 'hydro'),
  p('r1', 0, 0, 4, 'aton'), p('r1', 0, 0, 5, 'foton'), p('r1', 0, 0, 6, 'kinetrix')
];

const lamp = (): Piece[] => [
  p('c1', 0, 0, 0, 'quantum'), p('column', 0, 0, 1, 'quantum'), p('column', 0, 0, 3, 'quantum'), p('r1', 0, 0, 5, 'foton'), p('dome', 0, 0, 6, 'quantum')
];

const car = (): Piece[] => [
  p('chassis4', 0, 0, 0, 'kinetrix'), p('cab', 0, 0, 1, 'kinetrix'), p('nose', 2, 0, 1, 'kinetrix'), p('cap', 0, 0, 3, 'gaia')
];

const bus = (): Piece[] => [
  p('chassis6', 0, 0, 0, 'foton'), p('s4', 0, 0, 1, 'foton'), p('s2', 4, 0, 1, 'foton'),
  ...repeat(3, i => [p('window', i * 2, 0, 2, 'gaia'), p('window', i * 2, 1, 2, 'gaia')]),
  p('s2', 0, 0, 4, 'foton'), p('s4', 2, 0, 4, 'foton')
];

const dumpTruck = (): Piece[] => [
  p('chassis6', 0, 0, 0, 'termo'), p('dumper', 0, 0, 1, 'foton'), p('c2', 3, 0, 1, 'termo', 90), p('cab', 4, 0, 1, 'termo')
];

const fireTruck = (): Piece[] => [
  p('chassis6', 0, 0, 0, 'kinetrix'), p('s4', 0, 0, 1, 'kinetrix'), p('cab', 4, 0, 1, 'kinetrix'), p('s4', 0, 0, 2, 'gaia'),
  // Escalera y luces de emergencia
  p('fence', 0, 0, 3, 'foton'), p('fence', 0, 1, 3, 'foton'),
  p('dome', 4, 0, 3, 'hydro'), p('dome', 4, 1, 3, 'hydro')
];

const helicopter = (): Piece[] => [
  p('gear', 0, 1, 0, 'gaia'), p('gear', 0, 4, 0, 'gaia'),
  p('heliCockpit', 0, 0, 1, 'aton'),
  p('hull4', 0, 3, 1, 'aton'), p('s2', 0, 3, 2, 'aton'),
  // Rotor en cruz, trabado sobre la plataforma que gira
  p('turntable', 0, 3, 3, 'foton'),
  p('half4', -3, 3, 3.5, 'quantum'), p('half4', 1, 4, 3.5, 'quantum'),
  p('half4', 1, 0, 3.5, 'quantum', 90), p('half4', 0, 4, 3.5, 'quantum', 90),
  // Cola
  p('hull4', 0, 5, 2, 'aton'), p('s4', -1, 8, 3, 'foton'), p('tail', -1, 8, 4, 'kinetrix'), p('tail', 2, 8, 4, 'kinetrix')
];

const boat = (): Piece[] => [
  p('s2', 0, 0, 0, 'kinetrix'), p('s4', 2, 0, 0, 'kinetrix'), p('s4', 6, 0, 0, 'kinetrix'), p('nose', 10, 0, 0, 'kinetrix'),
  p('s4', 0, 0, 1, 'gaia'), p('s4', 4, 0, 1, 'gaia'), p('s3', 8, 0, 1, 'gaia'),
  p('cab', 5, 0, 2, 'aero'), p('roof', 5, 0, 4, 'foton'),
  p('chimney', 3, 0, 2, 'termo'), p('chimney', 3, 1, 2, 'termo'),
  p('c2', 0, 0, 2, 'foton', 90), p('c2', 9, 0, 2, 'foton', 90)
];

const rocket = (): Piece[] => [
  p('s2', 2, 2, 0, 'termo'),
  p('ramp', 0, 2, 0, 'kinetrix', 180), p('ramp', 4, 2, 0, 'kinetrix'),
  p('ramp', 2, 0, 0, 'kinetrix', 270), p('ramp', 2, 4, 0, 'kinetrix', 90),
  p('rs2', 2, 2, 1, 'gaia'), p('rs2', 2, 2, 2, 'gaia'),
  p('window', 2, 2, 3, 'hydro'), p('window', 2, 3, 3, 'hydro'),
  p('rs2', 2, 2, 5, 'gaia'), p('rs2', 2, 2, 6, 'kinetrix'), p('leaves', 2, 2, 7, 'kinetrix')
];

const tree = (): Piece[] => [
  p('trunk', 0, 0, 0, 'termo'), p('trunk', 0, 0, 1, 'termo'), p('leaves', -0.5, -0.5, 2, 'aton')
];

const bigTree = (): Piece[] => [
  p('rs2', 1, 1, 0, 'termo'), p('rs2', 1, 1, 1, 'termo'), p('rs2', 1, 1, 2, 'termo'),
  p('leaves', 0, 0, 3, 'aton'), p('leaves', 2, 0, 3, 'aton'), p('leaves', 0, 2, 3, 'aton'), p('leaves', 2, 2, 3, 'aton'),
  p('leaves', 1, 1, 5, 'aton')
];

const flower = (x = 1, y = 1, color: 'magne' | 'quantum' | 'kinetrix' | 'termo' = 'magne'): Piece[] => [
  p('column', x, y, 0, 'aton'), p('r3', x - 1, y, 2, color), p('r3', x, y - 1, 3, color, 90), p('dome', x, y, 4, 'foton')
];

const garden = (): Piece[] => [
  p('fence', 0, 0, 0, 'gaia'), p('fence', 3, 0, 0, 'gaia'), p('fence', 6, 0, 0, 'gaia'),
  p('fence', 0, 1, 0, 'gaia', 90), p('fence', 0, 4, 0, 'gaia', 90), p('fence', 8, 1, 0, 'gaia', 90), p('fence', 8, 4, 0, 'gaia', 90),
  p('fence', 0, 7, 0, 'gaia'), p('fence', 6, 7, 0, 'gaia'),
  ...flower(2, 2, 'magne'), ...flower(6, 2, 'quantum'), ...flower(2, 5, 'kinetrix'), ...flower(6, 5, 'termo')
];

const slide = (): Piece[] => [
  // Escalones
  p('c2', 0, 1, 0, 'foton', 90), p('c2', 1, 1, 0, 'foton', 90), p('c2', 1, 1, 1, 'foton', 90),
  // Torre con techo: se cruza por el medio
  ...repeat(3, z => p('s4', 2, 0, z, 'hydro', 90)),
  ...[2, 3].flatMap(x => [0, 3].flatMap(y => [p('column', x, y, 3, 'quantum'), p('c1', x, y, 5, 'quantum')])),
  p('rs4', 2, 0, 6, 'kinetrix', 90),
  // Bajada
  p('s2', 4, 1, 0, 'aero'), p('s2', 4, 1, 1, 'aero'), p('ramp', 4, 1, 2, 'magne'),
  p('s2', 6, 1, 0, 'aero'), p('ramp', 6, 1, 1, 'magne'), p('ramp', 8, 1, 0, 'magne')
];

const castle = (): Piece[] => [
  ...[[0, 0], [8, 0], [0, 6], [8, 6]].flatMap(([x, y]) => [
    ...repeat(4, z => p('s2', x, y, z, z === 3 ? 'gaia' : 'aero')),
    p('rs2', x, y, 4, 'quantum'), p('leaves', x, y, 5, 'quantum')
  ]),
  p('door', 4, 7, 0, 'termo'),
  ...repeat(3, z => [
    p('c2', 2, 7, z, 'aero'), p('c2', 6, 7, z, 'aero'),
    ...row('x', 2, 0, z, 6, 'aero', z % 2 ? 2 : 4),
    ...row('y', 0, 2, z, 4, 'aero', z % 2 ? 2 : undefined), ...row('y', 9, 2, z, 4, 'aero', z % 2 ? 2 : undefined)
  ]),
  // Almenas
  p('c1', 2, 7, 3, 'gaia'), p('c2', 4, 7, 3, 'gaia'), p('c1', 7, 7, 3, 'gaia'),
  p('c1', 2, 0, 3, 'gaia'), p('c2', 4, 0, 3, 'gaia'), p('c1', 7, 0, 3, 'gaia'),
  ...[0, 9].flatMap(x => [p('c1', x, 2, 3, 'gaia'), p('c1', x, 5, 3, 'gaia')])
];

const duck = (): Piece[] => [
  p('rs4', 0, 0, 0, 'foton'), p('ramp', 0, 0, 1, 'foton'), p('rs3', 2, 0, 1, 'foton'),
  p('eyes', 2, 1, 2, 'foton'), p('eyes', 2, 0, 2, 'foton', 180), p('r2', 4, 0, 2, 'termo', 90),
  p('rs2', 2, 0, 3, 'foton')
];

const dog = (): Piece[] => [
  p('c2', 0, 0, 0, 'gaia', 90), p('c2', 3, 0, 0, 'gaia', 90),
  p('rs4', 0, 0, 1, 'termo'), p('r2', 0, 0, 2, 'termo', 90),
  p('rs3', 3, 0, 2, 'termo'), p('eyes', 3, 1, 3, 'termo'), p('eyes', 3, 0, 3, 'termo', 180),
  p('rs2', 3, 0, 4, 'termo'), p('r1', 3, 0, 5, 'gaia'), p('r1', 3, 1, 5, 'gaia'), p('r2', 5, 0, 3, 'gaia', 90)
];

const dinosaur = (): Piece[] => [
  ...[[2, 0], [2, 1], [5, 0], [5, 1]].map(([x, y]) => p('column', x, y, 0, 'aton')),
  p('s4', -1, 0, 2, 'aton'), p('s4', 3, 0, 2, 'aton'),
  p('ramp', -1, 0, 3, 'aton', 180), p('s4', 1, 0, 3, 'aton'), p('s2', 5, 0, 3, 'aton'),
  // Placas del lomo
  p('ramp1', 1, 0, 4, 'termo', 180), p('ramp1', 1, 1, 4, 'termo', 180), p('ramp1', 3, 0, 4, 'termo'), p('ramp1', 3, 1, 4, 'termo'),
  // Cuello y cabeza
  p('s2', 5, 0, 4, 'aton'), p('s2', 5, 0, 5, 'aton'), p('s3', 5, 0, 6, 'aton'),
  p('eyes', 5, 1, 7, 'aton'), p('eyes', 5, 0, 7, 'aton', 180), p('curve', 5, 0, 8, 'aton')
];

const robot = (): Piece[] => [
  p('c3', 0, 0, 0, 'hydro', 90), p('c3', 3, 0, 0, 'hydro', 90),
  p('c2', 0, 0, 1, 'gaia', 90), p('c2', 3, 0, 1, 'gaia', 90),
  p('s4', 0, 0, 2, 'hydro'), p('s4', 0, 0, 3, 'foton'),
  p('c6', -1, 0, 4, 'hydro'), p('c6', -1, 1, 4, 'hydro'),
  // Brazos en alto
  p('column', -1, 0, 5, 'gaia'), p('column', 4, 0, 5, 'gaia'), p('r1', -1, 0, 7, 'foton'), p('r1', 4, 0, 7, 'foton'),
  // Cabeza
  p('eyes', 1, 1, 5, 'gaia'), p('c2', 1, 0, 5, 'gaia'), p('rs2', 1, 0, 6, 'gaia'),
  p('dome', 1, 0, 7, 'kinetrix'), p('dome', 2, 0, 7, 'kinetrix')
];

/** Los dos ejemplos de siempre, sin sus nombres internos. */
const fromStarter = (blocks: { instanceId: string }[]): Piece[] =>
  blocks.map(({ instanceId: _instanceId, ...rest }) => rest as Piece);

export const FIGURES: Figure[] = [
  { id: 'house', name: 'Casa', emoji: '🏠', theme: 'city', pieces: house() },
  { id: 'apartments', name: 'Edificio', emoji: '🏢', theme: 'city', pieces: apartments() },
  { id: 'shop', name: 'Tienda', emoji: '🏪', theme: 'city', pieces: shop() },
  { id: 'bridge', name: 'Puente', emoji: '🌉', theme: 'city', pieces: bridge() },
  { id: 'fountain', name: 'Fuente', emoji: '⛲', theme: 'city', pieces: fountain() },
  { id: 'traffic-light', name: 'Semáforo', emoji: '🚦', theme: 'city', pieces: trafficLight() },
  { id: 'lamp', name: 'Farol', emoji: '💡', theme: 'city', pieces: lamp() },
  { id: 'furnished-house', name: 'Casa con muebles', emoji: '🏡', theme: 'home', pieces: furnishedHouse(), openPhoto: true },
  { id: 'bed', name: 'Cama', emoji: '🛏️', theme: 'home', pieces: bed() },
  { id: 'table', name: 'Mesa', emoji: '🍎', theme: 'home', pieces: table() },
  { id: 'sofa', name: 'Sillón', emoji: '🛋️', theme: 'home', pieces: sofa() },
  { id: 'kitchen', name: 'Cocina', emoji: '🍳', theme: 'home', pieces: kitchen() },
  { id: 'television', name: 'Tele', emoji: '📺', theme: 'home', pieces: television() },
  { id: 'bookcase', name: 'Libros', emoji: '📚', theme: 'home', pieces: bookcase() },
  { id: 'bathtub', name: 'Tina', emoji: '🛁', theme: 'home', pieces: bathtub() },
  { id: 'desk-lamp', name: 'Lamparita', emoji: '💡', theme: 'home', pieces: deskLamp() },
  { id: 'orbi-train-starter', name: 'Tren', emoji: '🚂', theme: 'wheels', pieces: fromStarter(ORBI_MOTION_TRAIN_STARTER_BLOCKS) },
  { id: 'car', name: 'Auto', emoji: '🚗', theme: 'wheels', pieces: car() },
  { id: 'bus', name: 'Bus', emoji: '🚌', theme: 'wheels', pieces: bus() },
  { id: 'dump-truck', name: 'Camión', emoji: '🚚', theme: 'wheels', pieces: dumpTruck() },
  { id: 'fire-truck', name: 'Bomberos', emoji: '🚒', theme: 'wheels', pieces: fireTruck() },
  // Se guardan mirando al fondo; en el estante y en el mundo salen de frente
  { id: 'orbi-airplane-starter', name: 'Avión', emoji: '✈️', theme: 'sky', pieces: quarterTurn(fromStarter(ORBI_AVIATION_PLANE_STARTER_BLOCKS)) },
  { id: 'helicopter', name: 'Helicóptero', emoji: '🚁', theme: 'sky', pieces: quarterTurn(helicopter()) },
  { id: 'rocket', name: 'Cohete', emoji: '🚀', theme: 'sky', pieces: rocket() },
  { id: 'boat', name: 'Barco', emoji: '🚢', theme: 'sky', pieces: boat() },
  { id: 'lighthouse', name: 'Faro', emoji: '🗼', theme: 'sky', pieces: lighthouse() },
  { id: 'tree', name: 'Árbol', emoji: '🌳', theme: 'nature', pieces: tree() },
  { id: 'big-tree', name: 'Árbol gigante', emoji: '🌲', theme: 'nature', pieces: bigTree() },
  { id: 'flower', name: 'Flor', emoji: '🌸', theme: 'nature', pieces: flower() },
  { id: 'garden', name: 'Jardín', emoji: '🌷', theme: 'nature', pieces: garden() },
  { id: 'slide', name: 'Resbalín', emoji: '🛝', theme: 'play', pieces: slide() },
  { id: 'castle', name: 'Castillo', emoji: '🏰', theme: 'play', pieces: castle() },
  { id: 'duck', name: 'Pato', emoji: '🦆', theme: 'friends', pieces: duck() },
  { id: 'dog', name: 'Perro', emoji: '🐶', theme: 'friends', pieces: dog() },
  { id: 'dinosaur', name: 'Dinosaurio', emoji: '🦕', theme: 'friends', pieces: dinosaur() },
  { id: 'robot', name: 'Robot', emoji: '🤖', theme: 'friends', pieces: robot() }
];

/** Lo que se ve en su foto. */
export const getPhotoPieces = ({ pieces, openPhoto }: Figure): Piece[] => (openPhoto ? pieces.filter(({ z = 0 }) => z < 3) : pieces);

export const getFigure = (id?: string | null): Figure | undefined => FIGURES.find(figure => figure.id === id);

/** Dirección de su foto. Lleva una huella de las piezas: si la figura cambia, la foto vieja no sirve. */
export const getPhotoPath = (figure: Figure): string => `figuras/${figure.id}-${getMark(getPhotoPieces(figure))}.webp`;

/** Huella de unas piezas: cambia si cambia cualquiera. */
export function getMark(pieces: readonly Piece[]): string {
  const text = JSON.stringify(pieces.map(({ blockDefinitionId, x, y, z, rotation, colorId }) => [blockDefinitionId, x, y, z, rotation, colorId]));
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (hash * 33 + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}
