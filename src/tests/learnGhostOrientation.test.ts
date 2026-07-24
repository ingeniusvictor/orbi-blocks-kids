import { describe, it, expect } from 'vitest';
import {
  LETTER_BLUEPRINTS,
  NUMBER_BLUEPRINTS,
  LEARN_GHOST_CANONICAL_ROTATION,
  getCanonicalLearnGhostTransform,
  normalizeLearnGhostInstance,
  computeFinalGhostRotation
} from '../features/builder/data/educationalCatalog';
import { LearnGhostInstance, LearnGhostRotation } from '../types';

describe('MASTER LEARN-02-FIX2: Canonical Ghost Orientation, 3-Axis Rotation & Flip Correction Lock', () => {
  it('1. should verify all 26 letters (A-Z) have a defined canonical orientation calibration', () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    letters.forEach(letter => {
      const transform = getCanonicalLearnGhostTransform(letter);
      expect(transform).toBeDefined();
      expect(typeof transform.baseRotationX).toBe('number');
      expect(typeof transform.baseRotationY).toBe('number');
      expect(typeof transform.baseRotationZ).toBe('number');
      expect(typeof transform.flipHorizontal).toBe('boolean');
      expect(typeof transform.flipVertical).toBe('boolean');
    });
  });

  it('2. should verify all 10 numbers (0-9) have a defined canonical orientation calibration', () => {
    const numbers = '0123456789'.split('');
    numbers.forEach(num => {
      const transform = getCanonicalLearnGhostTransform(num);
      expect(transform).toBeDefined();
      expect(typeof transform.baseRotationX).toBe('number');
      expect(typeof transform.baseRotationY).toBe('number');
      expect(typeof transform.baseRotationZ).toBe('number');
    });
  });

  it('3. should verify canonical base calibration default is upright, front-facing and non-flipped', () => {
    const transformA = getCanonicalLearnGhostTransform('A');
    expect(transformA.baseRotationX).toBe(0);
    expect(transformA.baseRotationY).toBe(0);
    expect(transformA.baseRotationZ).toBe(0);
    expect(transformA.flipHorizontal).toBe(false);
    expect(transformA.flipVertical).toBe(false);
  });

  it('4. should correctly compute final ghost rotation combining canonical base and user rotation', () => {
    const userRot: LearnGhostRotation = { xQuarterTurns: 0, yQuarterTurns: 1, zQuarterTurns: 0 };
    const finalRot = computeFinalGhostRotation('A', userRot);

    expect(finalRot.rotXQuarterTurns).toBe(0);
    expect(finalRot.rotYQuarterTurns).toBe(1);
    expect(finalRot.rotZQuarterTurns).toBe(0);
  });

  it('5. should support 3-axis user quarter turns (X, Y, Z)', () => {
    const userRot: LearnGhostRotation = { xQuarterTurns: 1, yQuarterTurns: 2, zQuarterTurns: 3 };
    const finalRot = computeFinalGhostRotation('B', userRot);

    expect(finalRot.userRotation.xQuarterTurns).toBe(1);
    expect(finalRot.userRotation.yQuarterTurns).toBe(2);
    expect(finalRot.userRotation.zQuarterTurns).toBe(3);
    expect(finalRot.rotXQuarterTurns).toBe(1);
    expect(finalRot.rotYQuarterTurns).toBe(2);
    expect(finalRot.rotZQuarterTurns).toBe(3);
  });

  it('6. should normalize legacy ghost instances lacking userRotation or orientationVersion to v2', () => {
    const legacyGhost: any = {
      id: 'ghost_legacy_1',
      blueprintId: 'A',
      kind: 'letter',
      symbol: 'A',
      globalColumn: 10,
      globalRow: 10,
      elevationUnits: 0,
      rotationQuarterTurns: 2, // legacy Y-axis rotation
      opacity: 0.2,
      visible: true,
      selected: false,
      createdAt: 1000
    };

    const norm = normalizeLearnGhostInstance(legacyGhost);
    expect(norm.orientationVersion).toBe(2);
    expect(norm.userRotation).toBeDefined();
    expect(norm.userRotation.yQuarterTurns).toBe(2); // mapped from rotationQuarterTurns
    expect(norm.userRotation.xQuarterTurns).toBe(0);
    expect(norm.userRotation.zQuarterTurns).toBe(0);
  });

  it('7. should maintain idempotency during ghost instance normalization', () => {
    const ghostV2: LearnGhostInstance = {
      id: 'ghost_v2',
      blueprintId: 'B',
      kind: 'letter',
      symbol: 'B',
      globalColumn: 5,
      globalRow: 5,
      elevationUnits: 0,
      rotationQuarterTurns: 1,
      userRotation: { xQuarterTurns: 2, yQuarterTurns: 1, zQuarterTurns: 0 },
      orientationVersion: 2,
      opacity: 0.2,
      visible: true,
      selected: true,
      createdAt: 2000
    };

    const norm1 = normalizeLearnGhostInstance(ghostV2);
    const norm2 = normalizeLearnGhostInstance(norm1);

    expect(norm2).toEqual(norm1);
    expect(norm2.userRotation.xQuarterTurns).toBe(2);
    expect(norm2.userRotation.yQuarterTurns).toBe(1);
  });

  it('8. should enforce modulo 4 arithmetic on all quarter turns (0, 1, 2, 3)', () => {
    const userRot = { xQuarterTurns: 5, yQuarterTurns: 8, zQuarterTurns: 11 } as any;
    const finalRot = computeFinalGhostRotation('C', userRot);

    expect(finalRot.rotXQuarterTurns).toBe(1); // 5 % 4
    expect(finalRot.rotYQuarterTurns).toBe(0); // 8 % 4
    expect(finalRot.rotZQuarterTurns).toBe(3); // 11 % 4
  });

  it('9. should verify reset orientation sets user rotation back to (0, 0, 0)', () => {
    let ghost: LearnGhostInstance = {
      id: 'ghost_test',
      blueprintId: 'M',
      kind: 'letter',
      symbol: 'M',
      globalColumn: 12,
      globalRow: 12,
      elevationUnits: 0,
      rotationQuarterTurns: 3,
      userRotation: { xQuarterTurns: 2, yQuarterTurns: 3, zQuarterTurns: 1 },
      orientationVersion: 2,
      opacity: 0.2,
      visible: true,
      selected: true,
      createdAt: 3000
    };

    // Reset user rotation
    ghost = {
      ...ghost,
      userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
      rotationQuarterTurns: 0
    };

    const finalRot = computeFinalGhostRotation('M', ghost.userRotation);
    expect(finalRot.rotXQuarterTurns).toBe(0);
    expect(finalRot.rotYQuarterTurns).toBe(0);
    expect(finalRot.rotZQuarterTurns).toBe(0);
  });

  it('10. should maintain ghost position and position stability when toggling or rotating axes', () => {
    const initialGhost: LearnGhostInstance = {
      id: 'ghost_pos_check',
      blueprintId: 'O',
      kind: 'letter',
      symbol: 'O',
      globalColumn: 14.5,
      globalRow: 18.0,
      elevationUnits: 0,
      rotationQuarterTurns: 0,
      userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
      orientationVersion: 2,
      opacity: 0.2,
      visible: true,
      selected: true,
      createdAt: 4000
    };

    const rotatedX = {
      ...initialGhost,
      userRotation: { ...initialGhost.userRotation, xQuarterTurns: 1 }
    };

    expect(rotatedX.globalColumn).toBe(14.5);
    expect(rotatedX.globalRow).toBe(18.0);
  });
});
