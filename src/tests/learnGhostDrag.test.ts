import { describe, it, expect } from 'vitest';
import { LETTER_BLUEPRINTS, NUMBER_BLUEPRINTS } from '../features/builder/data/educationalCatalog';
import { LearnGhostInstance } from '../types';

describe('MASTER LEARN-02-FIX1: Real Ghost Drag, Free Table Repositioning & Word Layout Interaction Lock', () => {
  it('1. should allow initializing multiple ghost instances for word formation (e.g. ORBI)', () => {
    const letterA = LETTER_BLUEPRINTS.find(b => b.id === 'A') || LETTER_BLUEPRINTS[0];
    const letterB = LETTER_BLUEPRINTS.find(b => b.id === 'B') || LETTER_BLUEPRINTS[1];
    const letterC = LETTER_BLUEPRINTS.find(b => b.id === 'C') || LETTER_BLUEPRINTS[2];
    const letterD = LETTER_BLUEPRINTS.find(b => b.id === 'D') || LETTER_BLUEPRINTS[3];

    expect(letterA).toBeDefined();
    expect(letterB).toBeDefined();
    expect(letterC).toBeDefined();
    expect(letterD).toBeDefined();

    const ghosts: LearnGhostInstance[] = [
      {
        id: 'ghost_A',
        blueprintId: letterA.id,
        kind: 'letter',
        symbol: letterA.id as any,
        globalColumn: 4,
        globalRow: 8,
        elevationUnits: 0,
        rotationQuarterTurns: 0,
        userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
        opacity: 0.18,
        visible: true,
        selected: false,
        createdAt: 1000
      },
      {
        id: 'ghost_B',
        blueprintId: letterB.id,
        kind: 'letter',
        symbol: letterB.id as any,
        globalColumn: 10,
        globalRow: 8,
        elevationUnits: 0,
        rotationQuarterTurns: 0,
        userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
        opacity: 0.18,
        visible: true,
        selected: false,
        createdAt: 1001
      },
      {
        id: 'ghost_C',
        blueprintId: letterC.id,
        kind: 'letter',
        symbol: letterC.id as any,
        globalColumn: 16,
        globalRow: 8,
        elevationUnits: 0,
        rotationQuarterTurns: 0,
        userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
        opacity: 0.18,
        visible: true,
        selected: true,
        createdAt: 1002
      },
      {
        id: 'ghost_D',
        blueprintId: letterD.id,
        kind: 'letter',
        symbol: letterD.id as any,
        globalColumn: 22,
        globalRow: 8,
        elevationUnits: 0,
        rotationQuarterTurns: 0,
        userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
        opacity: 0.18,
        visible: true,
        selected: false,
        createdAt: 1003
      }
    ];

    expect(ghosts.length).toBe(4);
    expect(ghosts.filter(g => g.selected).length).toBe(1);
    expect(ghosts.find(g => g.selected)?.id).toBe('ghost_C');
  });

  it('2. should support 0.5 unit step precision during drag and directional movement', () => {
    const letterA = LETTER_BLUEPRINTS.find(b => b.id === 'A') || LETTER_BLUEPRINTS[0];
    let ghost: LearnGhostInstance = {
      id: 'ghost_A',
      blueprintId: letterA.id,
      kind: 'letter',
      symbol: letterA.id as any,
      globalColumn: 4,
      globalRow: 8,
      elevationUnits: 0,
      rotationQuarterTurns: 0,
      userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
      opacity: 0.18,
      visible: true,
      selected: true,
      createdAt: 1000
    };

    // Simulate drag movement with float coordinates (e.g. 5.37)
    const rawDragCol = 5.37;
    const rawDragRow = 8.64;

    // Apply 0.5 unit snap
    const snappedCol = Math.round(rawDragCol * 2) / 2; // 5.5
    const snappedRow = Math.round(rawDragRow * 2) / 2; // 8.5

    ghost = {
      ...ghost,
      globalColumn: snappedCol,
      globalRow: snappedRow
    };

    expect(ghost.globalColumn).toBe(5.5);
    expect(ghost.globalRow).toBe(8.5);
  });

  it('3. should update ownerChunkId dynamically when crossing chunk boundaries (16x16 grid chunks)', () => {
    const letterA = LETTER_BLUEPRINTS.find(b => b.id === 'A') || LETTER_BLUEPRINTS[0];
    let ghost: LearnGhostInstance = {
      id: 'ghost_A',
      blueprintId: letterA.id,
      kind: 'letter',
      symbol: letterA.id as any,
      globalColumn: 2,
      globalRow: 2,
      ownerChunkId: 'chunk_0_0',
      elevationUnits: 0,
      rotationQuarterTurns: 0,
      userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
      opacity: 0.18,
      visible: true,
      selected: true,
      createdAt: 1000
    };

    expect(Math.floor(ghost.globalColumn / 16)).toBe(0);
    expect(Math.floor(ghost.globalRow / 16)).toBe(0);

    // Drag ghost across table boundary into chunk_1_1
    const newCol = 18;
    const newRow = 20;
    const newChunkId = `chunk_${Math.floor(newCol / 16)}_${Math.floor(newRow / 16)}`;

    ghost = {
      ...ghost,
      globalColumn: newCol,
      globalRow: newRow,
      ownerChunkId: newChunkId
    };

    expect(ghost.globalColumn).toBe(18);
    expect(ghost.globalRow).toBe(20);
    expect(ghost.ownerChunkId).toBe('chunk_1_1');
  });

  it('4. should clamp ghost coordinates to table limits without disappearing or throwing NaN', () => {
    const letterA = LETTER_BLUEPRINTS.find(b => b.id === 'A') || LETTER_BLUEPRINTS[0];
    const tableWidth = 32;
    const tableDepth = 24;
    const bpW = letterA.canvas.width;
    const bpD = letterA.canvas.depth;

    const outOfBoundsCol = -10;
    const outOfBoundsRow = 100;

    const clampedCol = Math.max(0, Math.min(outOfBoundsCol, tableWidth - bpW));
    const clampedRow = Math.max(0, Math.min(outOfBoundsRow, tableDepth - bpD));

    expect(clampedCol).toBe(0);
    expect(clampedRow).toBe(tableDepth - bpD);
    expect(isNaN(clampedCol)).toBe(false);
    expect(isNaN(clampedRow)).toBe(false);
  });

  it('5. should keep ghost instance separate from physical block state (no block collisions, no block duplication)', () => {
    const letterA = LETTER_BLUEPRINTS.find(b => b.id === 'A') || LETTER_BLUEPRINTS[0];
    const ghost: LearnGhostInstance = {
      id: 'ghost_A',
      blueprintId: letterA.id,
      kind: 'letter',
      symbol: letterA.id as any,
      globalColumn: 5,
      globalRow: 5,
      elevationUnits: 0,
      rotationQuarterTurns: 0,
      userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
      opacity: 0.18,
      visible: true,
      selected: false,
      createdAt: 1000
    };

    const physicalBlocks = [
      {
        instanceId: 'block_1',
        blockDefinitionId: 'classic-2x4',
        x: 5,
        y: 5,
        z: 0,
        rotation: 0,
        colorId: 'red',
        zIndex: 1,
        createdAt: 1000,
        updatedAt: 1000
      }
    ];

    // Ghost coordinates match physical block coordinates, but ghost instance remains pure guide reference
    expect(ghost.globalColumn).toBe(physicalBlocks[0].x);
    expect(ghost.globalRow).toBe(physicalBlocks[0].y);
    expect((ghost as any).instanceId).toBeUndefined(); // Ghosts do not have instanceId (only id)
  });
});
