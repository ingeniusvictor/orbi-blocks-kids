/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El suelo y las paredes por donde camina ENERGY salen del dibujo real de cada pieza, no de su
 * caja: por eso se sube una rampa, se pasa bajo un puente y se cruza una puerta.
 *
 * `x`, `y` son casillas de la mesa y `h` la altura, igual que en los datos de la creación.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { orbiBoardConnectorVisualSpec } from '../builder/specs/orbiConnectorVisualSpec';

/** Tramo sólido de una columna: desde, hasta. */
export type Span = [number, number];

export interface WalkWorld {
  /** Tramos sólidos por columna de un cuarto de casilla. */
  columns: Map<number, Span[]>;
  /** Casillas de la mesa por fila y columna. */
  cells: boolean[][];
  /** Lo más alto que se construyó. */
  top: number;
  /** ¿El suelo es liso ahí? Sin ella, todo son botones. */
  isSmooth?: (x: number, y: number) => boolean;
}

/** Columnas por casilla. */
const DETAIL = 4;
/** Altura de los botones de la mesa: se camina sobre ellos, no hundido entre ellos. */
export const TABLE_TOP = orbiBoardConnectorVisualSpec.baseplateStudHeightRatio;
/** Donde el suelo es liso. Un poco sobre cero: de ahí a los botones se sube sin saltar. */
export const SMOOTH_TOP = 0.08;
/** Huecos menores que este dentro de una pieza no se distinguen de estar macizo. */
const MERGE_GAP = 0.3;
const OFFSET = 1024;

const columnKey = (cx: number, cy: number) => (cx + OFFSET) * 4096 + cy + OFFSET;

/** Mallas macizas de una pieza. Las hojas de las puertas se abren solas, así que no estorban. */
function eachSolid(object: THREE.Object3D, visit: (mesh: THREE.Mesh) => void): void {
  const { isCollision, isOutline, isDoorLeaf } = object.userData;
  if (isCollision || isOutline || isDoorLeaf) return;
  if (object instanceof THREE.Mesh) visit(object);
  object.children.forEach(child => eachSolid(child, visit));
}

function addSpan(columns: Map<number, Span[]>, key: number, from: number, to: number): void {
  const spans = columns.get(key);
  if (spans) spans.push([from, to]);
  else columns.set(key, [[from, to]]);
}

function mergeSpans(spans: Span[]): Span[] {
  spans.sort((a, b) => a[0] - b[0]);
  const merged: Span[] = [];
  spans.forEach(([from, to]) => {
    const last = merged[merged.length - 1];
    if (last && from - last[1] < MERGE_GAP) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  });
  return merged;
}

type Corner = [number, number, number];

/** Parte del polígono que queda a un lado de una línea de la cuadrícula. */
function clip(polygon: Corner[], axis: 0 | 1, limit: number, keepAbove: boolean): Corner[] {
  const result: Corner[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const insideA = keepAbove ? a[axis] >= limit : a[axis] <= limit;
    const insideB = keepAbove ? b[axis] >= limit : b[axis] <= limit;
    if (insideA) result.push(a);
    if (insideA !== insideB) {
      const t = (limit - a[axis]) / (b[axis] - a[axis]);
      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  });
  return result;
}

/** Un roce más fino que esto con la columna vecina no cuenta. */
const SKIN = 0.03;

function addTriangle(columns: Map<number, Span[]>, triangle: Corner[]): void {
  const xs = triangle.map(p => p[0]);
  const ys = triangle.map(p => p[1]);
  const fromX = Math.floor(Math.min(...xs) + SKIN), toX = Math.floor(Math.max(...xs) - SKIN);
  const fromY = Math.floor(Math.min(...ys) + SKIN), toY = Math.floor(Math.max(...ys) - SKIN);
  for (let cx = fromX; cx <= Math.max(fromX, toX); cx++) {
    const strip = fromX >= toX ? triangle : clip(clip(triangle, 0, cx, true), 0, cx + 1, false);
    for (let cy = fromY; cy <= Math.max(fromY, toY); cy++) {
      const part = fromY >= toY ? strip : clip(clip(strip, 1, cy, true), 1, cy + 1, false);
      if (part.length === 0) continue;
      let low = Infinity, high = -Infinity;
      part.forEach(p => { low = Math.min(low, p[2]); high = Math.max(high, p[2]); });
      addSpan(columns, columnKey(cx, cy), low, high);
    }
  }
}

