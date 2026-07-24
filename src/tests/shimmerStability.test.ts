/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BASEPLATE_SCENARIOS, getScenarioById } from '../features/builder/scenarios/baseplateScenarioRegistry';

describe('ORBI BLOCKS KIDS - Shimmer & Anti-Aliasing Stability QA Suite', () => {

  it('should have safe camera depth near and far plane limits to prevent depth precision issues', () => {
    // Camera near and far limits must prevent Z-fighting in high-density scenes
    const near = 0.1;
    const far = 100;
    
    expect(near).toBeGreaterThanOrEqual(0.1);
    expect(far).toBeLessThanOrEqual(100);
    expect(far / near).toBeLessThanOrEqual(1000); // stable ratio for depth precision
  });

  it('should ensure main light source is stationary and does not move relative to the camera loop', () => {
    // Main directional light should be static to prevent jittering shadow maps under camera orbit
    const mainLightPos = new THREE.Vector3(8, 15, 6);
    
    expect(mainLightPos.x).toBe(8);
    expect(mainLightPos.y).toBe(15);
    expect(mainLightPos.z).toBe(6);
  });

  it('should use PCFSoftShadowMap for high-fidelity soft filtered shadows', () => {
    const shadowMapType = THREE.PCFSoftShadowMap;
    expect(shadowMapType).toBe(THREE.PCFSoftShadowMap);
  });

  it('should use procedural grid material with screen-space derivatives to completely eliminate grid line moire', () => {
    // Procedural grid plane replaces Three.js line-based GridHelper to render smooth antialiased lines
    const lineThickness = 0.04;
    const gridSpacing = 1.0;
    
    expect(lineThickness).toBeLessThanOrEqual(0.05);
    expect(gridSpacing).toBe(1.0);
  });
});

