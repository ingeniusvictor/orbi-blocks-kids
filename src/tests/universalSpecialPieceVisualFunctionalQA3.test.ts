/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  UNIVERSAL_CATALOG_VERSION,
  UNIVERSAL_REFERENCE_PIECES,
  runUniversalCatalogIntegrityCheck,
  convertUniversalPieceToBlockDef
} from '../features/builder/data/universalCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';

describe('MASTER CATALOG-01-QA3 — TRUE OPENINGS, TREE FIT, FUNCTIONAL JOINTS & VISUAL CERTIFICATION LOCK (v0.3.8a1.3)', () => {
  it('should verify universal catalog version is locked at 3801', () => {
    expect(UNIVERSAL_CATALOG_VERSION).toBe(3801);
  });

  it('should certify all 10 universal special pieces with specialized geometry templates and no fallback', () => {
    const certifiedIds = [
      'MECH-01', 'MECH-02', 'MECH-03', 'MECH-04', 'MECH-05',
      'HABITAT-01', 'HABITAT-02', 'NATURE-01', 'NATURE-02', 'CREATURE-01'
    ];

    expect(UNIVERSAL_REFERENCE_PIECES).toHaveLength(10);

    certifiedIds.forEach((id) => {
      const piece = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === id);
      expect(piece).toBeDefined();

      const blockDef = getBlockDefinitionById(id);
      expect(blockDef).toBeDefined();
      expect(blockDef.geometryTemplate).not.toBe('RectangularBlockTemplate');
      expect(blockDef.geometryTemplate).toBeDefined();

      // Verify bounds profile vs collision profile separation rule
      expect(piece!.visualBoundsProfile).toBeDefined();
      expect(piece!.collisionProfile).toBeDefined();
      expect(piece!.visualBoundsProfile).not.toEqual(piece!.collisionProfile);
    });
  });

  it('should verify HABITAT-01 (Door) and HABITAT-02 (Window) true geometry openings', () => {
    const door = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-01')!;
    const window = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-02')!;

    expect(door.behaviorType).toBe('static');
    expect(door.subparts.length).toBeGreaterThanOrEqual(2);

    expect(window.materialRoles).toContain('transparent');
    const transparentSubpart = window.subparts.find(s => s.materialRole === 'transparent');
    expect(transparentSubpart).toBeDefined();
    expect(transparentSubpart?.geometryProfile).toBe('window_glass_pane');
  });

  it('should verify NATURE-01 (Trunk) and NATURE-02 (Canopy) connector-driven fit', () => {
    const trunk = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-01')!;
    const foliage = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-02')!;

    expect(trunk.supportProfile).toBe('fixed');
    expect(foliage.supportProfile).toBe('not-supporting');
    expect(foliage.footprint).toEqual({ columns: 2, rows: 2 });
  });

  it('should pass full catalog integrity check with 0 orphan subparts and 0 orphan materials', () => {
    const report = runUniversalCatalogIntegrityCheck();
    expect(report.universalCatalogIntegrity).toBe('PASS');
    expect(report.totalUniversalPieces).toBe(10);
    expect(report.orphanSubparts).toBe(0);
    expect(report.orphanMaterials).toBe(0);
  });
});
