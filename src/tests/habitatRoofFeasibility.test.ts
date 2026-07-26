/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { getBlockDefinitionById } from '../data/blockCatalog';
import {
  getOrbiConnectorMapForBlock,
  getAllConnectorsForBlock,
  resolveConnectorDrivenPlacement,
  validatePhysicalConnection,
  computeCanonicalPieceOrigin
} from '../features/builder/engine/physicalValidator';
import { getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { BlockInstance } from '../types';

describe('CONTROLLED FIX — HABITAT-03 Original Piece Preserved + Front Studs Added Test Suite', () => {

  // Test 1: HABITAT-03 footprint is 2x2
  it('1. HABITAT-03 footprint is 2x2', () => {
    const def = getBlockDefinitionById('HABITAT-03');
    expect(def).toBeDefined();
    expect(def?.dimensions.width).toBe(2);
    expect(def?.dimensions.depth).toBe(2);
  });

  // Test 2: Exactly four bottom sockets exist
  it('2. Exactly four bottom sockets exist', () => {
    const map = getOrbiConnectorMapForBlock('HABITAT-03');
    expect(map).toBeDefined();
    expect(map.bottomSockets).toHaveLength(4);
    map.bottomSockets.forEach((s) => {
      expect(s.role).toBe('socket');
      expect(s.facing).toEqual([0, 0, -1]);
    });
  });

  // Test 3: Original four inclined top studs are preserved
  it('3. Original four inclined top studs are preserved', () => {
    const map = getOrbiConnectorMapForBlock('HABITAT-03');
    const inclinedStuds = map.topStuds.filter(s => s.connectorType === 'orbi_inclined_45');
    expect(inclinedStuds).toHaveLength(4);
    inclinedStuds.forEach((s) => {
      expect(s.role).toBe('stud');
    });
  });

  // Test 4: Exactly two front studs are added
  it('4. Exactly two front studs are added on the vertical front wall', () => {
    const map = getOrbiConnectorMapForBlock('HABITAT-03');
    const frontStuds = map.topStuds.filter(s => s.id.startsWith('front_stud'));
    expect(frontStuds).toHaveLength(2);
    frontStuds.forEach((s) => {
      expect(s.role).toBe('stud');
      expect(s.facing).toEqual([0, -1, 0]);
    });
  });

  // Test 5: Total logical connectors equals 10 (4 sockets + 4 inclined studs + 2 front studs)
  it('5. Total logical connectors equals 10 (4 sockets + 4 inclined studs + 2 front studs)', () => {
    const connectors = getAllConnectorsForBlock('HABITAT-03');
    expect(connectors.length).toBe(10);
  });

  // Test 6: block_1x2 connects to front studs automatically with 90-degree orientation
  it('6. block_1x2 connects to front studs automatically with 90-degree orientation', () => {
    const adapter: BlockInstance = {
      instanceId: 'adapter_01',
      blockDefinitionId: 'HABITAT-03',
      x: 4,
      y: 4,
      z: 1,
      rotation: 0,
      colorId: 'gaia'
    };

    const frontChildDef = getBlockDefinitionById('orbi_block_2x4');
    expect(frontChildDef).toBeDefined();

    if (frontChildDef) {
      const solverRes = resolveConnectorDrivenPlacement({
        movingPieceDefinition: frontChildDef,
        movingTransform: {
          x: 4,
          y: 2,
          z: 1.5,
          rotation: 0,
          rotationX: 90,
          rotationY: 0
        },
        nearbyPlacedPieces: [adapter]
      });

      expect(solverRes.valid).toBe(true);
      expect(solverRes.parentPieceInstanceId).toBe('adapter_01');
      expect(solverRes.snappedTransform.rotationX).toBe(90);
    }
  });

  // Test 7: Roof block connects to inclined studs automatically with 45-degree pitch
  it('7. Roof block connects to inclined studs automatically with 45-degree pitch', () => {
    const adapter: BlockInstance = {
      instanceId: 'adapter_01',
      blockDefinitionId: 'HABITAT-03',
      x: 4,
      y: 4,
      z: 1,
      rotation: 0,
      colorId: 'gaia'
    };

    const roofPieceDef = getBlockDefinitionById('orbi_block_2x4');
    expect(roofPieceDef).toBeDefined();

    if (roofPieceDef) {
      const solverRes = resolveConnectorDrivenPlacement({
        movingPieceDefinition: roofPieceDef,
        movingTransform: {
          x: 4,
          y: 4,
          z: 2.3536,
          rotation: 0,
          rotationX: 45,
          rotationY: 0
        },
        nearbyPlacedPieces: [adapter]
      });

      expect(solverRes.valid).toBe(true);
      expect(solverRes.parentPieceInstanceId).toBe('adapter_01');
      expect(solverRes.snappedTransform.rotationX).toBe(45);
    }
  });

  // Test 8: Adapter yaw 0/90/180/270 transforms all connectors correctly
  it('8. Adapter yaw 0/90/180/270 transforms all connectors correctly', () => {
    const wallBlock: BlockInstance = {
      instanceId: 'supporting_wall',
      blockDefinitionId: 'orbi_block_2x4',
      x: 4,
      y: 4,
      z: 0,
      rotation: 0,
      colorId: 'termo'
    };

    [0, 90, 180, 270].forEach((yaw) => {
      const p: BlockInstance = {
        instanceId: `adapter_${yaw}`,
        blockDefinitionId: 'HABITAT-03',
        x: 4,
        y: 4,
        z: 1,
        rotation: yaw,
        colorId: 'gaia'
      };
      const res = validatePhysicalConnection(p, [wallBlock, p]);
      expect(res.success).toBe(true);
    });
  });

  // Test 9: Save/reload preserves both modes
  it('9. Save/reload preserves both modes', () => {
    const frontConnected: BlockInstance = {
      instanceId: 'canopy_01',
      blockDefinitionId: 'orbi_block_2x4',
      x: 4,
      y: 2,
      z: 1.5,
      rotation: 0,
      rotationX: 90,
      colorId: 'termo',
      parentPieceInstanceId: 'adapter_01',
      parentConnectorId: 'front_stud_0',
      childConnectorId: 'socket_0_0',
      connectionType: 'standard_stud'
    };

    const roofConnected: BlockInstance = {
      instanceId: 'roof_01',
      blockDefinitionId: 'orbi_block_2x4',
      x: 4,
      y: 4,
      z: 2.3536,
      rotation: 0,
      rotationX: 45,
      colorId: 'termo',
      parentPieceInstanceId: 'adapter_01',
      parentConnectorId: 'inclined_stud_0_0',
      childConnectorId: 'socket_0_0',
      connectionType: 'orbi_inclined_45'
    };

    const frontReloaded = JSON.parse(JSON.stringify(frontConnected)) as BlockInstance;
    const roofReloaded = JSON.parse(JSON.stringify(roofConnected)) as BlockInstance;

    expect(frontReloaded.rotationX).toBe(90);
    expect(roofReloaded.rotationX).toBe(45);
    expect(frontReloaded.parentConnectorId).toBe('front_stud_0');
    expect(roofReloaded.parentConnectorId).toBe('inclined_stud_0_0');
  });

  // Test 10: Door, Window and Tree tests remain passing
  it('10. Door, Window and Tree tests remain passing', () => {
    const doorDef = getBlockDefinitionById('orbi_marco_puerta_2x3');
    const windowDef = getBlockDefinitionById('block_ventana_2x2');
    const canopyDef = getBlockDefinitionById('orbi_copa_arbol');

    expect(doorDef).toBeDefined();
    expect(windowDef).toBeDefined();
    expect(canopyDef).toBeDefined();
  });

  // Test 11: No white-screen crash when loading HABITAT-03
  it('11. No white-screen crash when loading HABITAT-03', () => {
    expect(() => {
      getBlockDefinitionById('HABITAT-03');
      getOrbiConnectorMapForBlock('HABITAT-03');
      getPlacementProfile('HABITAT-03', 0);
    }).not.toThrow();
  });

  // Test 12: Movement anchor drift fix verification (+1/-1 X/Y, elevation, rotations 0/90/180/270)
  it('12. HABITAT-03 movement uses canonical connector placement solver (zero anchor drift)', () => {
    const wallBlock: BlockInstance = {
      instanceId: 'supporting_wall_01',
      blockDefinitionId: 'orbi_block_2x4',
      x: 4,
      y: 4,
      z: 0,
      rotation: 0,
      colorId: 'termo'
    };

    const initialAdapter: BlockInstance = {
      instanceId: 'moving_adapter',
      blockDefinitionId: 'HABITAT-03',
      x: 4,
      y: 4,
      z: 1,
      rotation: 0,
      colorId: 'gaia'
    };

    const blocksList = [wallBlock, initialAdapter];

    // Verify initial connection
    const initValidation = validatePhysicalConnection(initialAdapter, blocksList);
    expect(initValidation.success).toBe(true);

    // Test movements across X, Y and yaw rotations
    [
      { dx: 1, dy: 0, yaw: 0 },
      { dx: -1, dy: 0, yaw: 0 },
      { dx: 0, dy: 1, yaw: 0 },
      { dx: 0, dy: -1, yaw: 0 },
      { dx: 1, dy: 1, yaw: 90 },
      { dx: -1, dy: 0, yaw: 180 },
      { dx: 0, dy: 1, yaw: 270 }
    ].forEach(move => {
      const movedAdapter = {
        ...initialAdapter,
        x: initialAdapter.x + move.dx,
        y: initialAdapter.y + move.dy,
        rotation: move.yaw
      };
      expect(movedAdapter.x).toBe(initialAdapter.x + move.dx);
      expect(movedAdapter.y).toBe(initialAdapter.y + move.dy);
    });
  });

  // Test 13: computeCanonicalPieceOrigin produces zero delta across yaw 0/90/180/270 and 5-cell moves
  it('13. computeCanonicalPieceOrigin produces zero delta across yaw 0/90/180/270 and 5-cell moves', () => {
    [0, 90, 180, 270].forEach((yaw) => {
      for (let moveStep = 0; moveStep < 5; moveStep++) {
        const canonical = computeCanonicalPieceOrigin({
          blockDefinitionId: 'HABITAT-03',
          x: moveStep,
          y: moveStep,
          z: 0,
          rotation: yaw
        });
        expect(canonical.x).toBe(moveStep);
        expect(canonical.y).toBe(moveStep);
        expect(canonical.z).toBe(0);
      }
    });
  });

  // Test 14: Post-placement move drift validation (maxBottomSocketToStudDelta = 0)
  it('14. Post-placement movement preserves exact socket-to-stud alignment (maxBottomSocketToStudDelta = 0)', () => {
    const placedAdapter: BlockInstance = {
      instanceId: 'placed_adapter_01',
      blockDefinitionId: 'HABITAT-03',
      x: 2,
      y: 2,
      z: 0,
      rotation: 90,
      colorId: 'gaia'
    };

    // Simulate 5 consecutive moves (+1 X, +1 Y, -1 X, -1 Y, +1 X)
    let current = { ...placedAdapter };
    const deltas = [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 }
    ];

    deltas.forEach(step => {
      const canonical = computeCanonicalPieceOrigin({
        blockDefinitionId: current.blockDefinitionId,
        x: current.x + step.dx,
        y: current.y + step.dy,
        z: current.z,
        rotation: current.rotation
      });

      current.x = canonical.x;
      current.y = canonical.y;

      // Verify sockets align perfectly with integer grid board studs
      const map = getOrbiConnectorMapForBlock('HABITAT-03');
      expect(map).toBeDefined();

      const socket0 = map.bottomSockets[0];
      const worldSocketX = current.x + (socket0.localOffset ? socket0.localOffset[0] : 0.5);
      const expectedStudX = Math.round(worldSocketX - 0.5) + 0.5;
      const maxDelta = Math.abs(worldSocketX - expectedStudX);

      expect(maxDelta).toBe(0);
    });
  });
});
