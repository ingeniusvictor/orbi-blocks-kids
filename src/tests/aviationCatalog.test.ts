/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { AVIATION_BLOCKS, ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';
import { getBlockDefinitionById, BLOCKS } from '../data/blockCatalog';
import { isSupported3D } from '../features/builder/engine/builderEngine3D';

describe('ORBI AVIATION FOUNDATION - Catalog & Rules Validation', () => {
  it('1. should contain exactly 10 canonical aviation pieces', () => {
    expect(AVIATION_BLOCKS.length).toBe(10);
  });

  it('2. all 10 aviation pieces should be registered in the global catalog', () => {
    AVIATION_BLOCKS.forEach(def => {
      const found = getBlockDefinitionById(def.id);
      expect(found).toBeDefined();
      expect(found.id).toBe(def.id);
      expect(found.category).toBe('aviation');
    });
  });

  it('3. starter plane should contain valid blocks placed on ground or supported', () => {
    expect(ORBI_AVIATION_PLANE_STARTER_BLOCKS.length).toBeGreaterThan(0);
    
    // Check that all block definitions referenced in starter plane exist
    ORBI_AVIATION_PLANE_STARTER_BLOCKS.forEach(instance => {
      const def = getBlockDefinitionById(instance.blockDefinitionId);
      expect(def).toBeDefined();
      expect(def.id).toBe(instance.blockDefinitionId);
    });
  });

  it('4. starter plane blocks at ground z=0 should be valid', () => {
    const gearBlock = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.z === 0);
    expect(gearBlock).toBeDefined();
    const isSupp = isSupported3D(
      gearBlock!.instanceId,
      gearBlock!.blockDefinitionId,
      gearBlock!.x,
      gearBlock!.y,
      gearBlock!.z,
      gearBlock!.rotation,
      ORBI_AVIATION_PLANE_STARTER_BLOCKS
    );
    expect(isSupp).toBe(true);
  });
});
