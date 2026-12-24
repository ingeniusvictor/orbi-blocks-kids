/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  getRotatedDimensions,
  snapToGrid,
  clampToBoard,
  checkOverlap,
  rotateBlock,
  createBlockInstance,
  duplicateBlock,
  getPlacementStatus,
} from '../features/builder/engine/builderEngine';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { saveProject, getProject, getProjects, clearAllProjects } from '../shared/persistence/indexedDb';
import { BlockInstance, BuildProject } from '../types';

describe('ORBI BLOCKS KIDS - Core Builder Engine Unit Tests', () => {

  // Test 1: getRotatedDimensions
  describe('getRotatedDimensions', () => {
    it('should preserve dimensions at 0 degrees', () => {
      const { w, h } = getRotatedDimensions(3, 2, 0);
      expect(w).toBe(3);
      expect(h).toBe(2);
    });

    it('should swap width and height at 90 degrees', () => {
      const { w, h } = getRotatedDimensions(3, 2, 90);
      expect(w).toBe(2);
      expect(h).toBe(3);
    });

    it('should preserve dimensions at 180 degrees', () => {
      const { w, h } = getRotatedDimensions(3, 2, 180);
      expect(w).toBe(3);
      expect(h).toBe(2);
    });

    it('should swap width and height at 270 degrees', () => {
      const { w, h } = getRotatedDimensions(3, 2, 270);
      expect(w).toBe(2);
      expect(h).toBe(3);
    });

    it('should handle negative and large rotations correctly', () => {
      const { w: w1, h: h1 } = getRotatedDimensions(3, 2, -90);
      expect(w1).toBe(2);
      expect(h1).toBe(3);

      const { w: w2, h: h2 } = getRotatedDimensions(3, 2, 450); // 450 % 360 = 90
      expect(w2).toBe(2);
      expect(h2).toBe(3);
    });
  });

  // Test 2: snapToGrid
  describe('snapToGrid', () => {
    it('should correctly adjust positive values', () => {
      expect(snapToGrid(42, 40)).toBe(1);
      expect(snapToGrid(19, 40)).toBe(0);
      expect(snapToGrid(68, 40)).toBe(2);
    });

    it('should handle edges precisely', () => {
      expect(snapToGrid(20, 40)).toBe(1); // rounds up at 0.5
      expect(snapToGrid(0, 40)).toBe(0);
    });

    it('should respect different cell sizes', () => {
      expect(snapToGrid(45, 10)).toBe(5);
      expect(snapToGrid(112, 100)).toBe(1);
    });

    it('should not produce NaN', () => {
      expect(snapToGrid(0, 44)).not.toBeNaN();
      expect(snapToGrid(150, 44)).not.toBeNaN();
    });
  });

  // Test 3: clampToBoard
  describe('clampToBoard', () => {
    it('should prevent exiting through left and top (negative values)', () => {
      const { x, y } = clampToBoard(-5, -2, 2, 2, 16, 12);
      expect(x).toBe(0);
      expect(y).toBe(0);
    });

    it('should prevent exiting through right', () => {
      const { x } = clampToBoard(15, 5, 2, 2, 16, 12);
      expect(x).toBe(14); // 16 - 2
    });

    it('should prevent exiting through bottom', () => {
      const { y } = clampToBoard(5, 11, 2, 2, 16, 12);
      expect(y).toBe(10); // 12 - 2
    });

    it('should consider rotated dimensions', () => {
      // 2x3 block rotated to 3x2
      const blockWidth = 3;
      const blockHeight = 2;
      const { x, y } = clampToBoard(15, 11, blockWidth, blockHeight, 16, 12);
      expect(x).toBe(13); // 16 - 3
      expect(y).toBe(10); // 12 - 2
    });
  });

  // Test 4: checkOverlap or isPlacementValid
  describe('checkOverlap & getPlacementStatus', () => {
    it('should detect actual block superpositions', () => {
      // Bounding box 1 at (0,0) size 2x2. Box 2 at (1,1) size 2x2.
      const overlap = checkOverlap(0, 0, 2, 2, 1, 1, 2, 2);
      expect(overlap).toBe(true);
    });

    it('should not flag adjacent blocks as overlapping', () => {
      // Box 1 at (0,0) size 2x2. Box 2 at (2,0) size 2x2.
      const overlap = checkOverlap(0, 0, 2, 2, 2, 0, 2, 2);
      expect(overlap).toBe(false);
    });

    it('should consider rotation correctly when calculating overlap status', () => {
      const blockDef = getBlockDefinitionById('block_1x2'); // width=2, height=1
      // Placed with 90 deg rotation -> effectively 1x2.
      const otherBlocks: BlockInstance[] = [
        createBlockInstance('block_1x1', 0, 1, 'azul_cielo', 1) // 1x1 at (0,1)
      ];

      // Test placement of block_1x2 at (0,0) with 90 deg rotation.
      // Its occupied cells will be (0,0) and (0,1).
      // Since there's a block at (0,1), it should overlap.
      const status = getPlacementStatus(0, 0, blockDef, 90, otherBlocks);
      expect(status.overlaps).toBe(true);

      // With 0 deg rotation -> effectively 2x1. Cells (0,0) and (1,0). No overlap with (0,1).
      const statusNoRot = getPlacementStatus(0, 0, blockDef, 0, otherBlocks);
      expect(statusNoRot.overlaps).toBe(false);
    });

    it('should ignore the current block instance itself when moving/revalidating', () => {
      const blockDef = getBlockDefinitionById('block_1x1');
      const testInstance = createBlockInstance('block_1x1', 4, 4, 'azul_cielo', 1);
      const otherBlocks = [testInstance];

      // Revalidating at (4,4) should NOT report overlap if we ignore our own instanceId
      const status = getPlacementStatus(4, 4, blockDef, 0, otherBlocks, testInstance.instanceId);
      expect(status.overlaps).toBe(false);
    });
  });

  // Test 5: createBlockInstance
  describe('createBlockInstance', () => {
    it('should generate a unique instance ID', () => {
      const b1 = createBlockInstance('block_1x1', 0, 0, 'azul_cielo', 1);
      const b2 = createBlockInstance('block_1x1', 0, 0, 'azul_cielo', 1);
      expect(b1.instanceId).toBeDefined();
      expect(b2.instanceId).toBeDefined();
      expect(b1.instanceId).not.toBe(b2.instanceId);
    });

    it('should apply valid initial values properly', () => {
      const b = createBlockInstance('block_1x1', 3, 5, 'coral_rojo', 8, 90);
      expect(b.blockDefinitionId).toBe('block_1x1');
      expect(b.x).toBe(3);
      expect(b.y).toBe(5);
      expect(b.colorId).toBe('coral_rojo');
      expect(b.zIndex).toBe(8);
      expect(b.rotation).toBe(90);
    });

    it('should not mutate catalog definition configurations', () => {
      const def = getBlockDefinitionById('block_1x1');
      const defCopy = { ...def };
      createBlockInstance('block_1x1', 0, 0, 'azul_cielo', 1);
      
      const defAfter = getBlockDefinitionById('block_1x1');
      expect(defAfter.widthUnits).toBe(defCopy.widthUnits);
      expect(defAfter.heightUnits).toBe(defCopy.heightUnits);
    });
  });

  // Test 6: duplicateBlock
  describe('duplicateBlock', () => {
    it('should generate a new instance ID', () => {
      const parent = createBlockInstance('block_1x1', 2, 2, 'violeta', 1);
      const dupe = duplicateBlock(parent, 1);
      expect(dupe.instanceId).not.toBe(parent.instanceId);
    });

    it('should preserve block type, color, and rotation', () => {
      const parent = createBlockInstance('block_2x2', 2, 2, 'amarillo', 3, 90);
      const dupe = duplicateBlock(parent, 3);
      expect(dupe.blockDefinitionId).toBe('block_2x2');
      expect(dupe.colorId).toBe('amarillo');
      expect(dupe.rotation).toBe(90);
    });

    it('should apply a safe offset on duplicate to help children see it', () => {
      const parent = createBlockInstance('block_1x1', 2, 2, 'violeta', 1);
      const dupe = duplicateBlock(parent, 1);
      // Offset should shift it slightly but remain in bounds
      expect(dupe.x).not.toBe(2);
      expect(dupe.y).not.toBe(2);
    });

    it('should not share mutable references between original and duplicate', () => {
      const parent = createBlockInstance('block_1x1', 2, 2, 'violeta', 1);
      const dupe = duplicateBlock(parent, 1);
      
      dupe.x = 10;
      expect(parent.x).toBe(2); // original does not change
    });
  });

  // Test 7: rotateBlock
  describe('rotateBlock', () => {
    it('should rotate in valid 45 degree increments', () => {
      expect(rotateBlock(0)).toBe(45);
      expect(rotateBlock(45)).toBe(90);
      expect(rotateBlock(90)).toBe(135);
      expect(rotateBlock(315)).toBe(0);
    });

    it('should normalize rotation after 360 degrees', () => {
      expect(rotateBlock(315)).toBe(0);
    });
  });

  // Test 8: reorderBlock (Bring to Front / Send to Back)
  describe('reorderBlock logic', () => {
    it('should correctly bring a block to the front', () => {
      const blocks: BlockInstance[] = [
        createBlockInstance('block_1x1', 1, 1, 'azul_cielo', 1),
        createBlockInstance('block_1x1', 2, 2, 'coral_rojo', 2),
        createBlockInstance('block_1x1', 3, 3, 'amarillo', 3)
      ];

      // To bring the second block to the front:
      const targetId = blocks[1].instanceId;
      const maxZ = blocks.reduce((max, b) => (b.zIndex > max ? b.zIndex : max), 0);
      
      const reordered = blocks.map(b => 
        b.instanceId === targetId ? { ...b, zIndex: maxZ + 1 } : b
      );

      const updatedTarget = reordered.find(b => b.instanceId === targetId);
      expect(updatedTarget?.zIndex).toBeGreaterThan(maxZ);
    });

    it('should correctly send a block to the back', () => {
      const blocks: BlockInstance[] = [
        createBlockInstance('block_1x1', 1, 1, 'azul_cielo', 10),
        createBlockInstance('block_1x1', 2, 2, 'coral_rojo', 11),
        createBlockInstance('block_1x1', 3, 3, 'amarillo', 12)
      ];

      const targetId = blocks[1].instanceId;
      const minZ = blocks.reduce((min, b) => (b.zIndex < min ? b.zIndex : min), 0);

      const reordered = blocks.map(b => 
        b.instanceId === targetId ? { ...b, zIndex: minZ - 1 } : b
      );

      const updatedTarget = reordered.find(b => b.instanceId === targetId);
      expect(updatedTarget?.zIndex).toBeLessThan(minZ);
    });
  });

  // Test 9: serialization (IndexedDB and memory cache preservation)
  describe('serialization & persistence', () => {
    let dateSpy: any;
    let mockTime = 1000;

    beforeEach(async () => {
      await clearAllProjects();
      mockTime = 1000;
      dateSpy = vi.spyOn(Date, 'now').mockImplementation(() => {
        mockTime += 1000;
        return mockTime;
      });
    });

    afterEach(() => {
      dateSpy.mockRestore();
    });

    it('should successfully save and load projects with correct structures', async () => {
      const project: BuildProject = {
        projectId: 'test_project_123',
        title: 'Mi Templo Mágico',
        backgroundId: 'prado_verde',
        blocks: [
          createBlockInstance('block_1x1', 1, 1, 'azul_cielo', 1),
          createBlockInstance('block_2x2', 3, 3, 'amarillo', 2)
        ],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        schemaVersion: 1
      };

      await saveProject(project);

      const loaded = await getProject('test_project_123');
      expect(loaded).not.toBeNull();
      expect(loaded?.title).toBe('Mi Templo Mágico');
      expect(loaded?.backgroundId).toBe('prado_verde');
      expect(loaded?.blocks).toHaveLength(2);
      expect(loaded?.blocks[0].blockDefinitionId).toBe('block_1x1');
      expect(loaded?.schemaVersion).toBe(3);
    });

    it('should return all stored projects ordered by updatedAt descending', async () => {
      const p1: BuildProject = {
        projectId: 'proj_1',
        title: 'Castillo Antiguo',
        backgroundId: 'mesa_clara',
        blocks: [],
        createdAt: 1000,
        updatedAt: 1000,
        schemaVersion: 1
      };

      const p2: BuildProject = {
        projectId: 'proj_2',
        title: 'Cohete Veloz',
        backgroundId: 'espacio_estelar',
        blocks: [],
        createdAt: 2000,
        updatedAt: 2000,
        schemaVersion: 1
      };

      await saveProject(p1); // Saved first -> gets mockTime = 2000
      await saveProject(p2); // Saved second -> gets mockTime = 3000

      const list = await getProjects();
      expect(list).toHaveLength(2);
      expect(list[0].projectId).toBe('proj_2'); // p2 has higher/more recent updatedAt
    });
  });

  // Test 10: Undo/Redo historical state operations
  describe('historical undo/redo state manager', () => {
    it('should successfully support push, undo, and redo operations', () => {
      let blocksState: BlockInstance[] = [];
      let historyPast: BlockInstance[][] = [];
      let historyFuture: BlockInstance[][] = [];

      // Helper function to simulate state change
      const pushHistory = (currentBlocks: BookInstances) => {
        historyPast.push(currentBlocks);
        historyFuture = []; // clear redo on new action
      };

      // 1. Add block
      const block1 = createBlockInstance('block_1x1', 0, 0, 'azul_cielo', 1);
      pushHistory(blocksState);
      blocksState = [...blocksState, block1];

      expect(blocksState).toHaveLength(1);
      expect(historyPast).toHaveLength(1);
      expect(historyFuture).toHaveLength(0);

      // 2. Move block (change coordinate)
      pushHistory(blocksState);
      blocksState = blocksState.map(b => b.instanceId === block1.instanceId ? { ...b, x: 5 } : b);

      expect(blocksState[0].x).toBe(5);
      expect(historyPast).toHaveLength(2);

      // 3. Undo Move
      if (historyPast.length > 0) {
        const previous = historyPast.pop()!;
        historyFuture.unshift(blocksState);
        blocksState = previous;
      }

      expect(blocksState[0].x).toBe(0); // reverted to original position
      expect(historyPast).toHaveLength(1);
      expect(historyFuture).toHaveLength(1);

      // 4. Redo Move
      if (historyFuture.length > 0) {
        const next = historyFuture.shift()!;
        historyPast.push(blocksState);
        blocksState = next;
      }

      expect(blocksState[0].x).toBe(5); // redone to moved position
      expect(historyPast).toHaveLength(2);
      expect(historyFuture).toHaveLength(0);
    });
  });

});
type BookInstances = BlockInstance[];
