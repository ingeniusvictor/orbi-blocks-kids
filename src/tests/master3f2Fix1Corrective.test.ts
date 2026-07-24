/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { EDUCATIONAL_PIECES_RAW } from '../features/builder/data/educationalCatalog';
import { getScenarioById } from '../features/builder/scenarios/baseplateScenarioRegistry';
import { getTubularConnections } from '../features/builder/utils/tubular';

describe('ORBI BLOCKS KIDS - MASTER 3F.2-FIX1 Corrective Lock QA Suite', () => {
  it('1. should verify EDU-N13 (Curva 4 puntos pequeña) is defined as a 4-point open tubular curve', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N13');
    expect(piece).toBeDefined();
    expect(piece?.displayName).toBe('Curva 4 puntos pequeña');
    expect(piece?.occupiedCells).toHaveLength(4);
    expect(piece?.boundingCells).toEqual({ width: 3, depth: 3 });
    expect(piece?.visualProfile.type).toBe('quarter-curve');

    // Connections must be sequential open chain (0->1->2->3) and NOT a closed 4-node loop
    const connections = getTubularConnections('EDU-N13', piece!.occupiedCells);
    expect(connections).toEqual([[0, 1], [1, 2], [2, 3]]);
    expect(connections).not.toContainEqual([3, 0]);
    expect(connections).not.toContainEqual([0, 3]);
  });

  it('2. should verify EDU-N14 (Diagonal 4 puntos) is defined as a 4-point straight diagonal piece', () => {
    const piece = EDUCATIONAL_PIECES_RAW.find(p => p.id === 'EDU-N14');
    expect(piece).toBeDefined();
    expect(piece?.displayName).toBe('Diagonal 4 puntos');
    expect(piece?.occupiedCells).toHaveLength(4);
    expect(piece?.boundingCells).toEqual({ width: 4, depth: 4 });
    expect(piece?.visualProfile.type).toBe('diagonal-capsule');

    // Connections must be straight sequential open chain (0->1->2->3)
    const connections = getTubularConnections('EDU-N14', piece!.occupiedCells);
    expect(connections).toEqual([[0, 1], [1, 2], [2, 3]]);
  });

  it('3. should verify Mesa básica (mesa-classic) covers the full 32x24 active footprint', () => {
    const mesaClassic = getScenarioById('mesa-classic');
    expect(mesaClassic).toBeDefined();
    expect(mesaClassic.gridWidth).toBe(32);
    expect(mesaClassic.gridDepth).toBe(24);
    expect(mesaClassic.width).toBe(32);
    expect(mesaClassic.depth).toBe(24);
    expect(mesaClassic.zones).toHaveLength(5);
    expect(mesaClassic.zones[0].width).toBe(32);
    expect(mesaClassic.zones[0].depth).toBe(24);
  });

  it('4. should verify Mesa ORBI (mesa-fisica-orbi) is globally renamed and covers the full 32x24 active footprint', () => {
    const mesaOrbi = getScenarioById('mesa-fisica-orbi');
    expect(mesaOrbi).toBeDefined();
    expect(mesaOrbi.name).toBe('Mesa ORBI');
    expect(mesaOrbi.nombre).toBe('Mesa ORBI');
    expect(mesaOrbi.gridWidth).toBe(32);
    expect(mesaOrbi.gridDepth).toBe(24);
    expect(mesaOrbi.width).toBe(32);
    expect(mesaOrbi.depth).toBe(24);
    expect(mesaOrbi.zones).toHaveLength(9);
    
    // Check 2-lane circuit paths crossing the board
    expect(mesaOrbi.paths.length).toBeGreaterThanOrEqual(2);
  });
});
