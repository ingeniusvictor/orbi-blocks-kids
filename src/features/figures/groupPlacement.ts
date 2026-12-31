/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Un grupo de piezas se mueve, gira, copia y apoya como si fuera una sola: nunca se deforma.
 * Aquí solo hay cálculo; el taller decide cuándo usarlo.
 */

import { BlockInstance } from '../../types';
import { getBlockDefinitionById } from '../../data/blockCatalog';
import {
  check3DCellOverlap, getPlacementProfile, getTableFootprint, isPlacementValid3D, isSupported3D
} from '../builder/engine/builderEngine3D';
import { validatePhysicalConnection } from '../builder/engine/physicalValidator';
import { stepRotationAngle } from '../builder/engine/rotationPolicy';

type Shape = Omit<BlockInstance, 'instanceId'>;

export interface Box { x: number; y: number; z: number; w: number; d: number; h: number }

export interface Ground { columns: number; rows: number; worldId: string }

export interface Spot { x: number; y: number; z: number }

const profileOf = (piece: Shape) =>
  getPlacementProfile(piece.blockDefinitionId, piece.rotation || 0, piece.rotationX || 0, piece.rotationY || 0);

/** Caja que envuelve al grupo. La esquina va siempre en una casilla entera, aunque una copa esté corrida media. */
export function getBox(pieces: Shape[]): Box {
  let [x, y, z, right, front, top] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  pieces.forEach(piece => {
    const { w, d, h } = profileOf(piece).dimensions;
    x = Math.min(x, piece.x); y = Math.min(y, piece.y); z = Math.min(z, piece.z || 0);
    right = Math.max(right, piece.x + w); front = Math.max(front, piece.y + d); top = Math.max(top, (piece.z || 0) + h);
  });
  x = Math.floor(x + 1e-6); y = Math.floor(y + 1e-6);
  return { x, y, z, w: Math.ceil(right - 1e-6) - x, d: Math.ceil(front - 1e-6) - y, h: top - z };
}

/** Lleva la esquina del grupo a `spot`. */
export function moveTo<T extends Shape>(pieces: T[], spot: Spot): T[] {
  const box = getBox(pieces);
  const [dx, dy, dz] = [spot.x - box.x, spot.y - box.y, spot.z - box.z];
  return pieces.map(piece => ({ ...piece, x: piece.x + dx, y: piece.y + dy, z: (piece.z || 0) + dz }));
}

/** Un cuarto de vuelta sobre su esquina. Lo que gira es la caja de cada pieza, no su punto de origen. */
export function quarterTurn<T extends Shape>(pieces: T[]): T[] {
  const box = getBox(pieces);
  return pieces.map(piece => ({
    ...piece,
    x: box.x + box.d - (piece.y - box.y + profileOf(piece).dimensions.d),
    y: box.y + (piece.x - box.x),
    rotation: stepRotationAngle(piece.rotation || 0, 1, 90)
  }));
}

/** Una ciudad tiene miles de piezas y esto se pregunta en cada movimiento del dedo. */
const boxes = new WeakMap<Shape, Box>();
function boxOf(piece: Shape): Box {
  const known = boxes.get(piece);
  if (known) return known;
  const box = getBox([piece]);
  boxes.set(piece, box);
  return box;
}

const touches = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

const overlap = (a: Shape, b: Shape) =>
  check3DCellOverlap(profileOf(a), a.x, a.y, a.z || 0, profileOf(b), b.x, b.y, b.z || 0);

function isOnGround(pieces: Shape[], { columns, rows, worldId }: Ground): boolean {
  const { activeCellMask } = getTableFootprint(worldId, columns, rows);
  return pieces.every(piece => {
    const { dimensions: { w, d }, occupiedCells } = profileOf(piece);
    if (piece.x < 0 || piece.y < 0 || piece.x + w > columns || piece.y + d > rows) return false;
    return occupiedCells.every(cell => activeCellMask[Math.floor(piece.y + cell.y)]?.[Math.floor(piece.x + cell.x)]);
  });
}

/** Cada pieza del piso más bajo se apoya de verdad en algo: nada queda colgando del borde. */
function restsOn(pieces: BlockInstance[], under: BlockInstance[]): boolean {
  const bottom = Math.min(...pieces.map(piece => piece.z || 0));
  return pieces.filter(piece => (piece.z || 0) === bottom).every(piece =>
    isSupported3D('', piece.blockDefinitionId, piece.x, piece.y, bottom, piece.rotation || 0, under, piece.rotationX || 0, piece.rotationY || 0)
    && validatePhysicalConnection(piece, [...under, piece]).success);
}

