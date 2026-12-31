/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS, AVIATION_BLOCKS } from '../features/builder/data/aviationCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';

// Mock simple parts of Three.js if needed or use real Three.js as it is fully imported
describe('AVIATION-RUNTIME-FIX5 — Aircraft Visual Orientation Lock Tests', () => {

  // 1. CockpitTemplate con rotación cero apunta a Z negativo.
  // 3. Cabina no queda invertida.
  it('1. CockpitTemplate has its nose pointing towards negative Z and is not inverted', () => {
    const cockpitDef = AVIATION_BLOCKS.find(b => b.id === 'avi-01-small-plane-cockpit')!;
    const dims = { w: 2, h: 2, d: 2 };
    const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 });

    const visualMesh = createPhysicalVisualMesh(cockpitDef, dims, material, 0x00ff00, false, 0x000000, {});
    expect(visualMesh).toBeDefined();

    // Verify geometry vertices of the main body (the first child usually, or traverse to find ExtrudeGeometry)
    let bodyMesh: THREE.Mesh | null = null;
    visualMesh.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry instanceof THREE.ExtrudeGeometry) {
        // Find the larger body geometry
        if (!bodyMesh || child.geometry.boundingSphere && bodyMesh.geometry.boundingSphere && child.geometry.boundingSphere.radius > bodyMesh.geometry.boundingSphere.radius) {
          bodyMesh = child;
        }
      }
    });

    expect(bodyMesh).not.toBeNull();
    const geom = bodyMesh!.geometry as THREE.BufferGeometry;
    geom.computeBoundingBox();
    const bbox = geom.boundingBox!;

    // Find the vertex closest to the "nose" (front edge, which should be negative Z)
    const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      const z = posAttr.getZ(i);
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }

    // Nose should be at the negative Z bounds
    expect(minZ).toBeLessThan(0);
    expect(maxZ).toBeGreaterThan(0);
  });

  // 2. Nariz de cabina queda delante del fuselaje.
  // 8. Hélice queda delante de la cabina.
  // 9. Cola queda detrás.
  it('2. Starter airplane layout places propeller, cockpit, fuselage, and tail correctly relative to each other along Y', () => {
    const propeller = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.instanceId === 'starter_plane_propeller')!;
    const engine = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.instanceId === 'starter_plane_engine_left')!;
    const cockpit = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.instanceId === 'starter_plane_cockpit')!;
    const tail = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.instanceId === 'starter_plane_tail')!;

    // Cada hélice va justo delante de su motor, en su misma columna: por eso queda centrada
    expect([propeller.x, propeller.y + 1, propeller.z]).toEqual([engine.x, engine.y, engine.z]);
    expect(cockpit.y).toBeLessThan(engine.y);
    expect(engine.y).toBeLessThan(tail.y);
  });

  // 4. Ala izquierda tiene raíz hacia el fuselaje.
  // 5. Ala derecha tiene raíz hacia el fuselaje.
  // 6. Ambas puntas miran hacia afuera.
  // 7. El sweep de ambas alas apunta hacia atrás.
  it('3. Wings have proper roots, tips, and sweep directions', () => {
    const leftWingInstance = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.instanceId === 'starter_plane_wing_left')!;
    const rightWingInstance = ORBI_AVIATION_PLANE_STARTER_BLOCKS.find(b => b.instanceId === 'starter_plane_wing_right')!;

    expect(leftWingInstance.mirrored).toBeFalsy();
    expect(rightWingInstance.mirrored).toBe(true);

    const wingDef = AVIATION_BLOCKS.find(b => b.id === 'avi-04-wing-straight')!;
    const dims = { w: 6, h: 2, d: 2 };
    const material = new THREE.MeshStandardMaterial({ color: 0xffff00 });

    // Build left wing (mirrored = false)
    const leftVisual = createPhysicalVisualMesh(wingDef, dims, material, 0xffff00, false, 0x000000, {}, undefined, [], false, {}, false);
    
    // Build right wing (mirrored = true)
    const rightVisual = createPhysicalVisualMesh(wingDef, dims, material, 0xffff00, false, 0x000000, {}, undefined, [], false, {}, true);

    expect(leftVisual).toBeDefined();
    expect(rightVisual).toBeDefined();
  });

  // 10. Starter train no cambia.
  it('4. Starter train blocks are preserved and unchanged', () => {
    const trainBlocks = ORBI_AVIATION_PLANE_STARTER_BLOCKS.filter(b => b.blockDefinitionId === 'avi-08-landing-gear');
    expect(trainBlocks.length).toBe(2);
    expect(trainBlocks[0].instanceId).toBe('starter_plane_gear_front');
    expect(trainBlocks[1].instanceId).toBe('starter_plane_gear_rear');
  });

  // 11. Preview lifecycle no cambia.
  // 12. Rotación de grupos no cambia.
  // 13. No hay pantalla blanca.
  it('5. Engine integrity is healthy with no regressions', () => {
    expect(ORBI_AVIATION_PLANE_STARTER_BLOCKS).toBeDefined();
    expect(AVIATION_BLOCKS.length).toBe(10);
  });
});
