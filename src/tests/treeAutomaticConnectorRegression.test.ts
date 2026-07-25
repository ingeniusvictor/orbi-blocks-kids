import { describe, it, expect } from 'vitest';
import { UNIVERSAL_REFERENCE_PIECES, convertUniversalPieceToBlockDef } from '../features/builder/data/universalCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { getOrbiConnectorMapForBlock, resolveConnectorDrivenPlacement } from '../features/builder/engine/physicalValidator';
import { BlockInstance } from '../types';

describe('REGRESSION AUDIT 05A-R — Restore Tree Automatic Connector Placement', () => {
  it('1 & 6. Habitat registration does not overwrite Nature definitions and IDs remain independent', () => {
    const hab01 = getBlockDefinitionById('HABITAT-01') || convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-01')!);
    const hab02 = getBlockDefinitionById('HABITAT-02') || convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-02')!);
    const nat01 = getBlockDefinitionById('NATURE-01') || convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-01')!);
    const nat02 = getBlockDefinitionById('NATURE-02') || convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-02')!);

    expect(hab01.id).not.toEqual(nat01.id);
    expect(hab02.id).not.toEqual(nat02.id);
    expect(nat01.dimensions).toEqual({ width: 1, depth: 1, height: 1 });
    expect(nat02.dimensions).toEqual({ width: 2, depth: 2, height: 2 });
  });

  it('2. NATURE-02 retains placementStrategy: connector', () => {
    const nat02Piece = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-02')!;
    expect((nat02Piece as any).placementStrategy).toBe('connector');

    const nat02Def = convertUniversalPieceToBlockDef(nat02Piece);
    expect(nat02Def.placementStrategy).toBe('connector');
  });

  it('3 & 4. NATURE-02 resolves automatically to (4.5, 4.5, 1) above a trunk at (5, 5, 0)', () => {
    const trunkInstance: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'termo'
    };

    const canopyDef = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-02')!);

    // Raw raycast candidate near trunk
    const rawTransform = {
      x: 4.8,
      y: 4.8,
      z: 0,
      rotation: 0
    };

    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: canopyDef,
      movingTransform: rawTransform as any,
      nearbyPlacedPieces: [trunkInstance]
    });

    expect(solverRes.valid).toBe(true);
    expect(solverRes.reason).toBe('PIECE_CONNECTION');
    expect(solverRes.snappedTransform.x).toBe(4.5);
    expect(solverRes.snappedTransform.y).toBe(4.5);
    expect(solverRes.snappedTransform.z).toBe(1.0);
  });

  it('5. Door and Window rendering changes do not alter Tree connector candidate selection', () => {
    const trunkInstance: BlockInstance = {
      instanceId: 'trunk_1',
      blockDefinitionId: 'NATURE-01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'termo'
    };

    const doorInstance: BlockInstance = {
      instanceId: 'door_1',
      blockDefinitionId: 'HABITAT-01',
      x: 8,
      y: 8,
      z: 0,
      rotation: 0,
      colorId: 'termo'
    };

    const canopyDef = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-02')!);

    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: canopyDef,
      movingTransform: { x: 4.6, y: 4.6, z: 0, rotation: 0 } as any,
      nearbyPlacedPieces: [trunkInstance, doorInstance]
    });

    expect(solverRes.valid).toBe(true);
    expect(solverRes.snappedTransform.x).toBe(4.5);
    expect(solverRes.snappedTransform.y).toBe(4.5);
    expect(solverRes.snappedTransform.z).toBe(1.0);
  });

  it('7. Manual arrow movement still preserves fractional anchors', () => {
    const map = getOrbiConnectorMapForBlock('NATURE-02');
    expect(map.bottomSockets[0].localOffset).toEqual([1.0, 1.0, 0]);
  });
});
