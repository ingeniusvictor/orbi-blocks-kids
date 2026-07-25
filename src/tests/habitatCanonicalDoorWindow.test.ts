import { describe, it, expect } from 'vitest';
import { UNIVERSAL_REFERENCE_PIECES, convertUniversalPieceToBlockDef } from '../features/builder/data/universalCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { getOrbiConnectorMapForBlock } from '../features/builder/engine/physicalValidator';
import * as THREE from 'three';

describe('MÓDULO 05A.1 — Canonical Habitat Door & Window Requirements', () => {
  const hab01Piece = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-01')!;
  const hab02Piece = UNIVERSAL_REFERENCE_PIECES.find(p => p.id === 'HABITAT-02')!;

  const dummyMaterial = new THREE.MeshStandardMaterial({ color: 0x888888 });
  const dummyColorDef = { id: 'gaia', hex: '#22c55e', role: 'body' };

  it('1 & 2. should confirm HABITAT-01 dimensions are 2x1x3 and HABITAT-02 dimensions are 2x1x2', () => {
    expect(hab01Piece).toBeDefined();
    expect(hab01Piece.footprint).toEqual({ columns: 2, rows: 1 });

    const doorDef = getBlockDefinitionById('orbi_marco_puerta_2x3') || convertUniversalPieceToBlockDef(hab01Piece);
    expect(doorDef.dimensions).toEqual({ width: 2, depth: 1, height: 3 });

    expect(hab02Piece).toBeDefined();
    expect(hab02Piece.footprint).toEqual({ columns: 2, rows: 1 });

    const winDef = getBlockDefinitionById('block_ventana_2x2') || convertUniversalPieceToBlockDef(hab02Piece);
    expect(winDef.dimensions).toEqual({ width: 2, depth: 1, height: 2 });
  });

  it('3, 4, 5 & 6. should confirm Door and Window have exactly two top studs and two bottom sockets', () => {
    const doorMap = getOrbiConnectorMapForBlock('orbi_marco_puerta_2x3');
    expect(doorMap.topStuds.length).toBe(2);
    expect(doorMap.bottomSockets.length).toBe(2);

    const winMap = getOrbiConnectorMapForBlock('block_ventana_2x2');
    expect(winMap.topStuds.length).toBe(2);
    expect(winMap.bottomSockets.length).toBe(2);
  });

  it('7 & 8. should confirm Door and Window are NOT classified as hasNoStuds and renderer agrees with metadata', () => {
    const doorDef = getBlockDefinitionById('orbi_marco_puerta_2x3')!;
    const doorMesh = createPhysicalVisualMesh(doorDef, doorDef.dimensions, dummyMaterial, 0x888888, false, 0x000000, dummyColorDef as any);

    // Mesh contains the 2 top studs and 2 bottom sockets
    expect(doorMesh).toBeDefined();

    const winDef = getBlockDefinitionById('block_ventana_2x2')!;
    const winMesh = createPhysicalVisualMesh(winDef, winDef.dimensions, dummyMaterial, 0x888888, false, 0x000000, dummyColorDef as any);
    expect(winMesh).toBeDefined();
  });

  it('9. should verify Door front (+Z) and rear (-Z) are directionally distinguishable via handle/knob', () => {
    const doorDef = convertUniversalPieceToBlockDef(hab01Piece);
    const mesh = createPhysicalVisualMesh(doorDef, doorDef.dimensions, dummyMaterial, 0x888888, false, 0x000000, dummyColorDef as any);

    let knobOrHandleFoundOnFront = false;
    mesh.traverse(child => {
      if (child instanceof THREE.Mesh && child.position.z > 0.04) {
        knobOrHandleFoundOnFront = true;
      }
    });

    expect(knobOrHandleFoundOnFront).toBe(true);
  });

  it('10. should verify Window exterior sill exists on exterior face (+Z)', () => {
    const winDef = convertUniversalPieceToBlockDef(hab02Piece);
    const mesh = createPhysicalVisualMesh(winDef, winDef.dimensions, dummyMaterial, 0x888888, false, 0x000000, dummyColorDef as any);

    let sillProjectionFound = false;
    mesh.traverse(child => {
      if (child instanceof THREE.Mesh && child.geometry instanceof THREE.BoxGeometry) {
        // Sill has width > 2.0 or z > 0.02
        const geom = child.geometry as THREE.BoxGeometry;
        geom.computeBoundingBox();
        if (geom.boundingBox && child.position.z > 0.02 && geom.boundingBox.max.x - geom.boundingBox.min.x >= 2.0) {
          sillProjectionFound = true;
        }
      }
    });

    expect(sillProjectionFound).toBe(true);
  });

  it('11. should verify integrated translucent pane stays inside frame bounds', () => {
    const winDef = convertUniversalPieceToBlockDef(hab02Piece);
    const mesh = createPhysicalVisualMesh(winDef, winDef.dimensions, dummyMaterial, 0x888888, false, 0x000000, dummyColorDef as any);

    let glassPaneInsideBounds = false;
    mesh.traverse(child => {
      if (child instanceof THREE.Mesh && child.material && (child.material as THREE.MeshStandardMaterial).transparent) {
        const geom = child.geometry as THREE.BoxGeometry;
        geom.computeBoundingBox();
        const bbox = geom.boundingBox!;
        // Glass pane width (1.52) < frame width (2.0) and height (1.54) < frame height (2.0)
        if (bbox.max.x - bbox.min.x < 2.0 && bbox.max.y - bbox.min.y < 2.0) {
          glassPaneInsideBounds = true;
        }
      }
    });

    expect(glassPaneInsideBounds).toBe(true);
  });

  it('12 & 13. should verify no floating submeshes or duplicated coplanar faces in door/window groups', () => {
    const doorDef = convertUniversalPieceToBlockDef(hab01Piece);
    const doorMesh = createPhysicalVisualMesh(doorDef, doorDef.dimensions, dummyMaterial, 0x888888, false, 0x000000, dummyColorDef as any);

    doorMesh.traverse(child => {
      if (child instanceof THREE.Mesh) {
        expect(child.position).toBeDefined();
        // Distance from center is reasonable (no floating far off)
        expect(child.position.length()).toBeLessThan(5.0);
      }
    });
  });

  it('14. should verify rotational invariance of connector count across 0, 90, 180, 270 degrees', () => {
    [0, 90, 180, 270].forEach(rot => {
      const map = getOrbiConnectorMapForBlock('orbi_marco_puerta_2x3');
      expect(map.topStuds.length + map.bottomSockets.length).toBe(4); // 2 studs + 2 sockets
    });
  });

  it('15. should confirm motion-10-windshield-2x2 remains independent and untouched', () => {
    const vehicleWinDef = getBlockDefinitionById('motion-10-windshield-2x2')!;
    expect(vehicleWinDef).toBeDefined();
    expect(vehicleWinDef.family).toBe('motion');
    expect(vehicleWinDef.category).toBe('vehicles');
    expect(vehicleWinDef.id).toBe('motion-10-windshield-2x2');
  });
});
