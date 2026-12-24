/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RECOVERY-01: regresiones del sistema constructivo. La referencia es la matriz de Three.js
 * que usa el renderer, calculada aquí de forma independiente de pieceTransform.ts.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  check3DCellOverlap, getBlock3DDimensions, getPlacementProfile, getRotated3DDimensions, moveBlock3D, rotateBlock3D
} from '../features/builder/engine/builderEngine3D';
import { getRenderCenterHeight } from '../features/builder/engine/pieceTransform';
import { resolveConnectorDrivenPlacement, validatePhysicalConnection } from '../features/builder/engine/physicalValidator';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { BlockInstance } from '../types';

const RAD = Math.PI / 180;
const BRICKS = ['block_1x1', 'block_1x2', 'block_1x3', 'block_2x2', 'block_base_1x4', 'orbi_block_2x4'];
const ALL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const piece = (id: string, def: string, x: number, y: number, z = 0, rotation = 0, extra = {}): BlockInstance => ({
  instanceId: id, blockDefinitionId: def, x, y, z, rotation, colorId: 'aton', zIndex: 1, createdAt: 1, updatedAt: 1, ...extra
});

/** Esquinas de la caja tal como las posiciona BuilderCanvas3D. */
function renderedCorners(b: BlockInstance): THREE.Vector3[] {
  const dims = getBlock3DDimensions(b.blockDefinitionId);
  const [rx, ry] = [b.rotationX || 0, b.rotationY || 0];
  const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, b.rotation, rx, ry);
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx * RAD, -b.rotation * RAD, ry * RAD));
  m.setPosition(b.x + rw / 2, (b.z || 0) + getRenderCenterHeight(dims, b.z || 0, rh, b.rotation, rx, ry), b.y + rd / 2);
  const corners: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    corners.push(new THREE.Vector3((x * dims.w) / 2, (y * dims.h) / 2, (z * dims.d) / 2).applyMatrix4(m));
  }
  return corners;
}

function trulyOverlap(a: BlockInstance, b: BlockInstance): boolean {
  const [A, B] = [renderedCorners(a), renderedCorners(b)];
  const axes = [a.rotation, a.rotation + 90, b.rotation, b.rotation + 90]
    .map(r => new THREE.Vector3(Math.cos(r * RAD), 0, Math.sin(r * RAD)));
  return axes.every(axis => {
    const pa = A.map(v => v.dot(axis));
    const pb = B.map(v => v.dot(axis));
    return Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) > 0.04;
  });
}

const engineOverlaps = (a: BlockInstance, b: BlockInstance) => check3DCellOverlap(
  getPlacementProfile(a.blockDefinitionId, a.rotation), a.x, a.y, a.z,
  getPlacementProfile(b.blockDefinitionId, b.rotation), b.x, b.y, b.z
);

describe('RECOVERY-01 — Choques a 45° iguales a lo que se ve', () => {
  it('coincide con el renderer en 4.000 parejas pseudoaleatorias', () => {
    let seed = 7;
    const next = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
    let collisions = 0;
    for (let i = 0; i < 4000; i++) {
      const a = piece('a', BRICKS[next(6)], 8, 8, 0, ALL_ANGLES[next(8)]);
      const b = piece('b', BRICKS[next(6)], 5 + next(7), 5 + next(7), 0, ALL_ANGLES[next(8)]);
      const expected = trulyOverlap(a, b);
      if (expected) collisions++;
      expect(engineOverlaps(a, b), JSON.stringify([a, b])).toBe(expected);
    }
    expect(collisions).toBeGreaterThan(400);
  });
});

describe('RECOVERY-01 — Apilar sobre piezas giradas', () => {
  it.each([0, 90, 180, 270])('cada conector superior acepta un cubo 1x1 con la base a %i°', (rotation) => {
    for (const id of BRICKS) {
      const base = piece('base', id, 10, 6, 0, rotation);
      for (const cell of getPlacementProfile(id, rotation).topAttachCells) {
        const cube = piece('cube', 'block_1x1', 10 + cell.x, 6 + cell.y, cell.z);
        expect(validatePhysicalConnection(cube, [base, cube]).success, `${id} ${JSON.stringify(cell)}`).toBe(true);
      }
    }
  });

  it('sigue rechazando una pieza flotante', () => {
    const cube = piece('cube', 'block_1x1', 20, 20, 1);
    expect(validatePhysicalConnection(cube, [piece('base', 'block_1x3', 10, 6, 0, 90), cube]).success).toBe(false);
  });
});

