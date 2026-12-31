/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { AVIATION_BLOCKS, ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../features/builder/data/motionStarterKit';
import { getBlockDefinitionById, BLOCKS } from '../data/blockCatalog';
import { placeStarterBuildAdditively } from '../features/builder/engine/starterBuildManager';
import { isSupported3D } from '../features/builder/engine/builderEngine3D';
import { BlockInstance } from '../types';

describe('CATALOG-02A-FIX1 — RECOGNIZABLE MODULAR AIRCRAFT & ADDITIVE STARTER-BUILD PLACEMENT', () => {

  describe('1. Airplane Modular Structure & Silhouette Recognition', () => {
    it('1.1. Airplane is composed of multiple modular pieces (not monolithic)', () => {
      expect(ORBI_AVIATION_PLANE_STARTER_BLOCKS.length).toBeGreaterThan(1);
      const defIds = ORBI_AVIATION_PLANE_STARTER_BLOCKS.map(b => b.blockDefinitionId);
      expect(new Set(defIds).size).toBeGreaterThan(3);
    });

    it('1.2. Cockpit is located at the front of the aircraft', () => {
      const cockpit = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.blockDefinitionId === 'avi-01-small-plane-cockpit');
      // Va sobre la punta delantera del fuselaje: nada del cuerpo queda más adelante
      const hull = ORBI_AVIATION_PLANE_STARTER_BLOCKS.filter(b => b.blockDefinitionId === 'avi-03-fuselage-long');
      expect(cockpit).toBeDefined();
      expect(hull).toHaveLength(2);
      expect(cockpit!.y).toBe(Math.min(...hull.map(b => b.y)));
    });

    it('1.3. Wings are symmetric relative to fuselage and placed on opposite sides at equal height', () => {
      const fuselage = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.blockDefinitionId === 'avi-03-fuselage-long')!;
      const wings = ORBI_AVIATION_PLANE_STARTER_BLOCKS.filter(b => b.blockDefinitionId === 'avi-04-wing-straight' || b.blockDefinitionId === 'avi-05-wing-curved');
      
      expect(wings.length).toBe(2);
      const [wing1, wing2] = wings;

      // Equal height and rotation
      expect(wing1.z).toBe(wing2.z);
      expect(wing1.rotation).toBe(wing2.rotation);

      // Una a cada lado, y la raíz de cada una pisa el fuselaje (x=4 y x=5)
      const leftWing = wings.find(w => w.x < fuselage.x)!;
      const rightWing = wings.find(w => w.x === fuselage.x + 1)!;
      expect(leftWing.x + 5).toBe(fuselage.x);
      expect(wing1.z).toBe(fuselage.z! + 1);

      expect(leftWing).toBeDefined();
      expect(rightWing).toBeDefined();

      const fusCenter = fuselage.x + 1; // x=5
      const leftDist = fusCenter - (leftWing.x + 3);
      const rightDist = (rightWing.x + 3) - fusCenter;
      expect(leftDist).toBe(rightDist);
    });

    it('1.4. Vertical tail is located at the rear of the aircraft', () => {
      const tail = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.blockDefinitionId === 'avi-06-vertical-tail');
      const cockpit = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.blockDefinitionId === 'avi-01-small-plane-cockpit');
      expect(tail).toBeDefined();
      expect(cockpit).toBeDefined();
      expect(tail!.y).toBeGreaterThan(cockpit!.y);
    });

    it('1.5. Airplane uses a vibrant ORBI palette with at least 3 distinct colors', () => {
      const colors = new Set(ORBI_AVIATION_PLANE_STARTER_BLOCKS.map(b => b.colorId));
      expect(colors.size).toBeGreaterThanOrEqual(3);
    });

    it('1.6. Airplane starter build pieces are fully supported and contain no floating blocks', () => {
      ORBI_AVIATION_PLANE_STARTER_BLOCKS.forEach(b => {
        const supported = isSupported3D(
          b.instanceId,
          b.blockDefinitionId,
          b.x,
          b.y,
          b.z || 0,
          b.rotation || 0,
          ORBI_AVIATION_PLANE_STARTER_BLOCKS
        );
        expect(supported).toBe(true);
      });
    });
  });

  describe('2. Additive Starter Build Placement Rules', () => {
    it('2.1. Placing an airplane build generates new instanceIds and assemblyId', () => {
      const res = placeStarterBuildAdditively({
        currentBlocks: [],
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter'
      });

      expect(res.success).toBe(true);
      expect(res.assembly).not.toBeNull();
      expect(res.assembly!.assemblyId).toContain('orbi-airplane-starter');
      expect(res.addedInstances.length).toBe(ORBI_AVIATION_PLANE_STARTER_BLOCKS.length);
      
      res.addedInstances.forEach(p => {
        expect(p.assemblyId).toBe(res.assembly!.assemblyId);
        expect(p.instanceId).not.toBe(ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(orig => orig.blockDefinitionId === p.blockDefinitionId)?.instanceId);
      });
    });

    it('2.2. Placing an airplane does NOT clear existing train build', () => {
      const trainRes = placeStarterBuildAdditively({
        currentBlocks: [],
        templateBlocks: ORBI_MOTION_TRAIN_STARTER_BLOCKS,
        starterBuildType: 'orbi-train-starter'
      });

      expect(trainRes.success).toBe(true);
      const blocksAfterTrain = trainRes.newBlocks;

      const planeRes = placeStarterBuildAdditively({
        currentBlocks: blocksAfterTrain,
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter'
      });

      expect(planeRes.success).toBe(true);
      expect(planeRes.newBlocks.length).toBe(blocksAfterTrain.length + ORBI_AVIATION_PLANE_STARTER_BLOCKS.length);

      // Verify train pieces are still present
      trainRes.addedInstances.forEach(tPiece => {
        const found = planeRes.newBlocks.find(b => b.instanceId === tPiece.instanceId);
        expect(found).toBeDefined();
      });
    });

    it('2.3. Placing a train does NOT clear existing airplane build', () => {
      const planeRes = placeStarterBuildAdditively({
        currentBlocks: [],
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter'
      });

      expect(planeRes.success).toBe(true);

      const trainRes = placeStarterBuildAdditively({
        currentBlocks: planeRes.newBlocks,
        templateBlocks: ORBI_MOTION_TRAIN_STARTER_BLOCKS,
        starterBuildType: 'orbi-train-starter'
      });

      expect(trainRes.success).toBe(true);
      expect(trainRes.newBlocks.length).toBe(planeRes.newBlocks.length + ORBI_MOTION_TRAIN_STARTER_BLOCKS.length);
    });

    it('2.4. Multiple airplanes and multiple trains (4 assemblies) can coexist on the table simultaneously', () => {
      let current: BlockInstance[] = [];

      const p1 = placeStarterBuildAdditively({ currentBlocks: current, templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS, starterBuildType: 'orbi-airplane-starter', tableWidth: 48, tableDepth: 32 });
      current = p1.newBlocks;

      const t1 = placeStarterBuildAdditively({ currentBlocks: current, templateBlocks: ORBI_MOTION_TRAIN_STARTER_BLOCKS, starterBuildType: 'orbi-train-starter', tableWidth: 48, tableDepth: 32 });
      current = t1.newBlocks;

      const p2 = placeStarterBuildAdditively({ currentBlocks: current, templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS, starterBuildType: 'orbi-airplane-starter', tableWidth: 48, tableDepth: 32 });
      current = p2.newBlocks;

      const t2 = placeStarterBuildAdditively({ currentBlocks: current, templateBlocks: ORBI_MOTION_TRAIN_STARTER_BLOCKS, starterBuildType: 'orbi-train-starter', tableWidth: 48, tableDepth: 32 });
      current = t2.newBlocks;

      expect(p1.success).toBe(true);
      expect(t1.success).toBe(true);
      expect(p2.success).toBe(true);
      expect(t2.success).toBe(true);

      expect(current.length).toBe(
        ORBI_AVIATION_PLANE_STARTER_BLOCKS.length * 2 + ORBI_MOTION_TRAIN_STARTER_BLOCKS.length * 2
      );

      const assemblyIds = new Set([
        p1.assembly!.assemblyId,
        t1.assembly!.assemblyId,
        p2.assembly!.assemblyId,
        t2.assembly!.assemblyId
      ]);
      expect(assemblyIds.size).toBe(4);

      const allInstanceIds = new Set(current.map(b => b.instanceId));
      expect(allInstanceIds.size).toBe(current.length);
    });

    it('2.5. Placement finds available free space without overlapping existing assemblies', () => {
      const p1 = placeStarterBuildAdditively({
        currentBlocks: [],
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter',
        tableWidth: 32,
        tableDepth: 32
      });

      const p2 = placeStarterBuildAdditively({
        currentBlocks: p1.newBlocks,
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter',
        tableWidth: 32,
        tableDepth: 32
      });

      expect(p2.success).toBe(true);

      // Verify no coordinates overlap between p1 added instances and p2 added instances
      p1.addedInstances.forEach(b1 => {
        p2.addedInstances.forEach(b2 => {
          const sameCell = b1.x === b2.x && b1.y === b2.y && (b1.z || 0) === (b2.z || 0);
          expect(sameCell).toBe(false);
        });
      });
    });

    it('2.6. When table has insufficient space, placement fails gracefully without wiping existing blocks', () => {
      // Small 4x4 table
      const p1 = placeStarterBuildAdditively({
        currentBlocks: [],
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter',
        tableWidth: 10,
        tableDepth: 10
      });

      const p2 = placeStarterBuildAdditively({
        currentBlocks: p1.newBlocks,
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter',
        tableWidth: 10,
        tableDepth: 10
      });

      expect(p2.success).toBe(false);
      expect(p2.message).toContain('espacio');
      expect(p2.newBlocks.length).toBe(p1.newBlocks.length); // existing blocks preserved
    });

    it('2.7. Undo/Redo simulates atomic assembly addition without wiping prior builds', () => {
      let historyPast: BlockInstance[][] = [];
      let historyFuture: BlockInstance[][] = [];
      let blocks: BlockInstance[] = [];

      const pushHistory = (state: BlockInstance[]) => {
        historyPast.push(state);
        historyFuture = [];
      };

      // 1. Add train
      pushHistory(blocks);
      const res1 = placeStarterBuildAdditively({ currentBlocks: blocks, templateBlocks: ORBI_MOTION_TRAIN_STARTER_BLOCKS, starterBuildType: 'orbi-train-starter' });
      blocks = res1.newBlocks;

      // 2. Add plane
      pushHistory(blocks);
      const res2 = placeStarterBuildAdditively({ currentBlocks: blocks, templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS, starterBuildType: 'orbi-airplane-starter' });
      blocks = res2.newBlocks;

      expect(blocks.length).toBe(ORBI_MOTION_TRAIN_STARTER_BLOCKS.length + ORBI_AVIATION_PLANE_STARTER_BLOCKS.length);

      // Undo plane
      const prev1 = historyPast.pop()!;
      historyFuture.unshift(blocks);
      blocks = prev1;

      expect(blocks.length).toBe(ORBI_MOTION_TRAIN_STARTER_BLOCKS.length);

      // Undo train
      const prev0 = historyPast.pop()!;
      historyFuture.unshift(blocks);
      blocks = prev0;

      expect(blocks.length).toBe(0);

      // Redo train
      const next0 = historyFuture.shift()!;
      historyPast.push(blocks);
      blocks = next0;

      expect(blocks.length).toBe(ORBI_MOTION_TRAIN_STARTER_BLOCKS.length);
    });

    it('2.8. Legacy projects without assemblyId load and function normally', () => {
      const legacyBlock: BlockInstance = {
        instanceId: 'legacy_1',
        blockDefinitionId: 'block_1x1',
        x: 2,
        y: 2,
        z: 0,
        rotation: 0,
        colorId: 'cyan_bright'
      };

      const res = placeStarterBuildAdditively({
        currentBlocks: [legacyBlock],
        templateBlocks: ORBI_AVIATION_PLANE_STARTER_BLOCKS,
        starterBuildType: 'orbi-airplane-starter'
      });

      expect(res.success).toBe(true);
      expect(res.newBlocks[0].instanceId).toBe('legacy_1');
      expect(res.newBlocks[0].assemblyId).toBeUndefined();
    });
  });

  describe('3. Specialized Templates & Geometry Verification', () => {
    it('3.1. All 10 canonical aviation pieces use specialized geometry templates', () => {
      AVIATION_BLOCKS.forEach(def => {
        expect([
          'CockpitTemplate',
          'FuselageTemplate',
          'WingTemplate',
          'TailFinTemplate',
          'PropellerTemplate',
          'LandingGearTemplate',
          'HelicopterRotorTemplate'
        ]).toContain(def.geometryTemplate);
      });
    });
  });
});
