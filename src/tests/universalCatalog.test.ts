/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  UNIVERSAL_CATALOG_VERSION,
  UNIVERSAL_REFERENCE_PIECES,
  UNIVERSAL_SUGGESTED_PACKS,
  runUniversalCatalogIntegrityCheck,
  convertUniversalPieceToBlockDef
} from '../features/builder/data/universalCatalog';
import { BLOCKS, getBlockDefinitionById } from '../data/blockCatalog';

describe('MASTER CATALOG-01 — UNIVERSAL SPECIAL PIECE & FUNCTIONAL COMPONENT ARCHITECTURE (v0.3.8a1)', () => {
  // 1. Versioning
  it('should verify catalog lock version is v0.3.8a1 (3801)', () => {
    expect(UNIVERSAL_CATALOG_VERSION).toBe(3801);
  });

  // 2. Reference Pieces Registration
  it('should contain all 10 canonical reference functional/special pieces', () => {
    expect(UNIVERSAL_REFERENCE_PIECES).toHaveLength(10);
    const pieceIds = UNIVERSAL_REFERENCE_PIECES.map(p => p.id);
    expect(pieceIds).toContain('MECH-01');
    expect(pieceIds).toContain('MECH-02');
    expect(pieceIds).toContain('MECH-03');
    expect(pieceIds).toContain('MECH-04');
    expect(pieceIds).toContain('MECH-05');
    expect(pieceIds).toContain('HABITAT-01');
    expect(pieceIds).toContain('HABITAT-02');
    expect(pieceIds).toContain('NATURE-01');
    expect(pieceIds).toContain('NATURE-02');
    expect(pieceIds).toContain('CREATURE-01');
  });

  // 3. Schema Completeness per Reference Piece
  it('should verify all reference pieces comply with OrbiUniversalPieceDefinition contract', () => {
    UNIVERSAL_REFERENCE_PIECES.forEach(piece => {
      expect(piece.id).toBeDefined();
      expect(piece.catalogVersion).toBe(UNIVERSAL_CATALOG_VERSION);
      expect(piece.displayName).toBeDefined();
      expect(piece.family).toBeDefined();
      expect(piece.category).toBeDefined();
      expect(piece.behaviorType).toBeDefined();
      expect(piece.footprint.columns).toBeGreaterThan(0);
      expect(piece.footprint.rows).toBeGreaterThan(0);
      expect(piece.visualBoundsProfile).toBeDefined();
      expect(piece.collisionProfile).toBeDefined();
      expect(piece.placementProfile).toBeDefined();
      expect(piece.supportProfile).toBeDefined();
      expect(piece.heightProfile).toBeDefined();
      expect(piece.materialRoles.length).toBeGreaterThan(0);
      expect(piece.allowedRotations).toEqual([0, 90, 180, 270]);
      expect(piece.thumbnailProfile).toBeDefined();
      expect(piece.educationalDescription).toBeDefined();
      expect(piece.suggestedUses.length).toBeGreaterThan(0);
      expect(piece.compatibilityTags).toContain('orbi-standard');
    });
  });

  // 4. Subpart Definition Integrity
  it('should verify subparts structure and non-orphan subpart IDs', () => {
    UNIVERSAL_REFERENCE_PIECES.forEach(piece => {
      expect(piece.subparts.length).toBeGreaterThan(0);
      const subpartIds = new Set(piece.subparts.map(s => s.id));
      expect(subpartIds.size).toBe(piece.subparts.length); // Unique within piece

      piece.subparts.forEach(subpart => {
        expect(subpart.id).toBeDefined();
        expect(subpart.role).toBeDefined();
        expect(subpart.localPosition).toHaveLength(3);
        expect(subpart.localRotation).toHaveLength(3);
        expect(subpart.geometryProfile).toBeDefined();
        expect(subpart.materialRole).toBeDefined();
        expect(subpart.selectable).toBe(false); // Entire piece selected as unit
        expect(subpart.independentlyPersistent).toBe(false);
      });
    });
  });

  // 5. Joint Definition Integrity & Kinematic Limits
  it('should verify functional joints and valid range limits', () => {
    const piecesWithJoints = UNIVERSAL_REFERENCE_PIECES.filter(p => p.joints && p.joints.length > 0);
    expect(piecesWithJoints.length).toBe(6); // MECH-01, MECH-02, MECH-03, MECH-04, MECH-05, HABITAT-01

    piecesWithJoints.forEach(piece => {
      const subpartIds = new Set(piece.subparts.map(s => s.id));

      piece.joints!.forEach(joint => {
        expect(joint.id).toBeDefined();
        expect(['hinge', 'pivot', 'axle', 'slider', 'telescopic', 'ball-joint-reserved']).toContain(joint.type);
        expect(subpartIds.has(joint.parentSubpartId)).toBe(true);
        expect(subpartIds.has(joint.childSubpartId)).toBe(true);
        expect(joint.localAnchor).toHaveLength(3);
        expect(joint.localAxis).toHaveLength(3);
        expect(joint.minimumValue).toBeLessThanOrEqual(joint.defaultValue);
        expect(joint.defaultValue).toBeLessThanOrEqual(joint.maximumValue);
        expect(joint.userControllable).toBe(true);
      });
    });
  });

  // 6. Transparent Material Profiles
  it('should verify transparent material specs for HABITAT-02', () => {
    const windowPiece = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-02')!;
    expect(windowPiece.materialRoles).toContain('transparent');
    const transparentSubpart = windowPiece.subparts.find(s => s.materialRole === 'transparent');
    expect(transparentSubpart).toBeDefined();
    expect(transparentSubpart?.geometryProfile).toBe('window_glass_pane');
  });

  // 7. Catalog Conversion & Global Registry
  it('should verify seamless integration into global BLOCKS registry', () => {
    UNIVERSAL_REFERENCE_PIECES.forEach(p => {
      const blockDef = getBlockDefinitionById(p.id);
      expect(blockDef).toBeDefined();
      expect(blockDef.id).toBe(p.id);
      expect(blockDef.universalSpec).toBeDefined();
      expect(blockDef.universalSpec.displayName).toBe(p.displayName);
    });
  });

  // 8. Starter Packs Registration
  it('should register valid starter packs with existing piece IDs', () => {
    expect(UNIVERSAL_SUGGESTED_PACKS.length).toBeGreaterThan(0);
    const allPieceIds = new Set(UNIVERSAL_REFERENCE_PIECES.map(p => p.id));

    UNIVERSAL_SUGGESTED_PACKS.forEach(pack => {
      expect(pack.id).toBeDefined();
      expect(pack.displayName).toBeDefined();
      expect(pack.educationalGoal).toBeDefined();
      pack.pieceIds.forEach(id => {
        expect(allPieceIds.has(id)).toBe(true);
      });
    });
  });

  // 9. Integrity Check System
  it('should pass full catalog integrity check with PASS status', () => {
    const report = runUniversalCatalogIntegrityCheck();
    expect(report.universalCatalogIntegrity).toBe('PASS');
    expect(report.catalogVersion).toBe(3801);
    expect(report.totalUniversalPieces).toBe(10);
    expect(report.registeredJoints).toBeGreaterThan(0);
    expect(report.orphanSubparts).toBe(0);
    expect(report.orphanMaterials).toBe(0);
  });

  // 10. Geometry Templates and Isometric Thumbnail Keys
  it('should map geometryTemplate and thumbnailRendererKey correctly for all 10 universal pieces', () => {
    const mech01 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'MECH-01')!);
    expect(mech01.geometryTemplate).toBe('HingeTemplate');
    expect(mech01.thumbnailRendererKey).toBe('isometric_hinge');

    const mech02 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'MECH-02')!);
    expect(mech02.geometryTemplate).toBe('TurntableTemplate');
    expect(mech02.thumbnailRendererKey).toBe('isometric_turntable');

    const mech03 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'MECH-03')!);
    expect(mech03.geometryTemplate).toBe('DumperTemplate');
    expect(mech03.thumbnailRendererKey).toBe('isometric_tipper');

    const mech04 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'MECH-04')!);
    expect(mech04.geometryTemplate).toBe('LoaderBucketTemplate');
    expect(mech04.thumbnailRendererKey).toBe('isometric_shovel');

    const mech05 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'MECH-05')!);
    expect(mech05.geometryTemplate).toBe('PropellerTemplate');
    expect(mech05.thumbnailRendererKey).toBe('isometric_propeller');

    const hab01 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-01')!);
    expect(hab01.geometryTemplate).toBe('DoorFrameTemplate');
    expect(hab01.thumbnailRendererKey).toBe('isometric_door_open');

    const hab02 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-02')!);
    expect(hab02.geometryTemplate).toBe('WindowFrameTemplate');
    expect(hab02.thumbnailRendererKey).toBe('isometric_window_glass');

    const nat01 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-01')!);
    expect(nat01.geometryTemplate).toBe('TreeTrunkTemplate');
    expect(nat01.thumbnailRendererKey).toBe('isometric_tree_trunk');

    const nat02 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'NATURE-02')!);
    expect(nat02.geometryTemplate).toBe('TreeFoliageTemplate');
    expect(nat02.thumbnailRendererKey).toBe('isometric_foliage');

    const cre01 = convertUniversalPieceToBlockDef(UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'CREATURE-01')!);
    expect(cre01.geometryTemplate).toBe('EyeBlockTemplate');
    expect(cre01.thumbnailRendererKey).toBe('isometric_creature_eyes');
  });
});
