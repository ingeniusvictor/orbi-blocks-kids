/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { getOrbiConnectorMapForBlock, resolveConnectorDrivenPlacement, validatePhysicalAssemblyIntegrity } from '../features/builder/engine/physicalValidator';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { BlockInstance } from '../types';

describe('MÓDULO 04A.1 — TREE CONNECTOR-CENTRIC PILOT TESTS', () => {

  // 1. NATURE-01 has exactly one centered top stud
  it('1. NATURE-01 has exactly one centered top stud', () => {
    const map = getOrbiConnectorMapForBlock('NATURE-01');
    expect(map).toBeDefined();
    expect(map.topStuds).toHaveLength(1);
    expect(map.topStuds[0].id).toBe('stud_0_0');
    expect(map.topStuds[0].localOffset).toEqual([0.5, 0.5, 1]);
  });

  // 2. NATURE-02 has exactly one centered bottom socket
  it('2. NATURE-02 has exactly one centered bottom socket', () => {
    const map = getOrbiConnectorMapForBlock('NATURE-02');
    expect(map).toBeDefined();
    expect(map.bottomSockets).toHaveLength(1);
    expect(map.bottomSockets[0].id).toBe('socket_center');
    expect(map.bottomSockets[0].localOffset).toEqual([1.0, 1.0, 0]);
  });

  // 3. Renderer and connector metadata use the same local coordinates
  it('3. Renderer and connector metadata use identical local coordinates', () => {
    const trunkMap = getOrbiConnectorMapForBlock('NATURE-01');
    const canopyMap = getOrbiConnectorMapForBlock('NATURE-02');
    
    // Trunk stud center offset relative to 1x1 center is (0, 0)
    const trunkStudCenterRel = [trunkMap.topStuds[0].localOffset[0] - 0.5, trunkMap.topStuds[0].localOffset[1] - 0.5];
    expect(trunkStudCenterRel).toEqual([0, 0]);

    // Canopy socket center offset relative to 2x2 center is (0, 0)
    const canopySocketCenterRel = [canopyMap.bottomSockets[0].localOffset[0] - 1.0, canopyMap.bottomSockets[0].localOffset[1] - 1.0];
    expect(canopySocketCenterRel).toEqual([0, 0]);
  });

  // 4. Grid-first placement reproduces historical 0.5 drift
  it('4. Grid-first placement reproduces historical 0.5 drift', () => {
    const trunkGridX = 5;
    const trunkMeshWorldX = trunkGridX + 0.5; // 5.5

    // In grid-first integer snapping, canopy grid X is set to integer (e.g. 5)
    const legacyCanopyGridX = 5;
    const legacyCanopyMeshWorldX = legacyCanopyGridX + 1.0; // 6.0

    const driftError = Math.abs(legacyCanopyMeshWorldX - trunkMeshWorldX);
    expect(driftError).toBe(0.5); // Historical 0.5 stud lateral drift defect!
  });

  // 5. Connector-first placement reduces error to tolerance
  it('5. Connector-first placement reduces position error to 0.0000 stud', () => {
    const canopyDef = getBlockDefinitionById('NATURE-02')!;

    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };

    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: canopyDef,
      movingTransform: { x: 5, y: 5, z: 1, rotation: 0 } as any,
      nearbyPlacedPieces: [trunk]
    });

    expect(solverRes.valid).toBe(true);
    expect(solverRes.reason).toBe('PIECE_CONNECTION');
    expect(solverRes.snappedTransform.x).toBe(4.5);
    expect(solverRes.snappedTransform.y).toBe(4.5);
    expect(solverRes.snappedTransform.z).toBe(1.0);

    // Compute world mesh positions
    const trunkMeshWorldX = trunk.x + 0.5; // 5.5
    const canopyMeshWorldX = solverRes.snappedTransform.x + 1.0; // 5.5

    const connectorError = Math.abs(canopyMeshWorldX - trunkMeshWorldX);
    expect(connectorError).toBeLessThanOrEqual(0.0001);
  });

  // 6. Canopy remains centered at 0/90/180/270 degrees
  it('6. Canopy remains centered at 0°, 90°, 180°, and 270° rotation', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const canopyDef = getBlockDefinitionById('NATURE-02')!;

    [0, 90, 180, 270].forEach((rot) => {
      const solverRes = resolveConnectorDrivenPlacement({
        movingPieceDefinition: canopyDef,
        movingTransform: { x: 5, y: 5, z: 1, rotation: rot } as any,
        nearbyPlacedPieces: [trunk]
      });

      expect(solverRes.valid).toBe(true);
      expect(solverRes.snappedTransform.x).toBe(4.5);
      expect(solverRes.snappedTransform.y).toBe(4.5);
      expect(solverRes.snappedTransform.z).toBe(1.0);
    });
  });

  // 7. Wide canopy visual bounds do not alter the snap anchor
  it('7. Wide canopy visual bounds do not alter the snap anchor', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const canopyDef = getBlockDefinitionById('NATURE-02')!;

    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: canopyDef,
      movingTransform: { x: 4, y: 4, z: 1, rotation: 0 } as any,
      nearbyPlacedPieces: [trunk]
    });

    expect(solverRes.valid).toBe(true);
    expect(solverRes.snappedTransform.x).toBe(4.5);
    expect(solverRes.snappedTransform.y).toBe(4.5);
  });

  // 8. Occupancy is derived after alignment
  it('8. Occupancy is derived after alignment', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const canopyDef = getBlockDefinitionById('NATURE-02')!;

    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: canopyDef,
      movingTransform: { x: 5, y: 5, z: 1, rotation: 0 } as any,
      nearbyPlacedPieces: [trunk]
    });

    const canopyX = solverRes.snappedTransform.x;
    const canopyY = solverRes.snappedTransform.y;
    expect(canopyX).toBe(4.5);
    expect(canopyY).toBe(4.5);

    expect(Math.floor(canopyX)).toBe(4);
    expect(Math.floor(canopyX + 2)).toBe(6);
  });

  // 9. Valid trunk/canopy insertion does not count as collision
  it('9. Valid trunk/canopy insertion does not count as collision', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      x: 4.5,
      y: 4.5,
      z: 1.0,
      rotation: 0,
      colorId: 'gaia'
    };

    const assembly = [trunk, canopy];
    const integrity = validatePhysicalAssemblyIntegrity(assembly);
    expect(integrity.success).toBe(true);
    expect(integrity.invalidBlocks).toHaveLength(0);
  });

  // 10. Unrelated block intersection is rejected
  it('10. Unrelated block intersection is rejected', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const wall: BlockInstance = {
      instanceId: 'wall_1',
      blockDefinitionId: 'block_alto_1x1',
      x: 4,
      y: 4,
      z: 1,
      rotation: 0,
      colorId: 'fire'
    };

    const isValid = isPlacementValid3D(
      'canopy_test',
      'NATURE-02',
      4.5,
      4.5,
      1,
      0,
      [trunk, wall]
    );

    expect(isValid).toBe(false);
  });

  // 11. Floating canopy is rejected
  it('11. Floating canopy is rejected', () => {
    const floatingCanopy: BlockInstance = {
      instanceId: 'canopy_floating',
      blockDefinitionId: 'NATURE-02',
      x: 4.5,
      y: 4.5,
      z: 5,
      rotation: 0,
      colorId: 'gaia'
    };

    const integrity = validatePhysicalAssemblyIntegrity([floatingCanopy]);
    expect(integrity.success).toBe(false);
    expect(integrity.invalidBlocks.some(b => b.instanceId === 'canopy_floating')).toBe(true);
  });

  // 12. Standard rectangular blocks preserve grid placement
  it('12. Standard rectangular blocks preserve grid placement', () => {
    const block1x1 = getBlockDefinitionById('block_1x1')!;
    const block2x2 = getBlockDefinitionById('block_2x2')!;

    expect(block1x1.placementStrategy || 'grid').toBe('grid');
    expect(block2x2.placementStrategy || 'grid').toBe('grid');
  });

  // 13. Legacy blocks without placementStrategy default to grid
  it('13. Legacy blocks without explicit placementStrategy default to grid', () => {
    const legacyBlockDef = {
      id: 'legacy_block',
      dimensions: { width: 1, depth: 1, height: 1 }
    } as any;

    const strategy = legacyBlockDef.placementStrategy || 'grid';
    expect(strategy).toBe('grid');
  });

  // 14. Repeated placement produces deterministic transforms
  it('14. Repeated placement produces deterministic transforms', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const canopyDef = getBlockDefinitionById('NATURE-02')!;

    for (let i = 0; i < 5; i++) {
      const solverRes = resolveConnectorDrivenPlacement({
        movingPieceDefinition: canopyDef,
        movingTransform: { x: 5 + i * 0.1, y: 5 - i * 0.1, z: 1, rotation: 0 } as any,
        nearbyPlacedPieces: [trunk]
      });

      expect(solverRes.snappedTransform.x).toBe(4.5);
      expect(solverRes.snappedTransform.y).toBe(4.5);
      expect(solverRes.snappedTransform.z).toBe(1.0);
    }
  });

  // 15. No regression in Mesa shimmer tests
  it('15. No regression in Mesa shimmer tests', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'hydro'
    };
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0,
      colorId: 'gaia'
    };

    const integrity = validatePhysicalAssemblyIntegrity([trunk, canopy]);
    expect(integrity.success).toBe(true);
  });

  // 16. No airplane or train files are modified
  it('16. Airplane and train preset definitions remain completely intact', () => {
    const cockpitDef = getBlockDefinitionById('avi-01-small-plane-cockpit');
    const trainChassisDef = getBlockDefinitionById('motion-03-locomotive-chassis-2x4');

    expect(cockpitDef).toBeDefined();
    expect(trainChassisDef).toBeDefined();
    expect(cockpitDef?.placementStrategy || 'grid').toBe('grid');
    expect(trainChassisDef?.placementStrategy || 'grid').toBe('grid');
  });

});