/** Forma sólida de una pieza, en columnas contadas desde `origin`. */
function readShape(piece: THREE.Object3D, origin: THREE.Vector3): Map<number, Span[]> {
  const columns = new Map<number, Span[]>();
  piece.updateWorldMatrix(true, true);
  const corner = new THREE.Vector3();
  eachSolid(piece, object => {
    const { position } = object.geometry.attributes;
    const { index } = object.geometry;
    const corners: Corner[] = [];
    for (let i = 0; i < position.count; i++) {
      corner.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld).sub(origin);
      corners.push([corner.x * DETAIL, corner.z * DETAIL, corner.y]);
    }
    const total = index ? index.count : position.count;
    for (let i = 0; i + 2 < total; i += 3) {
      addTriangle(columns, [0, 1, 2].map(j => corners[index ? index.getX(i + j) : i + j]));
    }
  });
  columns.forEach((spans, key) => columns.set(key, mergeSpans(spans)));
  return columns;
}

export function createWalkWorld(
  blocks: BlockInstance[],
  getPiece: (id: string) => THREE.Object3D | undefined,
  cells: boolean[][],
  tableWidth: number,
  tableDepth: number,
  isSmooth?: WalkWorld['isSmooth']
): WalkWorld {
  const world: WalkWorld = { columns: new Map(), cells, top: 0, isSmooth };
  addPieces(world, blocks, getPiece, tableWidth, tableDepth);
  return world;
}

/** Suma piezas recién puestas: así, construir durante el paseo no obliga a leer todo de nuevo. */
export function addPieces(
  world: WalkWorld, blocks: BlockInstance[], getPiece: (id: string) => THREE.Object3D | undefined, tableWidth: number, tableDepth: number
): void {
  // Muchas piezas son iguales: cada forma se lee una sola vez
  const shapes = new Map<string, Map<number, Span[]>>();
  blocks.forEach(block => {
    const piece = getPiece(block.instanceId);
    if (!piece) return;
    const x = (piece.position.x + tableWidth / 2) * DETAIL;
    const y = (piece.position.z + tableDepth / 2) * DETAIL;
    const cx = Math.floor(x + 1e-6), cy = Math.floor(y + 1e-6);
    const tilted = !!block.rotationX || !!block.rotationY || block.rotation % 90 !== 0;
    const key = JSON.stringify([
      block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0, !!block.mirrored,
      block.jointValues || null, (x - cx).toFixed(2), (y - cy).toFixed(2), tilted ? block.z || 0 : 0,
      // Un auto estacionado durante el juego queda girado
      piece.rotation.toArray().slice(0, 3).map(angle => (angle as number).toFixed(3))
    ]);
    let shape = shapes.get(key);
    if (!shape) {
      const origin = new THREE.Vector3(
        piece.position.x - (x - cx) / DETAIL, piece.position.y, piece.position.z - (y - cy) / DETAIL
      );
      shapes.set(key, shape = readShape(piece, origin));
    }
    shape.forEach((spans, column) => {
      const at = column + cx * 4096 + cy;
      spans.forEach(([from, to]) => {
        // Entre piezas distintas se conserva cualquier hueco: puede ser un techo bajo
        addSpan(world.columns, at, from + piece.position.y, to + piece.position.y);
        world.top = Math.max(world.top, to + piece.position.y);
      });
    });
  });
}

/** Recorre los tramos de las columnas que toca un círculo. Se detiene si `visit` responde `true`. */
function someSpan(world: WalkWorld, x: number, y: number, radius: number, visit: (span: Span) => boolean): boolean {
  const px = x * DETAIL, py = y * DETAIL, r = radius * DETAIL;
  for (let cx = Math.floor(px - r); cx <= Math.floor(px + r); cx++) {
    for (let cy = Math.floor(py - r); cy <= Math.floor(py + r); cy++) {
      const dx = Math.max(cx - px, 0, px - cx - 1);
      const dy = Math.max(cy - py, 0, py - cy - 1);
      if (dx * dx + dy * dy >= r * r) continue;
      if (world.columns.get(columnKey(cx, cy))?.some(visit)) return true;
    }
  }
  return false;
}

/** ¿Hay algo sólido entre esas dos alturas? */
export function isBlocked(world: WalkWorld, x: number, y: number, radius: number, from: number, to: number): boolean {
  return someSpan(world, x, y, radius, ([low, high]) => low < to && high > from);
}

/** Altura del suelo sin piezas: sobre los botones, o más abajo en calles y agua. */
export function getFloor({ cells, isSmooth }: WalkWorld, x: number, y: number): number {
  if (!cells[Math.floor(y)]?.[Math.floor(x)]) return -Infinity;
  return isSmooth?.(x, y) ? SMOOTH_TOP : TABLE_TOP;
}

/** Lo más alto donde apoyarse sin pasar de `limit`, o `null` si debajo no hay nada. */
export function getGround(world: WalkWorld, x: number, y: number, radius: number, limit: number): number | null {
  let ground = getFloor(world, x, y);
  someSpan(world, x, y, radius, ([, high]) => {
    if (high <= limit && high > ground) ground = high;
    return false;
  });
  return ground === -Infinity ? null : ground;
}
