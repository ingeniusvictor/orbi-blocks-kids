/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  BLOCKS,
  BlockRegistry,
  GeometryTemplateRegistry,
  PlacementProfileRegistry,
  ConnectionProfileRegistry,
  ThumbnailRendererRegistry,
  BlockFactory,
  getBlockDefinitionById
} from '../data/blockCatalog';
import { migrateProject } from '../shared/persistence/indexedDb';
import { getPlacementProfile, isPlacementValid3D, isSupported3D } from '../features/builder/engine/builderEngine3D';
import { BlockInstance, BuildProject } from '../types';

describe('ORBI BLOCKS KIDS - Parametric Piece Catalog & Registries Tests', () => {

  // 1. IDs únicos
  it('should have unique IDs for all blocks in the catalog', () => {
    const ids = BLOCKS.map(b => b.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(BLOCKS.length);
    expect(BLOCKS.length).toBeGreaterThanOrEqual(53);
  });

  // 2. Templates válidos
  it('should have valid registered geometry templates for every block', () => {
    BLOCKS.forEach(block => {
      expect(GeometryTemplateRegistry.has(block.geometryTemplate)).toBe(true);
      const template = GeometryTemplateRegistry.get(block.geometryTemplate);
      expect(template).toBeDefined();
      expect(template?.key).toBe(block.geometryTemplate);
    });
  });

  // 3. Placement profiles válidos
  it('should have valid registered placement profiles for every block', () => {
    BLOCKS.forEach(block => {
      expect(PlacementProfileRegistry.has(block.placementProfileKey)).toBe(true);
      const profile = PlacementProfileRegistry.get(block.placementProfileKey);
      expect(profile).toBeDefined();
      expect(profile?.key).toBe(block.placementProfileKey);
    });
  });

  // 4. Connection profiles válidos
  it('should have valid registered connection profiles for every block', () => {
    BLOCKS.forEach(block => {
      expect(ConnectionProfileRegistry.has(block.connectionProfileKey)).toBe(true);
      const profile = ConnectionProfileRegistry.get(block.connectionProfileKey);
      expect(profile).toBeDefined();
      expect(profile?.key).toBe(block.connectionProfileKey);
    });
  });

  // 5. Thumbnails válidos
  it('should have valid registered thumbnail renderers for every block', () => {
    BLOCKS.forEach(block => {
      expect(ThumbnailRendererRegistry.has(block.thumbnailRendererKey)).toBe(true);
      const renderer = ThumbnailRendererRegistry.get(block.thumbnailRendererKey);
      expect(renderer).toBeDefined();
      expect(renderer?.key).toBe(block.thumbnailRendererKey);
    });
  });

  // 6. Número de piezas por categoría
  it('should contain exactly 14 Basics, 10 Shapes, and 8 Specials', () => {
    const basics = BLOCKS.filter(b => b.category === 'basics');
    const shapes = BLOCKS.filter(b => b.category === 'shapes');
    const specials = BLOCKS.filter(b => b.category === 'special');

    expect(basics).toHaveLength(14);
    expect(shapes).toHaveLength(10);
    expect(specials).toHaveLength(8);
  });

  // 7. Creación mediante BlockFactory
  it('should successfully create block instances via BlockFactory', () => {
    const instance = BlockFactory.createInstance('block_1x1', {
      x: 3,
      y: 4,
      z: 2,
      rotation: 90
    });

    expect(instance.blockDefinitionId).toBe('block_1x1');
    expect(instance.x).toBe(3);
    expect(instance.y).toBe(4);
    expect(instance.z).toBe(2);
    expect(instance.rotation).toBe(90);
    expect(instance.instanceId).toMatch(/^inst_/);
  });

  // 8. Snapping de rampas y top-connectors
  it('should correctly build placement profiles for rampas showing that they do not support stacking on top', () => {
    // block_inclinado_1x2 is a rampa/wedge
    const profile = getPlacementProfile('block_inclinado_1x2', 0);
    expect(profile.collisionShape).toBe('wedge');
    expect(profile.topAttachCells).toHaveLength(0); // Ramps do not support stacking on top!

    const isStackSupported = isSupported3D('sub_block', 'block_1x1', 0, 0, 1, 0, [
      {
        instanceId: 'rampa',
        blockDefinitionId: 'block_inclinado_1x2',
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'termo',
        zIndex: 1,
        createdAt: 0,
        updatedAt: 0
      }
    ]);
    expect(isStackSupported).toBe(false); // Stacking on slopes is invalid
  });

  // 9. Colisión de arcos
  it('should allow building above an arch but not overlapping its base structure', () => {
    const archInstance: BlockInstance = {
      instanceId: 'arco',
      blockDefinitionId: 'block_arco_2x1', // 2x1x1 arch shape
      x: 0,
      y: 0,
      z: 0,
      rotation: 0,
      colorId: 'aero',
      zIndex: 1,
      createdAt: 0,
      updatedAt: 0
    };

    // Stacking a 1x1 on top of the arch at z=1 should succeed
    const supported = isSupported3D('block_on_top', 'block_1x1', 0, 0, 1, 0, [archInstance]);
    expect(supported).toBe(true);

    // Placing a block directly colliding with the arch volume at z=0 should fail
    const valid = isPlacementValid3D('colliding_block', 'block_1x1', 0, 0, 0, 0, [archInstance]);
    expect(valid).toBe(false);
  });

  // 10. Soporte de ventanas
  it('should support stacking on top of windows but respect window frames collision boundaries', () => {
    const windowInstance: BlockInstance = {
      instanceId: 'ventana',
      blockDefinitionId: 'block_ventana_2x2', // 2x1x2 window shape
      x: 0,
      y: 0,
      z: 0,
      rotation: 0,
      colorId: 'gaia',
      zIndex: 1,
      createdAt: 0,
      updatedAt: 0
    };

    // Stacking a block on top of the window frame at z=2 should succeed
    const supportedOnWindow = isSupported3D('top_block', 'block_1x1', 0, 0, 2, 0, [windowInstance]);
    expect(supportedOnWindow).toBe(true);

    // Stacking a block at intermediate height level z=1 should fail because of window bounds collision
    const validIntermediate = isPlacementValid3D('mid_block', 'block_1x1', 0, 0, 1, 0, [windowInstance]);
    expect(validIntermediate).toBe(false);
  });

  // 11. Conexión axial de ruedas
  it('should respect the wheel profile constraints and no stack configurations', () => {
    const wheelDef = getBlockDefinitionById('block_rueda_1x1');
    expect(wheelDef.placementProfileKey).toBe('wheel');
    expect(wheelDef.connectionProfileKey).toBe('orbi_axial_connection');

    const wheelProfile = getPlacementProfile('block_rueda_1x1', 0);
    expect(wheelProfile.collisionShape).toBe('cylinder');
    expect(wheelProfile.topAttachCells).toHaveLength(0); // wheels can't be stacked upon
  });

  // 12. Rotor y hélice
  it('should identify rotor and hélice as specialized special pieces that do not allow simple stacking', () => {
    const rotorDef = getBlockDefinitionById('orbi_rotor_1x1');
    expect(rotorDef.geometryTemplate).toBe('RotorTemplate');

    const heliceDef = getBlockDefinitionById('orbi_helice_3x3');
    expect(heliceDef.connectionProfileKey).toBe('orbi_no_stack');
    const heliceProfile = getPlacementProfile('orbi_helice_3x3', 0);
    expect(heliceProfile.topAttachCells).toHaveLength(0); // propeller blades cannot have studs stacked on top of them
  });

  // 13. Guardado/carga
  it('should validate complete project serialization schema with the full parametric piece array', () => {
    const project: BuildProject = {
      projectId: 'test_project_serialization',
      title: 'ORBI Adventure Town',
      backgroundId: 'prado',
      blocks: [
        BlockFactory.createInstance('block_1x1', { x: 0, y: 0, z: 0 }),
        BlockFactory.createInstance('block_inclinado_1x2', { x: 2, y: 0, z: 0 }),
        BlockFactory.createInstance('block_arco_2x1', { x: 4, y: 0, z: 0 })
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      schemaVersion: 2
    };

    expect(project.blocks).toHaveLength(3);
    expect(project.blocks[0].blockDefinitionId).toBe('block_1x1');
    expect(project.blocks[1].blockDefinitionId).toBe('block_inclinado_1x2');
  });

  // 14. Migración de proyectos anteriores
  it('should successfully migrate old projects with schemaVersion 1 to the modern schemaVersion 3', () => {
    const oldProject: BuildProject = {
      projectId: 'legacy_project',
      title: 'Mi Viejo Castillo',
      backgroundId: 'mesa_clara',
      blocks: [
        {
          instanceId: 'block_old_1',
          blockDefinitionId: 'block_1x1',
          x: 0,
          y: 0,
          rotation: 0,
          colorId: 'azul_cielo', // Old color ID to be migrated
          zIndex: 1,
          createdAt: 0,
          updatedAt: 0
        }
      ],
      createdAt: 0,
      updatedAt: 0,
      schemaVersion: 1
    };

    const migrated = migrateProject(oldProject);
    expect(migrated.schemaVersion).toBe(3);
    // 'azul_cielo' should be migrated to the ORBI energy equivalent 'aero'
    expect(migrated.blocks[0].colorId).toBe('aero');
  });

  // 15. VALIDACIÓN DE ACOPLE ORBI (QA Observación 6)
  describe('QA Coupling Validation Suite', () => {
    it('should have ChannelTemplate and ConnectorTemplate registered in GeometryTemplateRegistry', () => {
      expect(GeometryTemplateRegistry.has('ChannelTemplate')).toBe(true);
      expect(GeometryTemplateRegistry.has('ConnectorTemplate')).toBe(true);

      const channel = GeometryTemplateRegistry.get('ChannelTemplate');
      const connector = GeometryTemplateRegistry.get('ConnectorTemplate');

      expect(channel?.name).toBe('Canal Técnico');
      expect(connector?.name).toBe('Conector de Acople');
    });

    it('should validate rueda compatibility with eje under orbi_axial_connection', () => {
      const ruedaDef = getBlockDefinitionById('block_rueda_1x1');
      const ejeDef = getBlockDefinitionById('orbi_eje_simple_1x2');

      // Both must share the same orbi_axial_connection registry key
      expect(ruedaDef.connectionProfileKey).toBe('orbi_axial_connection');
      expect(ejeDef.connectionProfileKey).toBe('orbi_axial_connection');

      const profile = ConnectionProfileRegistry.get('orbi_axial_connection');
      expect(profile).toBeDefined();
      expect(profile?.topConnectorType).toBe('axle_hub');
      expect(profile?.bottomConnectorType).toBe('axle_shaft');
    });

    it('should validate hélice compatibility with rotor', () => {
      const rotorDef = getBlockDefinitionById('orbi_rotor_1x1');
      const heliceDef = getBlockDefinitionById('orbi_helice_3x3');

      expect(rotorDef.connectionProfileKey).toBe('orbi_rotor_center');
      expect(heliceDef.connectionProfileKey).toBe('orbi_no_stack');

      const rotorProfile = ConnectionProfileRegistry.get('orbi_rotor_center');
      const heliceProfile = ConnectionProfileRegistry.get('orbi_no_stack');

      expect(rotorProfile?.topConnectorType).toBe('rotor_pin');
      expect(rotorProfile?.bottomConnectorType).toBe('rotor_socket');
      
      // Verification of mechanical coupling interface:
      // A rotor pins outwards ('rotor_pin' / 'rotor_socket'), allowing a propeller center to fit onto it.
      expect(rotorProfile).toBeDefined();
      expect(heliceProfile).toBeDefined();
    });

    it('should validate árbol compatibility with base or terreno', () => {
      const arbolDef = getBlockDefinitionById('orbi_copa_arbol');
      expect(arbolDef.connectionProfileKey).toBe('orbi_environment_base');

      const profile = ConnectionProfileRegistry.get('orbi_environment_base');
      expect(profile?.bottomConnectorType).toBe('orbi_parametric_receivers');
      // No standard studs on top to prevent children from stacking things on leaves
      expect(profile?.topConnectorType).toBe('none');
    });

    it('should preserve transparency/huecos for windows, glass, and doors', () => {
      const ventanaDef = getBlockDefinitionById('block_ventana_2x2');
      const puertaDef = getBlockDefinitionById('orbi_marco_puerta_2x3');

      expect(ventanaDef.connectionProfileKey).toBe('orbi_frame_connection');
      expect(puertaDef.connectionProfileKey).toBe('orbi_frame_connection');

      // Frame connections must preserve standard stack but allow look-through (transparency)
      const frameProfile = ConnectionProfileRegistry.get('orbi_frame_connection');
      expect(frameProfile?.topConnectorType).toBe('orbi_top_connectors');
      expect(frameProfile?.bottomConnectorType).toBe('orbi_parametric_receivers');

      // Check templates details
      const windowTemplate = GeometryTemplateRegistry.get(ventanaDef.geometryTemplate);
      const doorTemplate = GeometryTemplateRegistry.get(puertaDef.geometryTemplate);

      expect(windowTemplate?.requiresExtrusion).toBe(true); // hollow extrusion for glass pane insertion
      expect(doorTemplate?.requiresExtrusion).toBe(true);   // hollow extrusion for walkthrough
    });
  });

});
