/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { EDUCATIONAL_PIECES, NUMBER_BLUEPRINTS } from '../features/builder/data/educationalCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { getPlacementProfile, isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { BlockInstance } from '../types';

describe('ORBI EDU NUMBERS - Educational Pieces & 0-9 Blueprint Engine Tests', () => {

  // Test 1: Catalog existence and length validation (14 pieces)
  it('1. should register exactly 14 custom educational pieces in the catalog', () => {
    expect(EDUCATIONAL_PIECES).toHaveLength(14);
  });

  // Test 2: Blueprint existence and length validation (10 blueprints)
  it('2. should register exactly 10 blueprints for numbers 0 to 9', () => {
    expect(NUMBER_BLUEPRINTS).toHaveLength(10);
    const numbersList = NUMBER_BLUEPRINTS.map(b => parseInt(b.id, 10));
    expect(numbersList).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  // Test 3: Blueprint piece placements minimum count
  it('3. should verify that all 10 blueprints have at least 3 piece placements to build the numbers', () => {
    NUMBER_BLUEPRINTS.forEach((blueprint) => {
      expect(blueprint.piecePlacements.length).toBeGreaterThanOrEqual(3);
    });
  });

  // Test 4: Custom ID prefix format validation
  it('4. should verify that all educational pieces have an ID starting with "EDU-"', () => {
    EDUCATIONAL_PIECES.forEach((piece) => {
      expect(piece.id).toMatch(/^EDU-/);
    });
  });

  // Test 5: Educational pieces must use the "tubular" category under ORBI FLOW
  it('5. should verify that all educational pieces are assigned to the "tubular" category', () => {
    EDUCATIONAL_PIECES.forEach((piece) => {
      expect(piece.category).toBe('tubular');
    });
  });

  // Test 6: Blueprint placements grid boundary X verification
  it('6. should verify all blueprint pieces lie within the X boundaries [0, 4] of the 5x7 workspace grid', () => {
    NUMBER_BLUEPRINTS.forEach((blueprint) => {
      blueprint.piecePlacements.forEach((placement) => {
        expect(placement.x).toBeGreaterThanOrEqual(0);
        expect(placement.x).toBeLessThanOrEqual(4);
      });
    });
  });

  // Test 7: Blueprint placements grid boundary Y verification
  it('7. should verify all blueprint pieces lie within the Y boundaries [0, 6] of the 5x7 workspace grid', () => {
    NUMBER_BLUEPRINTS.forEach((blueprint) => {
      blueprint.piecePlacements.forEach((placement) => {
        expect(placement.y).toBeGreaterThanOrEqual(0);
        expect(placement.y).toBeLessThanOrEqual(6);
      });
    });
  });

  // Test 8: Placement profile calculations for Node 1x1 (EDU-N01)
  it('8. should calculate correct 3D footprint, occupied, and attach cells for Node 1x1 (EDU-N01)', () => {
    const profile = getPlacementProfile('EDU-N01', 0);
    expect(profile.dimensions).toEqual({ w: 1, d: 1, h: 1 });
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 0, z: 0 });
    expect(profile.supportCells).toContainEqual({ x: 0, y: 0, z: 0 });
    expect(profile.topAttachCells).toContainEqual({ x: 0, y: 0, z: 1 });
  });

  // Test 9: Placement profile calculations for Short Bar 1x2 (EDU-N02)
  it('9. should calculate correct 3D footprint, occupied, and attach cells for Short Bar 1x2 (EDU-N02)', () => {
    const profile = getPlacementProfile('EDU-N02', 0);
    expect(profile.dimensions).toEqual({ w: 2, d: 1, h: 1 });
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 0, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 0, z: 0 });
    expect(profile.supportCells).toContainEqual({ x: 0, y: 0, z: 0 });
    expect(profile.supportCells).toContainEqual({ x: 1, y: 0, z: 0 });
  });

  // Test 10: Placement profile custom cells for Desfase S 4P (EDU-N09)
  it('10. should compute correct cell occupancy and connector layout for Desfase S 4P (EDU-N09)', () => {
    const profile = getPlacementProfile('EDU-N09', 0);
    expect(profile.dimensions).toEqual({ w: 3, d: 2, h: 1 });
    expect(profile.occupiedCells).toHaveLength(4);
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 1, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 1, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 0, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 2, y: 0, z: 0 });
  });

  // Test 11: Placement profile occupied cells for L-Junction 2x2 (EDU-N05)
  it('11. should compute occupiedCells for L-Junction 2x2 (EDU-N05) matching its asymmetrical shape', () => {
    const profile = getPlacementProfile('EDU-N05', 0);
    expect(profile.dimensions).toEqual({ w: 2, d: 2, h: 1 });
    // Custom cells: (0,0), (0,1), (1,1)
    expect(profile.occupiedCells).toHaveLength(3);
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 0, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 1, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 1, z: 0 });
  });

  // Test 12: Placement profile occupied cells for Diagonal piece (EDU-N07)
  it('12. should calculate correct non-rectangular occupiedCells for diagonal pieces (EDU-N07)', () => {
    const profile = getPlacementProfile('EDU-N07', 0);
    expect(profile.dimensions).toEqual({ w: 2, d: 2, h: 1 });
    // Diagonal custom cells: (0,1), (1,0)
    expect(profile.occupiedCells).toHaveLength(2);
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 1, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 0, z: 0 });
  });

  // Test 13: Rotation of custom-shaped blocks (EDU-N05 at 90 deg)
  it('13. should correctly rotate asymmetrical occupied cells under 90-degree rotations for Esquina L (EDU-N05)', () => {
    const profile = getPlacementProfile('EDU-N05', 90);
    expect(profile.dimensions).toEqual({ w: 2, d: 2, h: 1 });
    // Intrinsic cells: (0,0), (0,1), (1,1) in 2x2x1
    // CORREGIDO (RECOVERY-01): esta prueba esperaba el giro en sentido contrario al que se
    // dibuja. drawnMeshOccupancy.test.ts lo demuestra trazando rayos sobre la malla real.
    // (0,0) -> (1,0,0)
    // (0,1) -> (0,0,0)
    // (1,1) -> (0,1,0)
    expect(profile.occupiedCells).toHaveLength(3);
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 0, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 0, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 1, z: 0 });
  });

  // Test 14: Rotation of custom-shaped curves (EDU-N10 at 180 deg)
  it('14. should correctly transform 3D grid alignment for Curve 3x3 (EDU-N10) at 180 degrees', () => {
    const profile = getPlacementProfile('EDU-N10', 180);
    expect(profile.dimensions).toEqual({ w: 3, d: 3, h: 1 });
    // Intrinsic occupied: (0,0), (0,1), (0,2), (1,0), (2,0)
    // Rotated 180 deg in 3x3: (2,2), (2,1), (2,0), (1,2), (0,2)
    expect(profile.occupiedCells).toContainEqual({ x: 2, y: 2, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 2, y: 1, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 2, y: 0, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 1, y: 2, z: 0 });
    expect(profile.occupiedCells).toContainEqual({ x: 0, y: 2, z: 0 });
  });

  // Test 15: Stacking verification on top of educational piece
  it('15. should validate successful stacking of a block on top of an educational piece top connector stud', () => {
    const placedBlocks: BlockInstance[] = [
      {
        instanceId: 'existing_edu',
        blockDefinitionId: 'EDU-N01', // 1x1 Node
        colorId: 'aton',
        x: 5,
        y: 5,
        z: 0,
        rotation: 0
      }
    ];

    const isValid = isPlacementValid3D(
      'new_block',
      'block_1x1', // standard 1x1 block
      5,
      5,
      1, // z = 1, on top of EDU-N01
      0,
      placedBlocks,
      0,
      0,
      16,
      12
    );

    expect(isValid).toBe(true);
  });

  // Test 16: Collision checking for overlapping custom-shaped educational pieces
  it('16. should reject placement if blocks overlap with the occupied cells of custom educational shapes', () => {
    const placedBlocks: BlockInstance[] = [
      {
        instanceId: 'existing_diagonal',
        blockDefinitionId: 'EDU-N07', // Diagonal 2x2 occupying (0,1) and (1,0)
        colorId: 'termo',
        x: 4,
        y: 4,
        z: 0,
        rotation: 0
      }
    ];

    // Try to place a 1x1 block on (4, 5) which corresponds to diagonal cell (0, 1) relative to origin (4,4)
    const isValidOverlap = isPlacementValid3D(
      'clashing_block',
      'block_1x1',
      4,
      5, // z = 0, directly collides with (4, 5) which is occupied
      0,
      0,
      placedBlocks,
      0,
      0,
      16,
      12
    );

    expect(isValidOverlap).toBe(false);
  });

  // Test 17: Color profile check for blueprint piece placements
  it('17. should verify that every blueprint uses a valid Orbi energy color profile', () => {
    NUMBER_BLUEPRINTS.forEach((blueprint) => {
      expect(blueprint.colorId).toBeDefined();
      expect(typeof blueprint.colorId).toBe('string');
      expect(blueprint.colorId.length).toBeGreaterThan(0);
    });
  });

  // Test 18: Non-destructive local persistence serialization test
  it('18. should verify that custom educational piece definitions are fully serializable and JSON-compatible', () => {
    const serializable = JSON.parse(JSON.stringify(EDUCATIONAL_PIECES));
    expect(serializable).toHaveLength(14);
    expect(serializable[0].id).toBe('EDU-N01');
    expect(serializable[0].educational.occupiedCells).toBeDefined();
  });

  // Test 19: Physical visual profile and metadata validations
  it('19. should verify that all pieces define clear physical visual profiles and bounding templates', () => {
    EDUCATIONAL_PIECES.forEach((piece) => {
      expect(piece.educational).toBeDefined();
      expect(piece.educational.visualProfile).toBeDefined();
      expect(['rounded-prism', 'rounded-junction', 'diagonal-capsule', 'quarter-curve', 'half-arc']).toContain(piece.educational.visualProfile.type);
    });
  });

  // Test 20: Allowed rotation steps safety bounds
  it('20. should verify that all pieces have correctly set rotation steps supporting flat planar rotations', () => {
    EDUCATIONAL_PIECES.forEach((piece) => {
      expect(piece.allowedRotations).toEqual([0, 90, 180, 270]);
      expect(piece.allowedRotationSteps?.z).toEqual([0, 90, 180, 270]);
    });
  });

});
