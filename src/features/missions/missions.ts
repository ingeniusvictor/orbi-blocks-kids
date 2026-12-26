/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Una idea para construir en cada mundo. Es una invitación: no hay reloj, fallos, puntos ni
 * nada que se gane o se pierda. Solo mira las piezas de la mesa; nunca las cambia.
 */

import { BlockInstance } from '../../types';
import { fitOnTrunk } from '../builder/engine/trunkFit';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { findVehicles, getConnectedGroups } from '../livingBuilds/vehicleAssembly';

export interface Mission {
  /** Mismo identificador que el portal del mundo. */
  id: string;
  /** Lo que un adulto puede leer en voz alta; el niño se guía por el dibujo. */
  title: string;
  goal: number;
  /** Cuánto lleva, de 0 a `goal`. */
  count: (blocks: BlockInstance[]) => number;
  /** Una manera de lograrlo con las piezas del Pequeño constructor. Es también el dibujo. */
  example: BlockInstance[];
}

interface Box { block: BlockInstance; x: number; y: number; z: number; right: number; bottom: number; top: number }

const toBox = (block: BlockInstance): Box => {
  const { w, d, h } = getPlacementProfile(
    block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0
  ).dimensions;
  const z = block.z || 0;
  return { block, x: block.x, y: block.y, z, right: block.x + w, bottom: block.y + d, top: z + h };
};

const overlaps = (a: Box, b: Box) => a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
const getHeight = (group: BlockInstance[]) => Math.max(0, ...group.map(block => toBox(block).top));
const getGroupHeights = (blocks: BlockInstance[]) => getConnectedGroups(blocks).map(getHeight);

/** Una pieza apoyada en sus dos puntas, con aire debajo desde la mesa hasta `opening` de alto. */
export function hasSpan(blocks: BlockInstance[], opening: number): boolean {
  const boxes = blocks.map(toBox);
  return boxes.some(deck => {
    if (deck.z < opening) return false;
    const below = boxes.filter(other => other.z < deck.z && overlaps(other, deck));
    const supports = below.filter(other => other.top === deck.z);
    const crosses = (from: number, to: number, start: 'x' | 'y', end: 'right' | 'bottom') => {
      for (let line = from; line < to; line++) {
        if (below.some(other => other[start] < line + 1 && other[end] > line)) continue;
        if (supports.some(s => s[end] <= line) && supports.some(s => s[start] >= line + 1)) return true;
      }
      return false;
    };
    return crosses(deck.x, deck.right, 'x', 'right') || crosses(deck.y, deck.bottom, 'y', 'bottom');
  });
}

/** Escalones seguidos desde el primero: alturas que se pueden pisar porque nada las tapa enteras. */
function countSteps(blocks: BlockInstance[]): number {
  const boxes = blocks.map(toBox);
  const steps = new Set(boxes.filter(box => {
    const area = (box.right - box.x) * (box.bottom - box.y);
    const covered = boxes.filter(other => other.z === box.top && overlaps(other, box)).reduce((sum, other) => sum +
      (Math.min(box.right, other.right) - Math.max(box.x, other.x)) * (Math.min(box.bottom, other.bottom) - Math.max(box.y, other.y)), 0);
    return covered < area;
  }).map(box => box.top));
  let count = 0;
  while (steps.has(count + 1)) count++;
  return count;
}

const piece = (blockDefinitionId: string, colorId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `idea-${x}-${y}-${z}`, blockDefinitionId, colorId, x, y, z, rotation
} as BlockInstance);

const SQUARE = 'block_2x2';
const LONG = 'orbi_block_2x4';
const COLUMN = 'block_alto_1x1';
const RAMP = 'orbi_rampa_2x2';
const WINDOW = 'block_ventana_2x2';
const LEAVES = 'orbi_copa_arbol';
const WHEELS = 'motion-01-chassis-2x4';
const CAB = 'motion-06-train-cab-2x2';

const isWindow = (block: BlockInstance) => block.blockDefinitionId.includes('ventana');
const isSlope = (block: BlockInstance) => /rampa|techo|roof|slope/.test(block.blockDefinitionId);
const isLeaves = (block: BlockInstance) => /copa|canopy|follaje/.test(block.blockDefinitionId);

