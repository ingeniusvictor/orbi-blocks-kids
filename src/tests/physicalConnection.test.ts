/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../features/builder/data/motionStarterKit';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { BlockInstance } from '../types';
import {
  getOrbiConnectorMapForBlock,
  validatePhysicalConnection,
  validatePhysicalAssemblyIntegrity
} from '../features/builder/engine/physicalValidator';

describe('MASTER PHYSICAL-FIT-01 — CONNECTOR MAP CERTIFICATION & PHYSICAL VALIDATION', () => {

  describe('1. Connector Map Declarations & Bounding Box Independence', () => {
    it('1.1. All 10 aviation pieces have a certified explicit OrbiConnectorMap (no fallback)', () => {
      const aviationIds = [
        'avi-01-small-plane-cockpit',
        'avi-02-fuselage-short',
        'avi-03-fuselage-long',
        'avi-04-wing-straight',
        'avi-05-wing-curved',
        'avi-06-vertical-tail',
        'avi-07-propeller-front',
        'avi-08-landing-gear',
        'avi-09-heli-cockpit',
        'avi-10-heli-rotor'
      ];

      aviationIds.forEach(id => {
        const map = getOrbiConnectorMapForBlock(id);
        expect(map).toBeDefined();
        // Sockets or studs must be declared explicitly
        expect(map.bottomSockets.length + map.topStuds.length).toBeGreaterThan(0);
        expect(map.supportSurfaces.length).toBeGreaterThan(0);
      });
    });

    it('1.2. All train chassis and body components have a certified explicit OrbiConnectorMap', () => {
      const trainIds = [
        'motion-01-chassis-2x4',
        'motion-03-locomotive-chassis-2x4',
        'motion-04-front-curved-2x2',
        'motion-05-boiler-curved-2x2',
        'motion-06-train-cab-2x2',
        'motion-07-rounded-roof-2x2',
        'motion-08-chimney-1x1',
        'motion-09-steam-dome-1x1',
        'motion-12-open-wagon-2x4'
      ];

      trainIds.forEach(id => {
        const map = getOrbiConnectorMapForBlock(id);
        expect(map).toBeDefined();
        expect(map.bottomSockets.length + map.topStuds.length).toBeGreaterThan(0);
      });
    });

    it('1.3. Tree trunk and foliage (Nature blocks) have a certified explicit OrbiConnectorMap', () => {
      const trunkMap = getOrbiConnectorMapForBlock('NATURE-01');
      expect(trunkMap).toBeDefined();
      expect(trunkMap.bottomSockets).toHaveLength(1);
      expect(trunkMap.topStuds).toHaveLength(1);

      const foliageMap = getOrbiConnectorMapForBlock('NATURE-02');
      expect(foliageMap).toBeDefined();
      expect(foliageMap.bottomSockets.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('2. Physical Connection & Alignment Verification', () => {
    it('2.1. Blocks placed on ground (z=0) are physically valid by default', () => {
      const testBlock: BlockInstance = {
        instanceId: 'test_ground_1',
        blockDefinitionId: 'block_1x1',
        x: 3,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'hydro'
      };

      const res = validatePhysicalConnection(testBlock, [testBlock]);
      expect(res.success).toBe(true);
      expect(res.message).toContain('Connected to baseplate');
    });

    it('2.2. A stacked block (z > 0) with a perfectly aligned support underneath is physically supported', () => {
      const baseBlock: BlockInstance = {
        instanceId: 'base_1',
        blockDefinitionId: 'block_1x1',
        x: 3,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'hydro'
      };

      const topBlock: BlockInstance = {
        instanceId: 'top_1',
        blockDefinitionId: 'block_1x1',
        x: 3,
        y: 4,
        z: 1,
        rotation: 0,
        colorId: 'foton'
      };

      const res = validatePhysicalConnection(topBlock, [baseBlock, topBlock]);
      expect(res.success).toBe(true);
      expect(res.message).toContain('Physically supported');
      expect(res.connectedPoints).toBeDefined();
      expect(res.connectedPoints!.length).toBe(1);
    });

    it('2.3. A stacked block (z > 0) with mismatched/misaligned coordinates is marked as floating/invalid', () => {
      const baseBlock: BlockInstance = {
        instanceId: 'base_1',
        blockDefinitionId: 'block_1x1',
        x: 3,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'hydro'
      };

      const floatingBlock: BlockInstance = {
        instanceId: 'floating_1',
        blockDefinitionId: 'block_1x1',
        x: 5, // Misaligned horizontally
        y: 4,
        z: 1,
        rotation: 0,
        colorId: 'foton'
      };

      const res = validatePhysicalConnection(floatingBlock, [baseBlock, floatingBlock]);
      expect(res.success).toBe(false);
      expect(res.message).toContain('Floating piece');
    });
  });

  describe('3. Physical Assembly Integrity Certification', () => {
    it('3.1. Certified Airplane starter build contains no floating pieces and passes full assembly integrity', () => {
      const result = validatePhysicalAssemblyIntegrity(ORBI_AVIATION_PLANE_STARTER_BLOCKS);
      if (!result.success) {
        console.log('Airplane Invalid Blocks:', JSON.stringify(result.invalidBlocks, null, 2));
      }
      expect(result.success).toBe(true);
      expect(result.invalidBlocks).toHaveLength(0);
    });

    it('3.2. Certified Train starter build contains no floating pieces and passes full assembly integrity', () => {
      const result = validatePhysicalAssemblyIntegrity(ORBI_MOTION_TRAIN_STARTER_BLOCKS);
      expect(result.success).toBe(true);
      expect(result.invalidBlocks).toHaveLength(0);
    });

    it('3.3. Certified modular Tree assembly (Trunk & Canopy) is physically realizable', () => {
      const trunk: BlockInstance = {
        instanceId: 'tree_trunk_1',
        blockDefinitionId: 'NATURE-01',
        x: 5,
        y: 5,
        z: 0,
        rotation: 0,
        colorId: 'hydro'
      };

      const canopy: BlockInstance = {
        instanceId: 'tree_canopy_1',
        blockDefinitionId: 'NATURE-02',
        x: 4.5,
        y: 4.5,
        z: 1,
        rotation: 0,
        colorId: 'gaia'
      };

      const blocks = [trunk, canopy];
      const result = validatePhysicalAssemblyIntegrity(blocks);
      expect(result.success).toBe(true);
      expect(result.invalidBlocks).toHaveLength(0);
    });
  });

});