describe('RECOVERY-01 — La mesa nunca se atraviesa', () => {
  it('ninguna de las 512 orientaciones queda bajo la mesa', () => {
    for (const id of BRICKS) for (const rx of ALL_ANGLES) for (const ry of ALL_ANGLES) for (const rz of ALL_ANGLES) {
      const lowest = Math.min(...renderedCorners(piece('p', id, 8, 8, 0, rz, { rotationX: rx, rotationY: ry })).map(v => v.y));
      expect(lowest, `${id} ${rx}/${ry}/${rz}`).toBeGreaterThan(-1e-6);
    }
  });

  it('en ángulos rectos el volumen lógico es el dibujado', () => {
    for (const id of BRICKS) for (const rx of [0, 90, 180, 270]) for (const ry of [0, 90, 180, 270]) for (const rz of [0, 90, 180, 270]) {
      const dims = getBlock3DDimensions(id);
      const size = getRotated3DDimensions(dims.w, dims.d, dims.h, rz, rx, ry);
      const box = new THREE.Box3().setFromPoints(renderedCorners(piece('p', id, 8, 8, 0, rz, { rotationX: rx, rotationY: ry })))
        .getSize(new THREE.Vector3());
      expect([box.x, box.z, box.y].map(n => Math.round(n * 1e4) / 1e4)).toEqual([size.rw, size.rd, size.rh]);
    }
  });
});

describe('RECOVERY-01 — Mover una pieza la lleva donde el niño indica', () => {
  it.each([2, 3, 5, 7])('un paso no salta sobre otra pieza a %i celdas', (distance) => {
    const cube = piece('a', 'block_1x1', 5, 5);
    const moved = moveBlock3D(cube, 0, 1, 0, [cube, piece('b', 'block_1x1', 5 + distance, 5)], false, 32, 24, 'mesa-classic');
    expect([moved.x, moved.y, moved.z]).toEqual([5, 6, 0]);
  });

  it('un árbol puede bajar del bloque en el que está', () => {
    const base = piece('base', 'block_1x1', 10, 10);
    const tree = piece('tree', 'NATURE-02', 9.5, 9.5, 1, 0, { parentPieceInstanceId: 'base' });
    const moved = moveBlock3D(tree, 3, 0, 0, [base, tree], false, 32, 24, 'mesa-classic');
    expect([moved.x, moved.y, moved.z]).toEqual([12.5, 9.5, 0]);
  });

  it('una pieza antigua superpuesta puede salir', () => {
    const stuck = piece('a', 'block_base_1x4', 8, 8);
    const moved = moveBlock3D(stuck, 0, 1, 0, [stuck, piece('b', 'orbi_block_2x4', 8, 8)], false, 32, 24, 'mesa-classic');
    expect(moved.y).toBe(9);
  });

  it.each(['NATURE-02', 'HABITAT-03', 'avi-07-propeller-front'])('%s encaja en toda la mesa de 32x24', (id) => {
    const result = resolveConnectorDrivenPlacement({
      movingPieceDefinition: getBlockDefinitionById(id),
      movingTransform: { x: 28, y: 20, z: 0, rotation: 0 }, nearbyPlacedPieces: [], gridWidth: 32, gridDepth: 24
    });
    expect(result.valid).toBe(true);
    expect(Math.hypot(result.snappedTransform.x - 28, result.snappedTransform.y - 20)).toBeLessThan(1);
  });
});

describe('RECOVERY-01 — rotateBlock3D', () => {
  it('avanza 45° cuando hay espacio', () => {
    const bar = piece('a', 'block_base_1x4', 8, 8);
    expect(rotateBlock3D(bar, 'Z', [bar], 32, 24)?.rotation).toBe(45);
  });

  it('salta al siguiente ángulo que cabe sin atravesar a la vecina', () => {
    const bar = piece('a', 'block_base_1x4', 8, 8);
    const neighbor = piece('b', 'block_1x1', 11, 9);
    const rotated = rotateBlock3D(bar, 'Z', [bar, neighbor], 32, 24)!;
    expect(rotated.rotation).not.toBe(45);
    expect(engineOverlaps(rotated, neighbor)).toBe(false);
  });

  it('mantiene la pieza dentro de la mesa', () => {
    const bar = piece('a', 'block_base_1x4', 10, 23, 0, 45);
    const rotated = rotateBlock3D(bar, 'Z', [bar], 32, 24)!;
    expect(rotated.rotation).toBe(90);
    expect(rotated.y + 4).toBeLessThanOrEqual(24);
  });

  it('una pieza apoyada no pierde su altura al girar', () => {
    const base = piece('base', 'block_1x1', 10, 10);
    const bar = piece('a', 'block_base_1x4', 10, 10, 1);
    expect(rotateBlock3D(bar, 'Z', [base, bar], 32, 24)?.z).toBe(1);
  });
});
