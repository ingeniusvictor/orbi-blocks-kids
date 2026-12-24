/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RECOVERY-01: las celdas que la lógica considera ocupadas deben ser las que se DIBUJAN.
 * Se trazan rayos verticales sobre la malla real de cada pieza con forma propia.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { getBlock3DDimensions, getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { OrbiConnectorSpec } from '../features/builder/specs/orbiConnectorSpec';
import { BLOCKS } from '../data/blockCatalog';
import { getEnergyColorById } from '../data/colorCatalog';

const SAMPLES = [[0.5, 0.5], [0.42, 0.5], [0.58, 0.5], [0.5, 0.42], [0.5, 0.58]];
const shaped = BLOCKS.filter((b: any) => b.educational?.occupiedCells);

function drawnCells(def: any, rotation: number): string[] {
  const dims = getBlock3DDimensions(def.id);
  const { w, d } = getPlacementProfile(def.id, rotation).dimensions;
  const mesh = createPhysicalVisualMesh(
    def, dims as any, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), 0xffffff, false, 0,
    getEnergyColorById('aton') as any, OrbiConnectorSpec as any, [], false, undefined, false
  );
  const root = new THREE.Group();
  root.add(mesh);
  root.rotation.set(0, (-rotation * Math.PI) / 180, 0); // igual que BuilderCanvas3D
  root.position.set(w / 2, dims.h / 2, d / 2);
  root.updateMatrixWorld(true);

  const cells: string[] = [];
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < d; y++) {
      const hits = SAMPLES.filter(([sx, sy]) =>
        new THREE.Raycaster(new THREE.Vector3(x + sx, 9, y + sy), new THREE.Vector3(0, -1, 0))
          .intersectObject(root, true).length > 0
      ).length;
      if (hits >= 3) cells.push(`${x},${y}`);
    }
  }
  return cells.sort();
}

describe('RECOVERY-01 — Ocupación lógica igual a la malla dibujada', () => {
  it('hay piezas con forma propia que comprobar', () => expect(shaped.length).toBeGreaterThanOrEqual(14));

  it.each([0, 90, 180, 270])('coincide en todas las piezas con forma propia a %i°', (rotation) => {
    for (const def of shaped) {
      const logical = getPlacementProfile(def.id, rotation).occupiedCells.map(c => `${c.x},${c.y}`).sort();
      expect(logical, `${def.id} a ${rotation}°`).toEqual(drawnCells(def, rotation));
    }
  });
});