export interface SettleOptions {
  /** Apoyado a esta altura como máximo: adentro de una casa no se pone en el techo. */
  limit?: number;
  /** Piezas apartadas para ver adentro. No sirven de apoyo, pero siguen ahí: tampoco se atraviesan. */
  hidden?: ReadonlySet<string>;
}

/** El lugar donde el grupo queda apoyado si se suelta con su esquina en (`x`, `y`), o `null` si no cabe. */
export function settle(
  pieces: BlockInstance[], x: number, y: number, others: BlockInstance[], ground: Ground, { limit = Infinity, hidden }: SettleOptions = {}
): Spot | null {
  const box = { ...getBox(pieces), x, y, z: 0 };
  const flat = moveTo(pieces, box);
  if (!isOnGround(flat, ground)) return null;

  const near = others.filter(other => touches(box, boxOf(other)));
  const under = hidden?.size ? near.filter(other => !hidden.has(other.instanceId)) : near;
  const heights = [...new Set([0, ...under.map(other => (other.z || 0) + profileOf(other).dimensions.h)])].filter(z => z <= limit).sort((a, b) => b - a);
  for (const z of heights) {
    const raised = z === 0 ? flat : flat.map(piece => ({ ...piece, z: (piece.z || 0) + z }));
    if (raised.some(piece => near.some(other => overlap(piece, other)))) continue;
    if (z === 0 || restsOn(raised, under)) return { x, y, z };
  }
  return null;
}

/** El lugar libre más cercano a (`x`, `y`): una figura grande rara vez cae justo donde cabe. */
export function settleNear(
  pieces: BlockInstance[], x: number, y: number, others: BlockInstance[], ground: Ground, reach: number, options?: SettleOptions
): Spot | null {
  const { w, d } = getBox(pieces);
  const [cx, cy] = [Math.max(0, Math.min(ground.columns - w, Math.round(x))), Math.max(0, Math.min(ground.rows - d, Math.round(y)))];
  const cells: { x: number; y: number; far: number }[] = [];
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) cells.push({ x: cx + dx, y: cy + dy, far: Math.hypot(dx, dy) });
  }
  cells.sort((a, b) => a.far - b.far);
  const area: Box = { x: cx - reach, y: cy - reach, z: 0, w: w + reach * 2, d: d + reach * 2, h: 0 };
  const near = others.filter(other => touches(area, boxOf(other)));
  for (const cell of cells) {
    const spot = settle(pieces, cell.x, cell.y, near, ground, options);
    if (spot) return spot;
  }
  return null;
}

/**
 * ¿Se puede armar a mano, pieza por pieza y de abajo hacia arriba, con las reglas del taller?
 * Devuelve la primera pieza que no se podría poner, o `null` si toda la figura es construible.
 */
export function findImpossiblePiece(figure: Shape[], ground: Ground): string | null {
  const pieces = moveTo(figure, { x: Math.floor(ground.columns / 2) - 8, y: Math.floor(ground.rows / 2) - 8, z: 0 })
    .map((piece, i): BlockInstance => ({ ...piece, instanceId: `p${i}` }))
    .sort((a, b) => (a.z || 0) - (b.z || 0));
  const placed: BlockInstance[] = [];
  for (let waiting = pieces; waiting.length > 0;) {
    const next = waiting.find(piece => {
      const { blockDefinitionId: id, x, y, z = 0, rotation } = piece;
      if (!isPlacementValid3D('', id, x, y, z, rotation, placed, 0, 0, ground.columns, ground.rows, ground.worldId)) return false;
      if (z === 0) return true;
      const { success, connectedPoints } = validatePhysicalConnection(piece, [...placed, piece]);
      if (!success || !isSupported3D('', id, x, y, z, rotation, placed)) return false;
      // Solo la hélice se sujeta de costado, por su eje; lo demás necesita al menos un botón debajo
      return !!connectedPoints?.length || id === 'avi-07-propeller-front';
    });
    if (!next) {
      const { blockDefinitionId, x, y, z } = waiting[0];
      const base = getBox(pieces);
      return `${getBlockDefinitionById(blockDefinitionId).nameKey} en (${x - base.x}, ${y - base.y}, ${z})`;
    }
    placed.push(next);
    waiting = waiting.filter(piece => piece !== next);
  }
  return null;
}
