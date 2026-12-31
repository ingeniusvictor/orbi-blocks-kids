/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { getBlockDefinitionById, BLOCKS } from '../data/blockCatalog';
import { setMotionWheelRotation } from '../features/builder/components/BuilderCanvas3D';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS, ORBI_MOTION_TRAIN_STARTER_NAME } from '../features/builder/data/motionStarterKit';

const MOTION_IDS = [
  'motion-01-chassis-2x4',
  'motion-02-chassis-2x6',
  'motion-03-locomotive-chassis-2x4',
  'motion-04-front-curved-2x2',
  'motion-05-boiler-curved-2x2',
  'motion-06-train-cab-2x2',
  'motion-07-rounded-roof-2x2',
  'motion-08-chimney-1x1',
  'motion-09-steam-dome-1x1',
  'motion-10-windshield-2x2',
  'motion-11-fender-double-2x2',
  'motion-12-open-wagon-2x4',
];

describe('ORBI MOTION GALLERY & MODULAR TRAIN STARTER KIT - 48 Automated Tests Suite', () => {

  // --- TESTS 1 - 12: Piece Registration in Catalog ---
  MOTION_IDS.forEach((id, idx) => {
    it(`Test ${idx + 1}: should correctly register ${id} in the block catalog`, () => {
      const def = getBlockDefinitionById(id);
      expect(def).toBeDefined();
      expect(def?.id).toBe(id);
      expect(def?.nameKey).toBeTruthy();
      expect(def?.dimensions).toBeDefined();
    });
  });

  // --- TESTS 13 - 24: Construction Family Assignment ('motion') ---
  MOTION_IDS.forEach((id, idx) => {
    it(`Test ${idx + 13}: should assign constructionFamily 'motion' to ${id}`, () => {
      const def = getBlockDefinitionById(id);
      expect(def?.constructionFamily).toBe('motion');
    });
  });

  // --- TESTS 25 - 36: Wheel System Definition & Wheel Count ---
  MOTION_IDS.forEach((id, idx) => {
    it(`Test ${idx + 25}: should define correct wheelSystem parameters for ${id}`, () => {
      const def = getBlockDefinitionById(id);
      if (['motion-01-chassis-2x4', 'motion-02-chassis-2x6', 'motion-03-locomotive-chassis-2x4', 'motion-12-open-wagon-2x4'].includes(id)) {
        expect(def?.wheelSystem).toBeDefined();
        const wheelCount = def?.wheelSystem?.wheelCount || 0;
        expect(wheelCount).toBeGreaterThan(0);
        expect([4, 6]).toContain(wheelCount);
      } else {
        const wheelCount = def?.wheelSystem?.wheelCount || 0;
        expect(wheelCount).toBe(0);
      }
    });
  });

  // --- TESTS 37 - 42: Coupling Points Verification ---
  it('Test 37: motion-01-chassis-2x4 should have front and rear coupling points', () => {
    const def = getBlockDefinitionById('motion-01-chassis-2x4');
    expect(def?.couplingPoints).toBeDefined();
    expect(def?.couplingPoints?.length).toBeGreaterThanOrEqual(2);
    const sides = def?.couplingPoints?.map(cp => cp.side);
    expect(sides).toContain('front');
    expect(sides).toContain('rear');
  });

  it('Test 38: motion-02-chassis-2x6 should have front and rear coupling points', () => {
    const def = getBlockDefinitionById('motion-02-chassis-2x6');
    expect(def?.couplingPoints).toBeDefined();
    expect(def?.couplingPoints?.length).toBeGreaterThanOrEqual(2);
  });

  it('Test 39: motion-03-locomotive-chassis-2x4 should have front coupling point', () => {
    const def = getBlockDefinitionById('motion-03-locomotive-chassis-2x4');
    expect(def?.couplingPoints).toBeDefined();
    expect(def?.couplingPoints?.length).toBeGreaterThanOrEqual(1);
  });

  it('Test 40: motion-12-open-wagon-2x4 should have front and rear coupling points', () => {
    const def = getBlockDefinitionById('motion-12-open-wagon-2x4');
    expect(def?.couplingPoints).toBeDefined();
    expect(def?.couplingPoints?.length).toBeGreaterThanOrEqual(2);
  });

  it('Test 41: coupling points should contain valid 3D offset coordinates', () => {
    const def = getBlockDefinitionById('motion-01-chassis-2x4');
    def?.couplingPoints?.forEach(cp => {
      expect(Array.isArray(cp.localPosition)).toBe(true);
      expect(cp.localPosition.length).toBe(3);
      expect(typeof cp.localPosition[0]).toBe('number');
      expect(typeof cp.localPosition[1]).toBe('number');
      expect(typeof cp.localPosition[2]).toBe('number');
    });
  });

  it('Test 42: all 12 MOTION_IDS should exist in BLOCKS catalog', () => {
    MOTION_IDS.forEach(id => {
      const found = BLOCKS.some(b => b.id === id);
      expect(found).toBe(true);
    });
  });

  // --- TESTS 43 - 45: setMotionWheelRotation API Stability & Execution ---
  it('Test 43: setMotionWheelRotation function should be exported and executable', () => {
    expect(typeof setMotionWheelRotation).toBe('function');
    expect(() => setMotionWheelRotation('non-existent-instance', Math.PI / 4)).not.toThrow();
  });

  it('Test 44: setMotionWheelRotation should update rotation on registered wheel objects', () => {
    // Setup dummy THREE object structure in registry
    const dummyWheel = {
      userData: { isMotionWheel: true },
      rotation: { z: 0 }
    };
    const dummyGroup = {
      traverse: (cb: (child: any) => void) => cb(dummyWheel)
    };

    if (typeof window !== 'undefined') {
      const reg = new Map();
      reg.set('test_instance_1', dummyGroup);
      (window as any).__orbiBlockGroupRegistry = reg;

      setMotionWheelRotation('test_instance_1', Math.PI / 2);
      expect(dummyWheel.rotation.z).toBeCloseTo(Math.PI / 2);
    }
  });

  it('Test 45: setMotionWheelRotation should handle zero and full rotation loops gracefully', () => {
    expect(() => {
      setMotionWheelRotation('instance_xyz', 0);
      setMotionWheelRotation('instance_xyz', Math.PI * 2);
      setMotionWheelRotation('instance_xyz', -Math.PI);
    }).not.toThrow();
  });

  // --- TEST 46 - 48: Starter Train Blueprint Validation ---
  it('Test 46: ORBI MOTION TRAIN STARTER should contain exactly 14 block instances', () => {
    expect(ORBI_MOTION_TRAIN_STARTER_BLOCKS).toHaveLength(14);
    expect(ORBI_MOTION_TRAIN_STARTER_NAME).toBe('ORBI MOTION TRAIN STARTER');
  });

  it('Test 47: ORBI MOTION TRAIN STARTER should include locomotive components and wagons', () => {
    const ids = ORBI_MOTION_TRAIN_STARTER_BLOCKS.map(b => b.blockDefinitionId);
    // Chasis largo: en el corto, la cabina y la trompa quedaban colgando a los lados
    expect(ids).toContain('motion-02-chassis-2x6');
    expect(ids).toContain('motion-04-front-curved-2x2');
    expect(ids).toContain('motion-05-boiler-curved-2x2');
    expect(ids).toContain('motion-06-train-cab-2x2');
    expect(ids).toContain('motion-07-rounded-roof-2x2');
    expect(ids).toContain('motion-08-chimney-1x1');
    expect(ids).toContain('motion-09-steam-dome-1x1');
    // El vagón ya trae sus ruedas: no lleva otro chasis debajo
    expect(ids.filter(id => id === 'motion-12-open-wagon-2x4')).toHaveLength(2);
    expect(ids).not.toContain('motion-01-chassis-2x4');
  });

  it('Test 48: All block definitions referenced in ORBI MOTION TRAIN STARTER must exist in catalog', () => {
    ORBI_MOTION_TRAIN_STARTER_BLOCKS.forEach(instance => {
      const def = getBlockDefinitionById(instance.blockDefinitionId);
      expect(def).toBeDefined();
    });
  });

});
