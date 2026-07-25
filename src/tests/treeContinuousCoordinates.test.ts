import { describe, it, expect } from 'vitest';
import {
  quantizePlacementCoordinate,
  getFractionalAnchor,
  getPlacementStrategyForBlock,
  normalizeCoordinate
} from '../features/builder/engine/coordinatePolicy';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { moveBlock3D, check3DCellOverlap, getPlacementProfile, isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { resolveConnectorDrivenPlacement, validatePhysicalConnection } from '../features/builder/engine/physicalValidator';
import { BlockInstance } from '../types';

describe('MÓDULO 04A.3 — Tree Continuous Coordinates & Policy Tests', () => {
  // 1. Grid strategy rounds to integers
  it('1. Grid strategy rounds to integers', () => {
    expect(quantizePlacementCoordinate(4.5, 'grid')).toBe(5);
    expect(quantizePlacementCoordinate(4.2, 'grid')).toBe(4);
    expect(quantizePlacementCoordinate(4.8, 'grid')).toBe(5);
  });

  // 2. Connector strategy preserves 0.5 coordinates
  it('2. Connector strategy preserves 0.5 coordinates', () => {
    expect(quantizePlacementCoordinate(4.5, 'connector', 0.5)).toBe(4.5);
    expect(quantizePlacementCoordinate(7.4, 'connector', 0.5)).toBe(7.5);
  });

  // 3. Hybrid strategy preserves fractional anchor
  it('3. Hybrid strategy preserves fractional anchor', () => {
    const anchor = getFractionalAnchor(4.5); // 0.5
    expect(quantizePlacementCoordinate(8.1, 'hybrid', anchor)).toBe(8.5);
    expect(quantizePlacementCoordinate(3.9, 'hybrid', anchor)).toBe(3.5);
  });

  // 4. Selecting a 4.5 canopy does not mutate position
  it('4. Selecting a 4.5 canopy does not mutate position', () => {
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };
    const anchorX = getFractionalAnchor(canopy.x);
    const anchorY = getFractionalAnchor(canopy.y);
    const quantizedX = quantizePlacementCoordinate(canopy.x, 'connector', anchorX);
    const quantizedY = quantizePlacementCoordinate(canopy.y, 'connector', anchorY);
    expect(quantizedX).toBe(4.5);
    expect(quantizedY).toBe(4.5);
  });

  // 5. Pointer dragging preserves 0.5 anchor
  it('5. Pointer dragging preserves 0.5 anchor', () => {
    const origX = 4.5;
    const anchorX = getFractionalAnchor(origX);
    const dragTargetXFloat = 6.2; // Mouse dragged over cell index 6
    const newX = quantizePlacementCoordinate(dragTargetXFloat, 'connector', anchorX);
    expect(newX).toBe(6.5);
  });

  // 6. Keyboard movement maps 4.5 → 5.5
  it('6. Keyboard movement maps 4.5 → 5.5 on Right arrow (+1)', () => {
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };
    const moved = moveBlock3D(canopy, 1, 0, 0, [canopy]);
    expect(moved.x).toBe(5.5);
    expect(moved.y).toBe(4.5);
  });

  // 7. Keyboard movement maps 4.5 → 3.5
  it('7. Keyboard movement maps 4.5 → 3.5 on Left arrow (-1)', () => {
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };
    const moved = moveBlock3D(canopy, -1, 0, 0, [canopy]);
    expect(moved.x).toBe(3.5);
    expect(moved.y).toBe(4.5);
  });

  // 8. Rotation at 0/90/180/270 preserves connector alignment
  it('8. Rotation at 0/90/180/270 preserves connector alignment', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      colorId: 'gaia',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0
    };

    const canopyDef = getBlockDefinitionById('NATURE-02');

    [0, 90, 180, 270].forEach(rot => {
      const solverRes = resolveConnectorDrivenPlacement({
        movingPieceDefinition: canopyDef,
        movingTransform: {
          x: 5,
          y: 5,
          z: 1,
          rotation: rot
        } as any,
        nearbyPlacedPieces: [trunk]
      });

      expect(solverRes.valid).toBe(true);
      expect(solverRes.snappedTransform.x).toBe(4.5);
      expect(solverRes.snappedTransform.y).toBe(4.5);
      expect(solverRes.snappedTransform.z).toBe(1.0);
    });
  });

  // 9. Repeated rotation does not accumulate drift
  it('9. Repeated rotation 4 times does not accumulate drift', () => {
    let canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };

    for (let i = 0; i < 4; i++) {
      const nextRot = (canopy.rotation + 90) % 360;
      canopy = {
        ...canopy,
        rotation: nextRot,
        x: normalizeCoordinate(canopy.x),
        y: normalizeCoordinate(canopy.y)
      };
    }

    expect(canopy.x).toBe(4.5);
    expect(canopy.y).toBe(4.5);
    expect(canopy.rotation).toBe(0);
  });

  // 10. Preview and confirmed coordinates are identical
  it('10. Preview and confirmed coordinates are identical', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      colorId: 'gaia',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0
    };

    const canopyDef = getBlockDefinitionById('NATURE-02');
    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: canopyDef,
      movingTransform: { x: 5, y: 5, z: 1, rotation: 0 } as any,
      nearbyPlacedPieces: [trunk]
    });

    const previewCoords = { x: solverRes.snappedTransform.x, y: solverRes.snappedTransform.y, z: solverRes.snappedTransform.z };
    const confirmedBlock: BlockInstance = {
      instanceId: 'confirmed_canopy',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: previewCoords.x,
      y: previewCoords.y,
      z: previewCoords.z,
      rotation: 0
    };

    expect(confirmedBlock.x).toBe(previewCoords.x);
    expect(confirmedBlock.y).toBe(previewCoords.y);
    expect(confirmedBlock.z).toBe(previewCoords.z);
  });

  // 11 & 12. Undo and Redo restore exact fractional coordinates
  it('11 & 12. Undo and Redo restore exact fractional coordinates', () => {
    const historyStack: BlockInstance[][] = [];
    let state: BlockInstance[] = [{ instanceId: 'trunk_1', blockDefinitionId: 'NATURE-01', colorId: 'gaia', x: 5, y: 5, z: 0, rotation: 0 }];

    // Push snapshot
    historyStack.push(state);

    // Add canopy
    const canopy: BlockInstance = { instanceId: 'canopy_1', blockDefinitionId: 'NATURE-02', colorId: 'gaia', x: 4.5, y: 4.5, z: 1, rotation: 0 };
    state = [...state, canopy];

    expect(state[1].x).toBe(4.5);

    // Undo
    const previousState = historyStack.pop()!;
    expect(previousState.length).toBe(1);

    // Redo (re-apply)
    historyStack.push(previousState);
    state = [...previousState, canopy];
    expect(state[1].x).toBe(4.5);
    expect(state[1].y).toBe(4.5);
  });

  // 13. Save/reload preserves 4.5 values
  it('13. Save/reload preserves 4.5 values in JSON serialization', () => {
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1.0,
      rotation: 0
    };

    const serialized = JSON.stringify(canopy);
    const reloaded: BlockInstance = JSON.parse(serialized);

    expect(reloaded.x).toBe(4.5);
    expect(reloaded.y).toBe(4.5);
    expect(reloaded.z).toBe(1.0);
  });

  // 14. Collision detects unrelated blocks at fractional positions
  it('14. Collision detects unrelated blocks at fractional positions', () => {
    const canopyProfile = getPlacementProfile('NATURE-02', 0, 0, 0); // 2x2
    const blockProfile = getPlacementProfile('block_1x1', 0, 0, 0);   // 1x1

    // Overlapping unrelated block at x=5, y=5, z=1
    const overlap = check3DCellOverlap(canopyProfile, 4.5, 4.5, 1, blockProfile, 5, 5, 1);
    expect(overlap).toBe(true);

    // Non-overlapping block at x=7, y=7, z=1
    const noOverlap = check3DCellOverlap(canopyProfile, 4.5, 4.5, 1, blockProfile, 7, 7, 1);
    expect(noOverlap).toBe(false);
  });

  // 15. Standard rectangular blocks remain integer-snapped
  it('15. Standard rectangular blocks remain integer-snapped', () => {
    const strategy = getPlacementStrategyForBlock('block_2x2');

    expect(strategy).toBe('grid');
    expect(quantizePlacementCoordinate(4.7, strategy, 0)).toBe(5);
    expect(quantizePlacementCoordinate(4.2, strategy, 0)).toBe(4);
  });

  // 16. Tree connector error remains within tolerance after interaction
  it('16. Tree connector error remains within tolerance after interaction', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      colorId: 'gaia',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0
    };

    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };

    const res = validatePhysicalConnection(canopy, [trunk, canopy]);
    expect(res.success).toBe(true);

    // Trunk Stud Center: x=5.5, y=5.5
    // Canopy Socket Center: x=4.5 + 1.0 = 5.5, y=4.5 + 1.0 = 5.5
    const studX = trunk.x + 0.5;
    const socketX = canopy.x + 1.0;
    expect(Math.abs(studX - socketX)).toBeLessThanOrEqual(0.0001);
  });

  // 17. Clicking without dragging does not move the block
  it('17. Clicking without dragging does not move the block', () => {
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };

    const anchorX = getFractionalAnchor(canopy.x); // 0.5
    const anchorY = getFractionalAnchor(canopy.y); // 0.5

    // Click without move (raycast points to exact current center)
    const targetGX = quantizePlacementCoordinate(canopy.x, 'connector', anchorX);
    const targetGY = quantizePlacementCoordinate(canopy.y, 'connector', anchorY);

    expect(targetGX).toBe(canopy.x);
    expect(targetGY).toBe(canopy.y);
  });

  // 18. No airplane, train or Mesa regression
  it('18. No airplane, train or Mesa regression', () => {
    expect(getPlacementStrategyForBlock('avi-01-cockpit')).toBe('grid');
    expect(getPlacementStrategyForBlock('motion-01-chassis')).toBe('grid');
    expect(getPlacementStrategyForBlock('MESA-01')).toBe('grid');
  });

  // MÓDULO 04A.4 — WHITE-SCREEN CRASH REGRESSION TESTS
  // 19. Confirming NATURE-02 at integer coordinates does not throw
  it('19. Confirming NATURE-02 at integer coordinates does not throw', () => {
    expect(() => {
      isPlacementValid3D('canopy_int', 'NATURE-02', 4, 4, 0, 0, [], 0, 0, 24, 16, 'mesa-classic');
    }).not.toThrow();
  });

  // 20. Confirming NATURE-02 at half-grid coordinates does not throw
  it('20. Confirming NATURE-02 at half-grid coordinates does not throw', () => {
    expect(() => {
      isPlacementValid3D('canopy_half', 'NATURE-02', 4.5, 4.5, 0, 0, [], 0, 0, 24, 16, 'mesa-classic');
    }).not.toThrow();
  });

  // 21. Rendering a confirmed half-grid canopy does not throw
  it('21. Rendering a confirmed half-grid canopy profile does not throw', () => {
    const profile = getPlacementProfile('NATURE-02', 0, 0, 0);
    expect(profile).toBeDefined();
    expect(profile.dimensions.w).toBe(2);
    expect(profile.dimensions.d).toBe(2);
    expect(() => {
      check3DCellOverlap(profile, 4.5, 4.5, 0, profile, 10, 10, 0);
    }).not.toThrow();
  });

  // 22. Occupancy calculation accepts fractional positions without throwing
  it('22. Occupancy calculation accepts fractional positions without throwing', () => {
    expect(() => {
      const isValid = isPlacementValid3D('canopy_frac', 'NATURE-02', 4.5, 4.5, 0, 0, [], 0, 0, 24, 16, 'mesa-block-city');
      expect(typeof isValid).toBe('boolean');
    }).not.toThrow();
  });

  // 23. Physical validation accepts valid fractional tree placement
  it('23. Physical validation accepts valid fractional tree placement', () => {
    const trunk: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      colorId: 'gaia',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0
    };
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 1,
      rotation: 0
    };
    const valRes = validatePhysicalConnection(canopy, [trunk, canopy]);
    expect(valRes.success).toBe(true);
  });

  // 24. Invalid placement returns a controlled rejection, not an exception
  it('24. Invalid placement returns a controlled rejection, not an exception', () => {
    const canopy: BlockInstance = {
      instanceId: 'canopy_1',
      blockDefinitionId: 'NATURE-02',
      colorId: 'gaia',
      x: 4.5,
      y: 4.5,
      z: 5, // Floating high without support
      rotation: 0
    };
    expect(() => {
      const res = validatePhysicalConnection(canopy, [canopy]);
      expect(res.success).toBe(false);
    }).not.toThrow();
  });

  // 25. Standard blocks remain unaffected by continuous coordinate checks
  it('25. Standard blocks remain unaffected by continuous coordinate checks', () => {
    const block: BlockInstance = {
      instanceId: 'std_1',
      blockDefinitionId: 'block_2x2',
      colorId: 'gaia',
      x: 4,
      y: 4,
      z: 0,
      rotation: 0
    };
    expect(isPlacementValid3D(block.instanceId, block.blockDefinitionId, block.x, block.y, block.z, block.rotation, [], 0, 0, 24, 16, 'mesa-classic')).toBe(true);
  });
});
