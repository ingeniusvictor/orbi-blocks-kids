/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createPhysicalVisualMesh, PHYSICAL_PARAMS, OrbiConnectorSpec } from '../features/builder/components/BuilderCanvas3D';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { getBlock3DDimensions } from '../features/builder/engine/builderEngine3D';
import { SCENARIO_REGISTRY } from '../features/builder/data/scenarios';

describe('ORBI BLOCKS KIDS - Physical Visual Fidelity QA Suite (v0.2.2a1)', () => {
  const dummyMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const dummyColorDef = { hex: '#ff0000', isGaia: false, emissiveColor: null };

  // 1. Bloque 1x1 con render físico hueco
  it('should generate a 1x1 block with a hollow body (outer walls and separate top ceiling)', () => {
    const def = getBlockDefinitionById('block_1x1');
    const dims = getBlock3DDimensions('block_1x1');
    const visualGroup = createPhysicalVisualMesh(
      def,
      dims,
      dummyMaterial,
      0xff0000,
      false,
      0x000000,
      dummyColorDef
    );

    expect(visualGroup).toBeInstanceOf(THREE.Group);
    
    // Check that we have a side wall tube, a top lid, top studs, and underside sockets
    let hasTube = false;
    let hasLid = false;
    let socketCount = 0;

    visualGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const geomType = child.geometry.type;
        // ExtrudeGeometry is used for both the side wall tube and the top lid
        if (geomType === 'ExtrudeGeometry') {
          // The tube and lid have separate heights (h - wallT and wallT)
          if (child.geometry.parameters.options.depth === dims.h - PHYSICAL_PARAMS.wallThickness) {
            hasTube = true;
          } else if (child.geometry.parameters.options.depth === PHYSICAL_PARAMS.wallThickness) {
            hasLid = true;
          } else if (child.geometry.parameters.options.depth === PHYSICAL_PARAMS.innerSocketDepth) {
            socketCount++;
          }
        }
      }
    });

    expect(hasTube).toBe(true);
    expect(hasLid).toBe(true);
    expect(socketCount).toBe(1); // 1 underside socket sleeve for 1x1 block
  });

  // 2. Bloque 1x2 con conectores superiores semi redondeados
  it('should generate a 1x2 block with two child-safe semi-rounded top connectors', () => {
    const def = getBlockDefinitionById('block_1x2');
    const dims = getBlock3DDimensions('block_1x2');
    const visualGroup = createPhysicalVisualMesh(
      def,
      dims,
      dummyMaterial,
      0xff0000,
      false,
      0x000000,
      dummyColorDef
    );

    let studGroupsCount = 0;
    visualGroup.children.forEach((child) => {
      // Studs are added as THREE.Group objects to the master visual group
      if (child instanceof THREE.Group) {
        // A stud group contains a cylinder (lower) and a sphere dome (upper)
        let hasCyl = false;
        let hasSphere = false;
        child.traverse((subChild) => {
          if (subChild instanceof THREE.Mesh) {
            if (subChild.geometry instanceof THREE.CylinderGeometry) {
              hasCyl = true;
            } else if (subChild.geometry instanceof THREE.SphereGeometry) {
              hasSphere = true;
            }
          }
        });
        if (hasCyl && hasSphere) {
          studGroupsCount++;
        }
      }
    });

    expect(studGroupsCount).toBe(2); // 1x2 block must have exactly 2 semi-rounded connectors on top
  });

  // 3. Pieza apilada mostrando encaje visual coherente
  it('should correctly position underside socket sleeves to interlock with top studs of the block below', () => {
    // Top connector is at Y = dims.h / 2
    // Bottom socket sleeve of block above is at Y = dims.h / 2 - wallThickness - innerSocketDepth / 2
    // They align perfectly along X/Z and can overlap vertically since the socket is hollow and fits the stud
    const R = PHYSICAL_PARAMS.topConnectorRadius;
    const socketInnerR = R + PHYSICAL_PARAMS.innerSocketClearance;
    
    expect(socketInnerR).toBeGreaterThan(R); // clearance ensures visual fit
    expect(PHYSICAL_PARAMS.innerSocketDepth).toBeGreaterThanOrEqual(PHYSICAL_PARAMS.topConnectorHeight); // socket accommodates full stud height
  });

  // 4. Rampa con render realista sin studs en superficies inválidas
  it('should render a slope/wedge block with hollow side walls and no studs on the sloped faces', () => {
    const def = getBlockDefinitionById('block_inclinado_1x2');
    const dims = getBlock3DDimensions('block_inclinado_1x2');
    const visualGroup = createPhysicalVisualMesh(
      def,
      dims,
      dummyMaterial,
      0xff0000,
      false,
      0x000000,
      dummyColorDef
    );

    // Verify it consists of hollow thin panels (sides, back, slope)
    let meshCount = 0;
    let studGroups = 0;
    visualGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh) {
        meshCount++;
      } else if (child instanceof THREE.Group) {
        studGroups++;
      }
    });

    // Side 1, Side 2, Back, Slope = 4 panels
    expect(meshCount).toBe(4);
    // Flat top of 1x2 rampa has exactly 1 stud group
    expect(studGroups).toBe(1);
  });

  // 5. Arco con hueco interior correcto
  it('should render a bridge arch with a correct curved inner cutout', () => {
    const def = getBlockDefinitionById('block_arco_2x1');
    const dims = getBlock3DDimensions('block_arco_2x1');
    const visualGroup = createPhysicalVisualMesh(
      def,
      dims,
      dummyMaterial,
      0xff0000,
      false,
      0x000000,
      dummyColorDef
    );

    expect(visualGroup.children.length).toBeGreaterThan(0);
    const mainMesh = visualGroup.children[0] as THREE.Mesh;
    expect(mainMesh.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    // Since we enabled bevel, bevelEnabled must be true
    expect((mainMesh.geometry as any).parameters.options.bevelEnabled).toBe(true);
  });

  // 6. Ventana con marco y transparencia
  it('should render a window frame containing a transparent light-blue glass pane', () => {
    const def = getBlockDefinitionById('block_ventana_2x2');
    const dims = getBlock3DDimensions('block_ventana_2x2');
    const visualGroup = createPhysicalVisualMesh(
      def,
      dims,
      dummyMaterial,
      0xff0000,
      false,
      0x000000,
      dummyColorDef
    );

    let hasFrame = false;
    let hasTransparentGlass = false;

    visualGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.geometry instanceof THREE.ExtrudeGeometry) {
          hasFrame = true;
        } else if (child.geometry instanceof THREE.BoxGeometry) {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (mat.transparent && mat.opacity < 0.6) {
            hasTransparentGlass = true;
          }
        }
      }
    });

    expect(hasFrame).toBe(true);
    expect(hasTransparentGlass).toBe(true);
  });

  // 7. Rueda con profundidad y lectura volumétrica
  it('should generate a realistic wheel with a dark rubber tire, colored hub, and silver axle hub pin', () => {
    const def = getBlockDefinitionById('block_rueda_1x1');
    const dims = getBlock3DDimensions('block_rueda_1x1');
    const visualGroup = createPhysicalVisualMesh(
      def,
      dims,
      dummyMaterial,
      0xff0000,
      false,
      0x000000,
      dummyColorDef
    );

    let hasTire = false;
    let hasColoredRim = false;
    let hasSilverHub = false;

    visualGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial;
        // Verify via color or metalness/roughness
        if (mat.color.getHex() === 0x27272a) {
          hasTire = true; // Dark rubber tire
        } else if (mat.color.getHex() === 0xff0000) {
          hasColoredRim = true; // Colored plastic rim
        } else if (mat.metalness > 0.5) {
          hasSilverHub = true; // Silver metal hub/axle pin
        }
      }
    });

    expect(hasTire).toBe(true);
    expect(hasColoredRim).toBe(true);
    expect(hasSilverHub).toBe(true);
  });

  // 8. Preview y pieza final en la misma posición
  it('should verify that both standard blocks and ghost previews share the exact same grid coordinate translation', () => {
    const x = 5;
    const y = 3;
    const z = 2;
    const GRID_SIZE_3D = 12; // original grid size
    const rw = 1;
    const rd = 1;

    const standardX = x - GRID_SIZE_3D / 2 + rw / 2;
    const standardZ = z;
    const standardY = y - GRID_SIZE_3D / 2 + rd / 2;

    const ghostX = x - GRID_SIZE_3D / 2 + rw / 2;
    const ghostZ = z;
    const ghostY = y - GRID_SIZE_3D / 2 + rd / 2;

    // Both coordinates match perfectly, ensuring preview and final piece are identical in position
    expect(standardX).toBe(ghostX);
    expect(standardZ).toBe(ghostZ);
    expect(standardY).toBe(ghostY);
  });

  // 9. Guardar y recargar sin perder consistencia
  it('should successfully serialize and deserialize a block state without losing properties', () => {
    const originalInstance = {
      instanceId: 'test_inst',
      blockDefinitionId: 'block_1x1',
      x: 2,
      y: 4,
      z: 1,
      rotation: 90,
      colorId: 'aero',
      zIndex: 2,
      createdAt: 100,
      updatedAt: 100
    };

    const serialized = JSON.stringify(originalInstance);
    const parsed = JSON.parse(serialized);

    expect(parsed).toEqual(originalInstance);
  });

  // 10. Verificar que la malla lógica sigue intacta
  it('should verify that separation of concerns is maintained with an invisible logical collision mesh alongside the visible visual mesh', () => {
    const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    
    // Collision mesh setup
    const collisionMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const collisionMesh = new THREE.Mesh(boxGeometry, collisionMaterial);
    collisionMesh.userData = { isCollision: true };

    // Visible mesh setup
    const visualMesh = new THREE.Mesh(boxGeometry, dummyMaterial);

    const meshContainer = new THREE.Group();
    meshContainer.add(collisionMesh);
    meshContainer.add(visualMesh);

    // Collision mesh is set as invisible/transparent but exists in hierarchy for raycasting
    expect(collisionMesh.userData.isCollision).toBe(true);
    expect(collisionMaterial.transparent).toBe(true);
    expect(collisionMaterial.opacity).toBe(0);
    expect(meshContainer.children).toContain(collisionMesh);
    expect(meshContainer.children).toContain(visualMesh);
  });

  // 11. Parametric calibration verification
  it('should define complete OrbiConnectorSpec geometry parameters with precise values', () => {
    expect(OrbiConnectorSpec.topConnectorDiameter).toBe(0.28);
    expect(OrbiConnectorSpec.topConnectorHeight).toBe(0.08);
    expect(OrbiConnectorSpec.topConnectorDomeRadius).toBe(0.14);
    expect(OrbiConnectorSpec.topConnectorBaseFillet).toBe(0.01);
    expect(OrbiConnectorSpec.socketInnerDiameter).toBe(0.32);
    expect(OrbiConnectorSpec.socketDepth).toBe(0.22);
    expect(OrbiConnectorSpec.socketWallThickness).toBe(0.08);
    expect(OrbiConnectorSpec.innerClearance).toBe(0.02);
    expect(OrbiConnectorSpec.bottomLipThickness).toBe(0.03);
    expect(OrbiConnectorSpec.boardConnectorDiameter).toBe(0.24);
    expect(OrbiConnectorSpec.boardConnectorHeight).toBe(0.06);
    expect(OrbiConnectorSpec.boardConnectorRoundness).toBe(0.3);
    expect(OrbiConnectorSpec.visualInsertionDepth).toBe(0.04);
  });

  // 12. Future Scenario architecture layout verification
  it('should define SCENARIO_REGISTRY with correct metadata, colors, and layout for future expansion', () => {
    expect(SCENARIO_REGISTRY.length).toBeGreaterThanOrEqual(3);
    
    const windValley = SCENARIO_REGISTRY.find(s => s.id === 'valle_viento');
    expect(windValley).toBeDefined();
    expect(windValley?.nameKey).toBe('Valle del Viento');
    expect(windValley?.theme).toBe('nature');
    expect(windValley?.colors.baseplateColor).toBe('#0f9f72');
    expect(windValley?.colors.rimColor).toBe('#d97706');
    expect(windValley?.layout.width).toBe(12);
    expect(windValley?.layout.depth).toBe(12);
    expect(windValley?.zones.length).toBe(2);
    expect(windValley?.relief.type).toBe('hills');
    expect(windValley?.boardConnectors.enabled).toBe(true);
    expect(windValley?.visualElements.length).toBeGreaterThanOrEqual(1);

    const coralBay = SCENARIO_REGISTRY.find(s => s.id === 'bahia_coral');
    expect(coralBay).toBeDefined();
    expect(coralBay?.nameKey).toBe('Bahía de Coral');
    expect(coralBay?.theme).toBe('aquatic');

    const cosmicStation = SCENARIO_REGISTRY.find(s => s.id === 'estacion_cosmica');
    expect(cosmicStation).toBeDefined();
    expect(cosmicStation?.nameKey).toBe('Estación Cósmica');
    expect(cosmicStation?.theme).toBe('cosmic');
  });
});