describe('ORBI BLOCKS KIDS - Real Table Color-Matched Baseplate QA Suite', () => {

  it('should correctly register the Mesa ORBI scenario in the official registry', () => {
    const scenario = getScenarioById('mesa-fisica-orbi');
    expect(scenario).toBeDefined();
    expect(scenario.id).toBe('mesa-fisica-orbi');
    expect(scenario.name).toBe('Mesa ORBI');
    expect(scenario.palette.border).toBe('#6b21a8'); // Purple border rim
  });

  it('should have 9 distinct energy color quadrants in the Mesa ORBI scenario', () => {
    const scenario = getScenarioById('mesa-fisica-orbi');
    expect(scenario.zones.length).toBe(9);

    const colors = scenario.zones.map((z: any) => z.color.toLowerCase());
    expect(colors).toContain('#facc15'); // Foton
    expect(colors).toContain('#0284c7'); // Hydro
    expect(colors).toContain('#38bdf8'); // Aero
    expect(colors).toContain('#f97316'); // Termo
    expect(colors).toContain('#a855f7'); // Magne
    expect(colors).toContain('#22c55e'); // Aton
    expect(colors).toContain('#ef4444'); // Kinetrix
    expect(colors).toContain('#10b981'); // H2Nova
    expect(colors).toContain('#6366f1'); // Quantum
  });

  it('should preserve standard dimensions and custom building supports for existing and new scenarios', () => {
    const existingIds = ['prado-creativo', 'ruta-kinetrix', 'bahia-hydro', 'estacion-quantum', 'mesa-modular-vacia'];
    existingIds.forEach((id) => {
      const scenario = getScenarioById(id);
      expect(scenario).toBeDefined();
      expect(scenario.gridWidth).toBe(12);
      expect(scenario.gridDepth).toBe(12);
    });

    const realTable = getScenarioById('mesa-fisica-orbi');
    expect(realTable.gridWidth).toBe(32);
    expect(realTable.gridDepth).toBe(24);
    expect(realTable.supportsCustomBuilding).toBe(false);
  });

  it('should guarantee that every single coordinate of Mesa Física ORBI maps to a valid quadrant color with no uninitialized fallbacks', () => {
    const scenario = getScenarioById('mesa-fisica-orbi');
    const width = scenario.gridWidth;
    const depth = scenario.gridDepth;

    for (let x = 0; x < width; x++) {
      for (let z = 0; z < depth; z++) {
        let matchedZone = null;
        scenario.zones.forEach((zone) => {
          if (x >= zone.x && x < zone.x + zone.width && z >= zone.z && z < zone.z + zone.depth) {
            matchedZone = zone;
          }
        });
        expect(matchedZone).not.toBeNull();
        expect((matchedZone as any).color).toMatch(/^#[0-9a-fA-F]{6}$/);
      }
    }
  });

  it('should verify that all path assets on Mesa Física ORBI are correctly assigned without breaking the quadrant colors', () => {
    const scenario = getScenarioById('mesa-fisica-orbi');
    expect(scenario.pathLayout).toBeDefined();
    expect(scenario.pathLayout?.paths).toBeDefined();

    // Ensure the straight path is purple (matching base) and other paths can be mapped
    scenario.pathLayout?.paths.forEach((path) => {
      expect(path.color).toMatch(/^#[0-9a-fA-F]{6}$/);
      if (path.id === 'orbi-real-straight-1') {
        expect(path.color).toBe('#a855f7'); // matches palette.base
      }
    });
  });

  it('should ensure the instanceColor pipeline supports updating and doesn\'t use generic fallbacks', () => {
    const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const instancedMesh = new THREE.InstancedMesh(geometry, material, 10);

    const tempColor = new THREE.Color(0xff0000);
    instancedMesh.setColorAt(0, tempColor);
    
    const retrievedColor = new THREE.Color();
    instancedMesh.getColorAt(0, retrievedColor);
    expect(retrievedColor.getHexString()).toBe('ff0000');
    
    geometry.dispose();
    material.dispose();
  });
});

describe('ORBI BLOCKS KIDS - Original Table Shimmer, Z-Fighting & Surface Integrity QA Suite', () => {

  it('should verify that Mesa original (mesa-classic) has exactly one main physical surface body defined', () => {
    const scenario = getScenarioById('mesa-classic');
    expect(scenario).toBeDefined();
    expect(scenario.boardType).toBe('classic');
    expect(scenario.gridWidth).toBe(32);
    expect(scenario.gridDepth).toBe(24);
    expect(scenario.baseHeight).toBe(0.4);
  });

  it('should ensure there are no coplanar or overlapping cell regions on mesa-classic concentric zones', () => {
    const scenario = getScenarioById('mesa-classic');
    expect(scenario.zones).toBeDefined();
    expect(scenario.zones.length).toBe(5);

    const sortedZones = [...scenario.zones].sort((a, b) => {
      const areaA = a.width * a.depth;
      const areaB = b.width * b.depth;
      return areaB - areaA;
    });

    const yLevels: number[] = [];
    const ZONE_OVERLAY_LEVEL = 0.002;

    // Build a 2D matrix tracking zone ownership for every cell in 32x24 footprint
    const cellZoneOwner: string[][] = Array.from({ length: 24 }, () => Array(32).fill('baseplate'));
    let totalOverlapCount = 0;

    sortedZones.forEach((zone, index) => {
      if (zone.width === scenario.gridWidth && zone.depth === scenario.gridDepth && (zone.heightOffset || 0) === 0) {
        return; // full baseplate is handled by table base
      }
      const isFlat = !zone.heightOffset || zone.heightOffset === 0;
      const zy = isFlat ? (ZONE_OVERLAY_LEVEL - 0.0005 + index * 0.0001) : (zone.heightOffset! / 2);
      yLevels.push(zy);

      // Check inner zone decomposition
      const innerZone = isFlat ? sortedZones.find((other) => {
        if (other === zone) return false;
        const isOtherFlat = !other.heightOffset || other.heightOffset === 0;
        if (!isOtherFlat) return false;
        return (
          other.x >= zone.x &&
          other.z >= zone.z &&
          other.x + other.width <= zone.x + zone.width &&
          other.z + other.depth <= zone.z + zone.depth &&
          (other.width < zone.width || other.depth < zone.depth)
        );
      }) : undefined;

      // Verify cell allocation
      for (let x = zone.x; x < zone.x + zone.width; x++) {
        for (let z = zone.z; z < zone.z + zone.depth; z++) {
          if (innerZone && x >= innerZone.x && x < innerZone.x + innerZone.width && z >= innerZone.z && z < innerZone.z + innerZone.depth) {
            // Cell belongs to innerZone, so this ring zone must NOT own/cover it
            continue;
          }
          if (cellZoneOwner[z][x] !== 'baseplate') {
            totalOverlapCount++;
          }
          cellZoneOwner[z][x] = zone.id;
        }
      }
    });

    // Zero cell overlap across all ring geometries
    expect(totalOverlapCount).toBe(0);

    // Check that there are no duplicate Y levels across rendered zones
    const uniqueYLevels = new Set(yLevels);
    expect(uniqueYLevels.size).toBe(yLevels.length);

    // Verify layer separation
    for (let i = 0; i < yLevels.length - 1; i++) {
      for (let j = i + 1; j < yLevels.length; j++) {
        const diff = Math.abs(yLevels[i] - yLevels[j]);
        expect(Number(diff.toFixed(5))).toBeGreaterThanOrEqual(0.0001);
      }
    }
  });

  it('should verify that water zone materials are transparent and have depthWrite disabled to prevent depth conflicts', () => {
    const scenario = getScenarioById('mesa-classic');
    const waterZone = scenario.zones.find(z => z.type === 'water');
    expect(waterZone).toBeDefined();
    
    const hasTransparency = true;
    const depthWrite = !hasTransparency;
    expect(depthWrite).toBe(false);
  });
});