export const MISSIONS: readonly Mission[] = [
  {
    id: 'foton', title: 'Haz una torre alta hasta el sol', goal: 5,
    count: blocks => getHeight(blocks),
    example: [0, 1, 2, 3, 4].map(z => piece(SQUARE, z % 2 ? 'termo' : 'foton', 10, 10, z))
  },
  {
    id: 'hydro', title: 'Haz un puente para que pase el agua', goal: 3,
    count: blocks => hasSpan(blocks, 1) ? 3 : Math.min(2, getConnectedGroups(blocks).length),
    example: [piece(SQUARE, 'foton', 9, 10), piece(SQUARE, 'foton', 13, 10), piece(LONG, 'hydro', 10, 10, 1)]
  },
  {
    id: 'aero', title: 'Haz una escalera para subir a las nubes', goal: 3,
    count: countSteps,
    example: [[14, 0], [12, 0], [12, 1], [10, 0], [10, 1], [10, 2]].map(([x, z]) => piece(SQUARE, x === 12 ? 'hydro' : 'aero', x, 10, z))
  },
  {
    id: 'termo', title: 'Haz un volcán con fuego arriba', goal: 3,
    count: blocks => {
      const boxes = blocks.map(toBox);
      const top = Math.max(0, ...boxes.map(box => box.top));
      if (top < 3) return top;
      return boxes.some(box => box.top === top && box.block.colorId === 'termo') ? 3 : 2;
    },
    example: [
      piece(LONG, 'kinetrix', 10, 10), piece(LONG, 'kinetrix', 10, 12),
      piece(LONG, 'kinetrix', 10, 11, 1), piece(SQUARE, 'termo', 11, 11, 2)
    ]
  },
  {
    id: 'magne', title: 'Haz dos torres iguales', goal: 2,
    count: blocks => {
      const tall = getGroupHeights(blocks).filter(height => height >= 3);
      return new Set(tall).size < tall.length ? 2 : Math.min(1, tall.length);
    },
    example: [0, 1, 2].flatMap(z => [10, 14].map(x => piece(SQUARE, z === 2 ? 'aero' : 'magne', x, x === 10 ? 12 : 8, z)))
  },
  {
    id: 'aton', title: 'Une seis piezas, como un átomo grande', goal: 6,
    count: blocks => Math.max(0, ...getConnectedGroups(blocks).map(group => group.length)),
    example: [
      piece(SQUARE, 'aton', 10, 10), piece(SQUARE, 'aton', 14, 10), piece(LONG, 'foton', 11, 10, 1),
      piece(SQUARE, 'aero', 12, 10, 2), piece(SQUARE, 'magne', 12, 10, 3), piece(COLUMN, 'kinetrix', 12, 11, 4)
    ]
  },
  {
    id: 'kinetrix', title: 'Haz un auto que ande', goal: 2,
    count: blocks => Math.max(0, ...findVehicles(blocks).map(vehicle => Math.min(2, vehicle.blockIds.length))),
    example: [piece(WHEELS, 'kinetrix', 10, 10), piece(CAB, 'foton', 10, 10, 1)]
  },
  {
    id: 'h2nova', title: 'Haz una casa con ventana y techo', goal: 3,
    count: blocks => {
      const withWindow = getConnectedGroups(blocks).filter(group => group.some(isWindow));
      if (withWindow.length === 0) return 0;
      return Math.max(...withWindow.map(group => {
        const windowTop = Math.min(...group.filter(isWindow).map(block => toBox(block).top));
        const above = group.filter(block => (block.z || 0) >= windowTop);
        return above.some(isSlope) ? 3 : above.length > 0 ? 2 : 1;
      }));
    },
    example: [
      piece(COLUMN, 'h2nova', 10, 10), piece(COLUMN, 'h2nova', 11, 10), piece(WINDOW, 'h2nova', 10, 11),
      piece(RAMP, 'magne', 10, 10, 2)
    ]
  },
  {
    id: 'quantum', title: 'Haz un portal para pasar por debajo', goal: 3,
    count: blocks => hasSpan(blocks, 2) ? 3 : Math.min(2, getGroupHeights(blocks).filter(height => height >= 2).length),
    example: [piece(COLUMN, 'aero', 10, 10), piece(COLUMN, 'aero', 13, 10), piece(LONG, 'quantum', 10, 10, 2)]
  },
  {
    id: 'gaia', title: 'Planta tres árboles', goal: 3,
    count: blocks => blocks.filter(isLeaves).length,
    example: [[10, 14], [12, 10], [16, 11]].flatMap(([x, y]) => [
      piece(COLUMN, 'termo', x, y), piece(LEAVES, 'aton', x, y, 2)
    ])
  },
  {
    id: 'city', title: 'Haz tres edificios', goal: 3,
    count: blocks => getGroupHeights(blocks).filter(height => height >= 2).length,
    example: [
      piece(SQUARE, 'hydro', 10, 14), piece(SQUARE, 'hydro', 10, 14, 1), piece(SQUARE, 'magne', 10, 14, 2),
      piece(SQUARE, 'aton', 16, 10), piece(SQUARE, 'aton', 16, 10, 1), piece(SQUARE, 'kinetrix', 16, 10, 2),
      piece(SQUARE, 'termo', 12, 10), piece(SQUARE, 'foton', 12, 10, 1)
    ]
  }
];

export const getMission = (id: string | undefined): Mission | undefined => MISSIONS.find(mission => mission.id === id);

/** El dibujo de la idea, con las copas centradas en su tronco como quedan al ponerlas en el taller. */
export const getMissionPicture = ({ example }: Mission): BlockInstance[] => example.reduce<BlockInstance[]>((placed, block) => [
  ...placed,
  { ...block, ...fitOnTrunk({ definitionId: block.blockDefinitionId, x: block.x, y: block.y, rotation: block.rotation, blocks: placed, columns: 32, rows: 24 }) }
], []);

export const getMissionProgress = (mission: Mission, blocks: BlockInstance[]): number =>
  blocks.length === 0 ? 0 : Math.min(mission.goal, mission.count(blocks));
