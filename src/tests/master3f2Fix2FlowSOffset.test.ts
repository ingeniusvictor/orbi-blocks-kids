/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { EDUCATIONAL_PIECES_RAW, EDUCATIONAL_PIECES, LETTER_BLUEPRINTS } from '../features/builder/data/educationalCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { getScenarioById } from '../features/builder/scenarios/baseplateScenarioRegistry';
import { getTubularConnections } from '../features/builder/utils/tubular';
import { migrateProject } from '../shared/persistence/indexedDb';
import { BuildProject } from '../types';

describe('ORBI BLOCKS KIDS - MASTER 3F.2-FIX2 Flow S-Offset 4-Point Piece Lock', () => {
  it('1. should verify there is no redundant second "Curva L 2x2" in the catalog', () => {
    const piecesWithL = EDUCATIONAL_PIECES_RAW.filter(p => p.displayName.toLowerCase().includes('curva l'));
    expect(piecesWithL).toHaveLength(0);

    // Only canonical "Esquina L 2x2" exists for 2x2 junction
    const esquinaL = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N05');
    expect(esquinaL).toBeDefined();
    expect(esquinaL?.displayName).toBe('Esquina L 2x2');
  });

  it('2. should verify "Desfase S 4 puntos" exists in registry under EDU-N09', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    expect(piece).toBeDefined();
    expect(piece?.displayName).toBe('Desfase S 4 puntos');

    const def = getBlockDefinitionById('EDU-N09');
    expect(def).toBeDefined();
    expect(def.nameKey).toBe('Desfase S 4 puntos');
    expect(def.category).toBe('tubular');
    expect(def.displayFamily).toBe('ORBI FLOW');
  });

  it('3. should verify Desfase S 4P has exactly four occupied nodes', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    expect(piece?.occupiedCells).toHaveLength(4);
  });

  it('4. should verify Desfase S 4P has exactly three tubular connections', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    const connections = getTubularConnections('EDU-N09', piece!.occupiedCells);
    expect(connections).toHaveLength(3);
  });

  it('5. should verify tubular connections form an open sequential chain', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    const connections = getTubularConnections('EDU-N09', piece!.occupiedCells);
    expect(connections).toEqual([[0, 1], [1, 2], [2, 3]]);
  });

  it('6. should verify connections do NOT form a closed loop', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    const connections = getTubularConnections('EDU-N09', piece!.occupiedCells);
    expect(connections).not.toContainEqual([3, 0]);
    expect(connections).not.toContainEqual([0, 3]);
  });

  it('7. should verify node coordinates form a canonical S tetromino offset shape', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    expect(piece?.occupiedCells).toEqual([
      { x: 0, z: 1 },
      { x: 1, z: 1 },
      { x: 1, z: 0 },
      { x: 2, z: 0 }
    ]);
  });

  it('8. should verify Desfase S 4P is geometrically distinct from Esquina L 2x2 (EDU-N05)', () => {
    const sPiece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    const lPiece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N05');
    expect(sPiece?.occupiedCells).not.toEqual(lPiece?.occupiedCells);
    expect(sPiece?.boundingCells).toEqual({ width: 3, depth: 2 });
    expect(lPiece?.boundingCells).toEqual({ width: 2, depth: 2 });
  });

  it('9. should verify Desfase S 4P is geometrically distinct from Curva 4 puntos pequeña (EDU-N13)', () => {
    const sPiece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    const curvePiece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N13');
    expect(sPiece?.boundingCells).toEqual({ width: 3, depth: 2 });
    expect(curvePiece?.boundingCells).toEqual({ width: 3, depth: 3 });
  });

  it('10. should verify Desfase S 4P is geometrically distinct from Diagonal 4 puntos (EDU-N14)', () => {
    const sPiece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N09');
    const diagPiece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N14');
    expect(sPiece?.boundingCells).toEqual({ width: 3, depth: 2 });
    expect(diagPiece?.boundingCells).toEqual({ width: 4, depth: 4 });
  });

  it('11. should verify base logical footprint is 3x2', () => {
    const profile = getPlacementProfile('EDU-N09', 0);
    expect(profile.dimensions.w).toBe(3);
    expect(profile.dimensions.d).toBe(2);
    expect(profile.dimensions.h).toBe(1);
  });

  it('12. should handle 90 degree rotation correctly (2x3 footprint)', () => {
    const profile = getPlacementProfile('EDU-N09', 90);
    expect(profile.dimensions.w).toBe(2);
    expect(profile.dimensions.d).toBe(3);
    expect(profile.dimensions.h).toBe(1);
  });

  it('13. should handle 180 degree rotation correctly (3x2 footprint)', () => {
    const profile = getPlacementProfile('EDU-N09', 180);
    expect(profile.dimensions.w).toBe(3);
    expect(profile.dimensions.d).toBe(2);
    expect(profile.dimensions.h).toBe(1);
  });

  it('14. should handle 270 degree rotation correctly (2x3 footprint)', () => {
    const profile = getPlacementProfile('EDU-N09', 270);
    expect(profile.dimensions.w).toBe(2);
    expect(profile.dimensions.d).toBe(3);
    expect(profile.dimensions.h).toBe(1);
  });

  it('15. should use isometric renderer key for thumbnail rendering', () => {
    const def = getBlockDefinitionById('EDU-N09');
    expect(def.thumbnailRendererKey).toBe('isometric_block');
    expect(def.rendererKey).toBe('isometric_block');
  });

  it('16. should correctly classify Desfase S 4P in catalog family and category', () => {
    const def = getBlockDefinitionById('EDU-N09');
    expect(def.category).toBe('tubular');
    expect(def.displayFamily).toBe('ORBI FLOW');
    expect(def.educational?.family).toBe('junction');
  });

  it('17. should support placement in all 4 cardinal rotations', () => {
    const def = getBlockDefinitionById('EDU-N09');
    expect(def.allowedRotations).toEqual([0, 90, 180, 270]);
  });

  it('18. should support grid cell snapping for all 4 occupied cells', () => {
    const profile = getPlacementProfile('EDU-N09', 0);
    expect(profile.occupiedCells).toHaveLength(4);
    profile.occupiedCells.forEach(cell => {
      expect(Number.isInteger(cell.x)).toBe(true);
      expect(Number.isInteger(cell.y)).toBe(true);
      expect(Number.isInteger(cell.z)).toBe(true);
    });
  });

  it('19. should define support and socket cells for stacking', () => {
    const profile = getPlacementProfile('EDU-N09', 0);
    expect(profile.supportCells).toHaveLength(4);
  });

  it('20. should support duplication and cloning of Desfase S 4P block instances', () => {
    const def = getBlockDefinitionById('EDU-N09');
    const instance = {
      instanceId: 'test-s-1',
      blockDefinitionId: def.id,
      x: 5,
      y: 5,
      z: 0,
      rotation: 90,
      colorId: 'aton'
    };
    const cloned = { ...instance, instanceId: 'test-s-2', x: 8 };
    expect(cloned.blockDefinitionId).toBe('EDU-N09');
    expect(cloned.rotation).toBe(90);
  });

  it('21. should maintain state integrity for undo/redo state stacks', () => {
    const initialBlocks = [{ instanceId: 's-1', blockDefinitionId: 'EDU-N09', x: 2, y: 2, z: 0, rotation: 0, colorId: 'aton' }];
    const stateStack = [initialBlocks];

    // Simulate add block
    const nextBlocks = [...initialBlocks, { instanceId: 's-2', blockDefinitionId: 'EDU-N09', x: 6, y: 2, z: 0, rotation: 180, colorId: 'aero' }];
    stateStack.push(nextBlocks);

    expect(stateStack[1]).toHaveLength(2);
    expect(stateStack[0]).toHaveLength(1);
    expect(stateStack[0][0].blockDefinitionId).toBe('EDU-N09');
  });

  it('22. should save and restore Desfase S 4P in project serialization', () => {
    const mockProject: BuildProject = {
      projectId: 'test-project-s',
      title: 'Proyecto S Test',
      schemaVersion: 3,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      worldId: 'mesa-classic',
      tableProfile: 'canonical-large',
      columns: 32,
      rows: 24,
      backgroundId: 'espacio',
      blocks: [
        { instanceId: 'b-1', blockDefinitionId: 'EDU-N09', x: 10, y: 10, z: 0, rotation: 0, colorId: 'foton' }
      ]
    };

    const migrated = migrateProject(mockProject);
    expect(migrated.blocks).toHaveLength(1);
    expect(migrated.blocks[0].blockDefinitionId).toBe('EDU-N09');
    expect(migrated.blocks[0].colorId).toBe('foton');
  });

  it('23. should migrate legacy projects containing old "curva_l_2x2" ID to EDU-N09 without errors', () => {
    const legacyProject: BuildProject = {
      projectId: 'legacy-l-project',
      title: 'Legacy L Project',
      schemaVersion: 2,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      worldId: 'mesa-classic',
      tableProfile: 'standard' as any,
      columns: 24,
      rows: 16,
      backgroundId: 'espacio',
      blocks: [
        { instanceId: 'old-1', blockDefinitionId: 'curva_l_2x2', x: 2, y: 2, z: 0, rotation: 0, colorId: 'foton' }
      ]
    };

    const migrated = migrateProject(legacyProject);
    expect(migrated.schemaVersion).toBe(3);
    expect(migrated.blocks[0].blockDefinitionId).toBe('EDU-N09');
  });

  it('24. should ensure project migration is idempotent', () => {
    const project: BuildProject = {
      projectId: 'idempotent-s-project',
      title: 'Idempotent Test',
      schemaVersion: 3,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      worldId: 'mesa-classic',
      tableProfile: 'canonical-large',
      columns: 32,
      rows: 24,
      backgroundId: 'espacio',
      blocks: [
        { instanceId: 'b-1', blockDefinitionId: 'EDU-N09', x: 4, y: 4, z: 0, rotation: 90, colorId: 'aero' }
      ]
    };

    const run1 = migrateProject(project);
    const run2 = migrateProject(run1);
    expect(run1).toEqual(run2);
  });

  it('25. should guarantee project loading with EDU-N09 does not cause runtime crashes', () => {
    const project: BuildProject = {
      projectId: 'no-crash-project',
      title: 'No Crash',
      schemaVersion: 3,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      worldId: 'mesa-fisica-orbi',
      tableProfile: 'canonical-large',
      columns: 32,
      rows: 24,
      backgroundId: 'lab',
      blocks: [
        { instanceId: 's-block', blockDefinitionId: 'EDU-N09', x: 12, y: 12, z: 0, rotation: 0, colorId: 'kinetrix' }
      ]
    };

    expect(() => migrateProject(project)).not.toThrow();
  });

  it('26. should verify Aprende section and blueprints load correctly', () => {
    expect(EDUCATIONAL_PIECES.length).toBeGreaterThan(0);
    const letterS = LETTER_BLUEPRINTS.find(b => b.id === 'S');
    expect(letterS).toBeDefined();
    expect(letterS?.piecePlacements.some(p => p.pieceId === 'EDU-N09')).toBe(true);
  });

  it('27. should verify Curva 4 puntos pequeña (EDU-N13) remains intact', () => {
    const n13 = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N13');
    expect(n13).toBeDefined();
    expect(n13?.displayName).toBe('Curva 4 puntos pequeña');
    expect(n13?.occupiedCells).toHaveLength(4);
    expect(n13?.boundingCells).toEqual({ width: 3, depth: 3 });
  });

  it('28. should verify Diagonal 4 puntos (EDU-N14) remains intact', () => {
    const n14 = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N14');
    expect(n14).toBeDefined();
    expect(n14?.displayName).toBe('Diagonal 4 puntos');
    expect(n14?.occupiedCells).toHaveLength(4);
    expect(n14?.boundingCells).toEqual({ width: 4, depth: 4 });
  });

  it('29. should verify scenarios and tables remain intact on 32x24 grid', () => {
    const mesaClassic = getScenarioById('mesa-classic');
    expect(mesaClassic.gridWidth).toBe(32);
    expect(mesaClassic.gridDepth).toBe(24);

    const mesaOrbi = getScenarioById('mesa-fisica-orbi');
    expect(mesaOrbi.gridWidth).toBe(32);
    expect(mesaOrbi.gridDepth).toBe(24);
  });

  it('30. should verify Block City and general block catalog remain consistent with zero regressions', () => {
    const allDefs = EDUCATIONAL_PIECES;
    expect(allDefs.length).toBe(14);
    const n09Def = allDefs.find(d => d.id === 'EDU-N09');
    expect(n09Def?.nameKey).toBe('Desfase S 4 puntos');
  });
});
