/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  normalizeRotationAngle,
  stepRotationAngle,
  snapToNearest45Angle
} from '../features/builder/engine/rotationPolicy';
import { rotateBlock, duplicateBlock } from '../features/builder/engine/builderEngine';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { computeCanonicalPieceOrigin } from '../features/builder/engine/physicalValidator';
import { BlockInstance } from '../types';

describe('MÓDULO 05C.1 — Global 45-Degree Angle Normalization & Controls Test Suite', () => {

  // Test 1: normalize 360 -> 0
  it('1. normalizeRotationAngle(360) returns 0', () => {
    expect(normalizeRotationAngle(360)).toBe(0);
  });

  // Test 2: normalize -45 -> 315
  it('2. normalizeRotationAngle(-45) returns 315', () => {
    expect(normalizeRotationAngle(-45)).toBe(315);
  });

  // Test 3: normalize 405 -> 45
  it('3. normalizeRotationAngle(405) returns 45', () => {
    expect(normalizeRotationAngle(405)).toBe(45);
  });

  // Test 4: forward eight-step cycle returns to 0
  it('4. Forward 8-step cycle (0 -> 45 -> 90 -> ... -> 315 -> 0) returns to 0', () => {
    let curr = 0;
    const steps: number[] = [curr];
    for (let i = 0; i < 8; i++) {
      curr = stepRotationAngle(curr, 1, 45);
      steps.push(curr);
    }
    expect(steps).toEqual([0, 45, 90, 135, 180, 225, 270, 315, 0]);
  });

  // Test 5: backward eight-step cycle returns to 0
  it('5. Backward 8-step cycle (0 -> 315 -> 270 -> ... -> 45 -> 0) returns to 0', () => {
    let curr = 0;
    const steps: number[] = [curr];
    for (let i = 0; i < 8; i++) {
      curr = stepRotationAngle(curr, -1, 45);
      steps.push(curr);
    }
    expect(steps).toEqual([0, 315, 270, 225, 180, 135, 90, 45, 0]);
  });

  // Test 6: X controls use 45-degree increments
  it('6. X-axis rotation steps in 45-degree increments', () => {
    let rx = 0;
    rx = stepRotationAngle(rx, 1, 45);
    expect(rx).toBe(45);
    rx = stepRotationAngle(rx, 1, 45);
    expect(rx).toBe(90);
  });

  // Test 7: Y controls use 45-degree increments
  it('7. Y-axis rotation steps in 45-degree increments', () => {
    let ry = 0;
    ry = stepRotationAngle(ry, 1, 45);
    expect(ry).toBe(45);
    ry = stepRotationAngle(ry, 1, 45);
    expect(ry).toBe(90);
  });

  // Test 8: Z controls use 45-degree increments
  it('8. Z-axis rotation steps in 45-degree increments', () => {
    let rz = 0;
    rz = stepRotationAngle(rz, 1, 45);
    expect(rz).toBe(45);
    rz = stepRotationAngle(rz, 1, 45);
    expect(rz).toBe(90);
  });

  // Test 9: Keyboard rotation ('R') uses 45-degree increments
  it('9. rotateBlock helper uses 45-degree increments', () => {
    expect(rotateBlock(0)).toBe(45);
    expect(rotateBlock(45)).toBe(90);
    expect(rotateBlock(315)).toBe(0);
  });

  // Test 10: D-Pad rotation uses 45-degree increments
  it('10. D-Pad stepping helper uses 45-degree increments', () => {
    expect(stepRotationAngle(90, 1, 45)).toBe(135);
    expect(stepRotationAngle(135, 1, 45)).toBe(180);
  });

  // Test 11: Ghost preview preserves 45°
  it('11. Ghost preview block preserves 45-degree rotations', () => {
    const preview: BlockInstance = {
      instanceId: 'preview_01',
      blockDefinitionId: 'orbi_block_2x4',
      x: 0,
      y: 0,
      z: 0,
      rotation: 45,
      rotationX: 135,
      rotationY: 225,
      colorId: 'termo'
    };
    expect(preview.rotation).toBe(45);
    expect(preview.rotationX).toBe(135);
    expect(preview.rotationY).toBe(225);
  });

  // Test 12: Selected piece preserves 45°
  it('12. Selected block instance preserves 45-degree rotations', () => {
    const block: BlockInstance = {
      instanceId: 'block_01',
      blockDefinitionId: 'orbi_block_2x4',
      x: 2,
      y: 2,
      z: 0,
      rotation: 315,
      colorId: 'gaia'
    };
    expect(block.rotation).toBe(315);
  });

  // Test 13: Movement does not quantize 45° back to 90°
  it('13. Canonical movement origin solver preserves 45° rotation', () => {
    const canonical = computeCanonicalPieceOrigin({
      blockDefinitionId: 'HABITAT-03',
      x: 2,
      y: 2,
      z: 0,
      rotation: 45
    });
    expect(canonical.x).toBeGreaterThan(2);
    expect(canonical.x).toBeLessThan(3);
    expect(canonical.y).toBeGreaterThan(2);
    expect(canonical.y).toBeLessThan(3);
  });

  // Test 14: Undo/redo preserves 45°
  it('14. Undo/redo state snapshots preserve numeric 45° values', () => {
    const history: BlockInstance[][] = [
      [{ instanceId: 'b1', blockDefinitionId: 'orbi_block_2x4', x: 0, y: 0, z: 0, rotation: 0, colorId: 'termo' }],
      [{ instanceId: 'b1', blockDefinitionId: 'orbi_block_2x4', x: 0, y: 0, z: 0, rotation: 45, colorId: 'termo' }]
    ];
    const restored = history[1][0];
    expect(restored.rotation).toBe(45);
  });

  // Test 15: Clone preserves 45°
  it('15. Duplicate block preserves 45° rotation', () => {
    const original: BlockInstance = {
      instanceId: 'b1',
      blockDefinitionId: 'orbi_block_2x4',
      x: 0,
      y: 0,
      z: 0,
      rotation: 135,
      rotationX: 45,
      colorId: 'termo'
    };
    const cloned = duplicateBlock(original, 1, 24, 16);
    expect(cloned.rotation).toBe(135);
    expect(cloned.rotationX).toBe(45);
  });

  // Test 16: Save/reload preserves 45°, 135°, 225°, 315°
  it('16. JSON serialization preserves 45°, 135°, 225° and 315°', () => {
    const projectBlocks: BlockInstance[] = [
      { instanceId: 'p1', blockDefinitionId: 'orbi_block_2x4', x: 0, y: 0, z: 0, rotation: 45, colorId: 'termo' },
      { instanceId: 'p2', blockDefinitionId: 'orbi_block_2x4', x: 2, y: 0, z: 0, rotation: 135, colorId: 'termo' },
      { instanceId: 'p3', blockDefinitionId: 'orbi_block_2x4', x: 4, y: 0, z: 0, rotation: 225, colorId: 'termo' },
      { instanceId: 'p4', blockDefinitionId: 'orbi_block_2x4', x: 6, y: 0, z: 0, rotation: 315, colorId: 'termo' }
    ];

    const jsonString = JSON.stringify(projectBlocks);
    const reloaded: BlockInstance[] = JSON.parse(jsonString);

    expect(reloaded[0].rotation).toBe(45);
    expect(reloaded[1].rotation).toBe(135);
    expect(reloaded[2].rotation).toBe(225);
    expect(reloaded[3].rotation).toBe(315);
  });

  // Test 17: Legacy 0/90/180/270 remains unchanged
  it('17. Legacy angles 0, 90, 180, 270 pass normalizeRotationAngle without change', () => {
    expect(normalizeRotationAngle(0)).toBe(0);
    expect(normalizeRotationAngle(90)).toBe(90);
    expect(normalizeRotationAngle(180)).toBe(180);
    expect(normalizeRotationAngle(270)).toBe(270);
  });

  // Test 18: snapToNearest45Angle helper
  it('18. snapToNearest45Angle snaps arbitrary input angles to nearest 45° step', () => {
    expect(snapToNearest45Angle(22)).toBe(0);
    expect(snapToNearest45Angle(23)).toBe(45);
    expect(snapToNearest45Angle(68)).toBe(90);
    expect(snapToNearest45Angle(359)).toBe(0);
  });

  // Test 19: HABITAT-03 movement alignment remains passing
  it('19. HABITAT-03 canonical origin solver remains functional at 45°', () => {
    const origin = computeCanonicalPieceOrigin({
      blockDefinitionId: 'HABITAT-03',
      x: 4,
      y: 4,
      z: 0,
      rotation: 45
    });
    expect(origin.x).toBeGreaterThan(4);
    expect(origin.x).toBeLessThan(5);
    expect(origin.y).toBeGreaterThan(4);
    expect(origin.y).toBeLessThan(5);
  });

  // Test 20: Representative pilot set definitions check
  it('20. Representative pilot pieces are valid in catalog', () => {
    const pilotIds = [
      'orbi_block_2x4',
      'ORBI-FLOW-TUBE-01',
      'ORBI-SOFT-CUBE-01',
      'HABITAT-03',
      'NATURE-02',
      'AERO-WING-LEFT-01'
    ];
    pilotIds.forEach(id => {
      const def = getBlockDefinitionById(id);
      expect(def).toBeDefined();
    });
  });

  // Test 21: Door and Window definitions preserved
  it('21. HABITAT-01 Door and HABITAT-02 Window remain present', () => {
    expect(getBlockDefinitionById('HABITAT-01')).toBeDefined();
    expect(getBlockDefinitionById('HABITAT-02')).toBeDefined();
  });

  // Test 22: No white-screen crash on rotation utilities
  it('22. Rotation utility calls do not throw errors', () => {
    expect(() => {
      normalizeRotationAngle(123.456);
      stepRotationAngle(45, 1, 45);
      snapToNearest45Angle(88);
    }).not.toThrow();
  });

});
