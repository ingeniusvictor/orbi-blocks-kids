/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  getPlacementProfile,
  rotateCell,
  isPlacementValid3D,
  isSupported3D,
  calculateSupportHeight,
  check3DCellOverlap
} from '../features/builder/engine/builderEngine3D';
import { BlockInstance } from '../types';

describe('ORBI BLOCKS KIDS - Special Shapes 3D Placement & Profile Engine Tests', () => {

  // Test 1: rotateCell coordinate translation
  describe('rotateCell cell coordinate rotations', () => {
    it('should not rotate at 0 degrees', () => {
      const { rx, ry } = rotateCell(1, 0, 2, 1, 0);
      expect(rx).toBe(1);
      expect(ry).toBe(0);
    });

    it('should correctly rotate 90 degrees clockwise', () => {
      // 2x1 block. Cells at (0,0) and (1,0).
      // (0,0) rotated 90 deg -> rx = ly = 0, ry = w - 1 - lx = 2 - 1 - 0 = 1 => (0, 1)
      const r1 = rotateCell(0, 0, 2, 1, 90);
      expect(r1.rx).toBe(0);
      expect(r1.ry).toBe(1);

      // (1,0) rotated 90 deg -> rx = ly = 0, ry = w - 1 - lx = 2 - 1 - 1 = 0 => (0, 0)
      const r2 = rotateCell(1, 0, 2, 1, 90);
      expect(r2.rx).toBe(0);
      expect(r2.ry).toBe(0);
    });

    it('should correctly rotate 180 degrees', () => {
      // 2x1 block. Cell (1,0) rotated 180 deg -> rx = 2 - 1 - 1 = 0, ry = 1 - 1 - 0 = 0 => (0, 0)
      const r = rotateCell(1, 0, 2, 1, 180);
      expect(r.rx).toBe(0);
      expect(r.ry).toBe(0);
    });

    it('should correctly rotate 270 degrees', () => {
      // 2x1 block. Cell (1,0) rotated 270 deg -> rx = 1 - 1 - 0 = 0, ry = lx = 1 => (0, 1)
      const r = rotateCell(1, 0, 2, 1, 270);
      expect(r.rx).toBe(0);
      expect(r.ry).toBe(1);
    });
  });

  // Test 2: PlacementProfile validation for all special shapes
  describe('getPlacementProfile details', () => {
    it('should construct valid profile for Rampa Divertida (block_inclinado_1x2)', () => {
      const profile = getPlacementProfile('block_inclinado_1x2', 0);
      expect(profile.collisionShape).toBe('wedge');
      expect(profile.dimensions).toEqual({ w: 2, d: 1, h: 1 });
      expect(profile.occupiedCells).toHaveLength(2);
      expect(profile.supportCells).toHaveLength(2);
      // Ramps should have empty top attach cells so blocks cannot float/stack on top of slopes
      expect(profile.topAttachCells).toHaveLength(0);
    });

    it('should construct valid profile for Arco de Puente (block_arco_2x1)', () => {
      const profile = getPlacementProfile('block_arco_2x1', 0);
      expect(profile.collisionShape).toBe('arch');
      expect(profile.dimensions).toEqual({ w: 2, d: 1, h: 1 });
      expect(profile.occupiedCells).toHaveLength(2);
      // Arco top is flat so it should support stacking
      expect(profile.topAttachCells).toHaveLength(2);
    });

    it('should construct valid profile for Ventana Alegre (block_ventana_2x2)', () => {
      const profile = getPlacementProfile('block_ventana_2x2', 0);
      expect(profile.collisionShape).toBe('custom');
      expect(profile.dimensions).toEqual({ w: 2, d: 1, h: 2 });
      expect(profile.occupiedCells).toHaveLength(4); // 2x1x2 volume
      expect(profile.supportCells).toHaveLength(2); // bottom footprint 2x1
      expect(profile.topAttachCells).toHaveLength(2); // top level support at z=2
    });
  });

  // Test 3: Rotated profiles and occupied cells
  describe('Rotated occupied cells', () => {
    it('should correctly calculate rotated occupiedCells for Arco de Puente at 90 deg', () => {
      const profile = getPlacementProfile('block_arco_2x1', 90);
      // Intrinsic width=2, depth=1. Rotated is width=1, depth=2.
      expect(profile.boundingExtents.max.x).toBe(1);
      expect(profile.boundingExtents.max.y).toBe(2);

      // Verifying rotated cells:
      // Base: (0,0,0) and (1,0,0)
      // At 90 deg: (0,1,0) and (0,0,0)
      const cells = profile.occupiedCells;
      expect(cells).toContainEqual({ x: 0, y: 0, z: 0 });
      expect(cells).toContainEqual({ x: 0, y: 1, z: 0 });
    });
  });

  // Test 4: Placement validation on empty and occupied boards
  describe('isPlacementValid3D checks', () => {
    it('should allow valid placement on an empty board', () => {
      const isValid = isPlacementValid3D('test_id', 'block_inclinado_1x2', 0, 0, 0, 0, []);
      expect(isValid).toBe(true);
    });

    it('should reject placement that is out of board bounds', () => {
      // 12x12 grid. Placing 2x1 block at x=11 should exit boundary.
      const isValid = isPlacementValid3D('test_id', 'block_inclinado_1x2', 11, 0, 0, 0, [], 0, 0, 12, 12);
      expect(isValid).toBe(false);
    });

    it('should detect and reject placement that collides with another block', () => {
      const existing: BlockInstance[] = [{
        instanceId: 'block_a',
        blockDefinitionId: 'block_1x1',
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'azul',
        zIndex: 1,
        createdAt: 0,
        updatedAt: 0
      }];

      // Placing another 1x1 block at the exact same location should fail
      const isValid = isPlacementValid3D('block_b', 'block_1x1', 0, 0, 0, 0, existing);
      expect(isValid).toBe(false);
    });

    it('should allow placing two special shapes perfectly adjacent without collision', () => {
      const existing: BlockInstance[] = [{
        instanceId: 'rampa_1',
        blockDefinitionId: 'block_inclinado_1x2', // 2x1x1
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'coral_rojo',
        zIndex: 1,
        createdAt: 0,
        updatedAt: 0
      }];

      // Placing second rampa at x=2, y=0 (exactly adjacent) should succeed with no false overlap
      const isValidAdjacent = isPlacementValid3D('rampa_2', 'block_inclinado_1x2', 2, 0, 0, 0, existing);
      expect(isValidAdjacent).toBe(true);

      // Placing at x=1, y=0 (partially overlapping by 1 unit) should be rejected
      const isValidOverlap = isPlacementValid3D('rampa_2', 'block_inclinado_1x2', 1, 0, 0, 0, existing);
      expect(isValidOverlap).toBe(false);
    });
  });

  // Test 5: Stacking and vertical support rules
  describe('isSupported3D & support calculations', () => {
    it('should support any block placed on the ground baseplate', () => {
      const supported = isSupported3D('id_1', 'block_1x1', 5, 5, 0, 0, []);
      expect(supported).toBe(true);
    });

    it('should reject stacking a block on top of a Ramp (block_inclinado_1x2)', () => {
      const existing: BlockInstance[] = [{
        instanceId: 'rampa',
        blockDefinitionId: 'block_inclinado_1x2', // 2x1x1 wedge
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'coral_rojo',
        zIndex: 1,
        createdAt: 0,
        updatedAt: 0
      }];

      // Trying to stack a 1x1 block on top of the ramp at z=1
      // Since ramps do not support stacking (empty topAttachCells), this should not be supported!
      const supported = isSupported3D('cubito', 'block_1x1', 0, 0, 1, 0, existing);
      expect(supported).toBe(false);
    });

    it('should allow stacking a block on top of Arco de Puente (block_arco_2x1)', () => {
      const existing: BlockInstance[] = [{
        instanceId: 'arco',
        blockDefinitionId: 'block_arco_2x1', // 2x1x1
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'turquesa',
        zIndex: 1,
        createdAt: 0,
        updatedAt: 0
      }];

      // Arch supports stacking. Placing 1x1 block on top of it at z=1.
      const supported = isSupported3D('cubito', 'block_1x1', 0, 0, 1, 0, existing);
      expect(supported).toBe(true);
    });
  });

});
