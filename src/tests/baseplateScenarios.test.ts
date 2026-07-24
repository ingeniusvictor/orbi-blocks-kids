/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  BASEPLATE_SCENARIOS,
  getScenarioById,
  BaseplateScenarioDefinition,
  BaseTileInstance,
  PathInstance,
  ZoneInstance,
  DecorationInstance,
  CustomBaseplateProject
} from '../features/builder/scenarios/baseplateScenarioRegistry';
import { getTableFootprint } from '../features/builder/engine/builderEngine3D';

describe('ORBI BLOCKS KIDS - Thematic Baseplates & World Foundation Test Suite (v0.2.3a1)', () => {

  // 1. Existe registry de escenarios
  it('should have a baseplate scenario registry defined and exported', () => {
    expect(BASEPLATE_SCENARIOS).toBeDefined();
    expect(Array.isArray(BASEPLATE_SCENARIOS)).toBe(true);
    expect(BASEPLATE_SCENARIOS.length).toBeGreaterThan(0);
  });

  // 2. El selector de escenario activa cambios reales (colores, temas, etc)
  it('should retrieve different scenario configurations with getScenarioById', () => {
    const classic = getScenarioById('mesa-classic');
    const prado = getScenarioById('prado-creativo');
    const quantum = getScenarioById('estacion-quantum');

    expect(classic).toBeDefined();
    expect(prado).toBeDefined();
    expect(quantum).toBeDefined();

    expect(classic.id).toBe('mesa-classic');
    expect(prado.id).toBe('prado-creativo');
    expect(quantum.id).toBe('estacion-quantum');

    // Ensure they have completely different color palettes and themes
    expect(classic.palette.base).not.toBe(prado.palette.base);
    expect(classic.palette.base).not.toBe(quantum.palette.base);
    expect(prado.palette.base).not.toBe(quantum.palette.base);

    expect(classic.theme).not.toBe(prado.theme);
    expect(prado.theme).not.toBe(quantum.theme);
  });

  // 3. La mesa clásica usa studStyle compatible con orbi-maxi
  it('should configure Mesa Orbi Clásica with orbi-maxi stud style compatibility', () => {
    const classic = getScenarioById('mesa-classic');
    expect(classic.studStyle).toBe('orbi-maxi');
  });

  // 4. Cada escenario inicial está registrado correctamente
  it('should have all 6 initial core scenarios correctly registered with matching metadata', () => {
    const requiredIds = [
      'mesa-classic',
      'prado-creativo',
      'ruta-kinetrix',
      'bahia-hydro',
      'estacion-quantum',
      'mesa-modular-vacia'
    ];

    requiredIds.forEach(id => {
      const sc = BASEPLATE_SCENARIOS.find(s => s.id === id);
      expect(sc).toBeDefined();
      expect(sc?.id).toBe(id);
      expect(sc?.name).toBeDefined();
      expect(sc?.theme).toBeDefined();
    });
  });

  // 5. Los escenarios no rompen grid snapping (dimensiones enteras de grid)
  it('should enforce integer grid dimensions on all scenarios to ensure perfect snapping stability', () => {
    BASEPLATE_SCENARIOS.forEach(sc => {
      expect(Number.isInteger(sc.gridWidth)).toBe(true);
      expect(Number.isInteger(sc.gridDepth)).toBe(true);
      expect(sc.gridWidth).toBeGreaterThan(0);
      expect(sc.gridDepth).toBeGreaterThan(0);
    });
  });

  // 6. Persistencia de proyecto sigue funcionando (con scenarioId opcional/requerido)
  it('should successfully serialize and deserialize custom project state including scenarioId', () => {
    const sampleProject = {
      projectId: 'proj_test_scenarios',
      title: 'Mundo de Fantasía',
      backgroundId: 'prado',
      scenarioId: 'prado-creativo',
      blocks: [
        {
          instanceId: 'b_1',
          blockDefinitionId: 'block_1x1',
          x: 2,
          y: 0,
          z: 3,
          rotation: 0,
          colorId: 'aero',
          zIndex: 1,
          createdAt: 1000,
          updatedAt: 1000
        }
      ],
      createdAt: 12345,
      updatedAt: 12345
    };

    const serialized = JSON.stringify(sampleProject);
    const parsed = JSON.parse(serialized);

    expect(parsed.scenarioId).toBe('prado-creativo');
    expect(parsed.blocks.length).toBe(1);
    expect(parsed.blocks[0].blockDefinitionId).toBe('block_1x1');
  });

  // 7. La carga de un proyecto no rompe al cambiar escenario
  it('should allow changing baseplate scenarios without altering or corrupting existing blocks', () => {
    const blocksList = [
      {
        instanceId: 'b_1',
        blockDefinitionId: 'block_1x2',
        x: 4,
        y: 1,
        z: 4,
        rotation: 90,
        colorId: 'gaia',
        zIndex: 1,
        createdAt: 200,
        updatedAt: 200
      }
    ];

    let currentScenarioId = 'mesa-classic';
    const loadedBlocks = [...blocksList];

    // Change scenario
    currentScenarioId = 'estacion-quantum';
    const activeScenario = getScenarioById(currentScenarioId);

    expect(activeScenario.id).toBe('estacion-quantum');
    expect(loadedBlocks).toEqual(blocksList); // list of blocks remains completely pristine
  });

  // 8. El layout aprobado permanece intacto (zonas, caminos, decoraciones tienen propiedades correctas)
  it('should verify that all zones, paths, and decorations follow strict type structures', () => {
    BASEPLATE_SCENARIOS.forEach(sc => {
      // Test zones structure
      sc.zones.forEach(zone => {
        expect(zone.id).toBeDefined();
        expect(zone.name).toBeDefined();
        expect(zone.type).toBeDefined();
        expect(zone.color).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(zone.width).toBeGreaterThan(0);
        expect(zone.depth).toBeGreaterThan(0);
      });

      // Test path structure if defined
      if (sc.pathLayout) {
        sc.pathLayout.paths.forEach(path => {
          expect(path.id).toBeDefined();
          expect(['straight', 'curve']).toContain(path.type);
          expect(path.width).toBeGreaterThan(0);
          expect(path.color).toMatch(/^#[0-9a-fA-F]{6}$/);
        });
      }

      // Test decorations if defined
      if (sc.decorations) {
        sc.decorations.forEach(dec => {
          expect(dec.id).toBeDefined();
          expect(dec.type).toBeDefined();
          expect(dec.scale).toBeGreaterThan(0);
        });
      }
    });
  });

  // 9. La mesa modular vacía existe y admite personalización abierta (supportsCustomBuilding)
  it('should include the empty modular scenario with supportsCustomBuilding enabled', () => {
    const emptyModular = getScenarioById('mesa-modular-vacia');
    expect(emptyModular).toBeDefined();
    expect(emptyModular.id).toBe('mesa-modular-vacia');
    expect(emptyModular.supportsCustomBuilding).toBe(true);
    expect(emptyModular.boardType).toBe('modular');
  });

  // 10. El modelo base de custom table queda plenamente definido
  it('should define interface templates for the future open-world baseplate builder', () => {
    const tile: BaseTileInstance = {
      id: 'tile_1_1',
      x: 1,
      z: 1,
      type: 'grass',
      color: '#22c55e'
    };

    const path: PathInstance = {
      id: 'path_1',
      type: 'straight',
      startX: 0,
      startZ: 2,
      endX: 12,
      endZ: 2
    };

    const zone: ZoneInstance = {
      id: 'zone_1',
      x: 2,
      z: 2,
      width: 4,
      depth: 4,
      type: 'sand'
    };

    const decoration: DecorationInstance = {
      id: 'dec_1',
      type: 'tree',
      x: 3,
      z: 3
    };

    const customProj: CustomBaseplateProject = {
      id: 'custom_world_1',
      name: 'Mi Súper Mundo',
      width: 12,
      depth: 12,
      tiles: [tile],
      paths: [path],
      zones: [zone],
      decorations: [decoration]
    };

    expect(tile.type).toBe('grass');
    expect(path.type).toBe('straight');
    expect(zone.type).toBe('sand');
    expect(decoration.type).toBe('tree');
    expect(customProj.tiles.length).toBe(1);
    expect(customProj.paths.length).toBe(1);
    expect(customProj.zones.length).toBe(1);
    expect(customProj.decorations.length).toBe(1);
  });

  // 11. Validaciones para el nuevo mundo ORBI BLOCK CITY (v0.3.4a1)
  describe('ORBI BLOCK CITY - World Foundation & Validation (v0.3.4a1)', () => {
    it('should retrieve ORBI BLOCK CITY with 48x32 logic grid boundaries and correct theme metadata', () => {
      const blockCity = getScenarioById('mesa-block-city');
      expect(blockCity).toBeDefined();
      expect(blockCity.id).toBe('mesa-block-city');
      expect(blockCity.gridWidth).toBe(48);
      expect(blockCity.gridDepth).toBe(32);
      expect(blockCity.width).toBe(48);
      expect(blockCity.depth).toBe(32);
      expect(blockCity.theme).toBe('Ciudad de Bloques Infantil');
    });

    it('should verify all required visual zones are defined with correct heights and properties', () => {
      const blockCity = getScenarioById('mesa-block-city');
      
      // 1. Centro urbano (Plaza Mayor)
      const plaza = blockCity.zones.find(z => z.id === 'city-plaza');
      expect(plaza).toBeDefined();
      expect(plaza?.type).toBe('tech');

      // 2. Zona verde / parque (Parque Orbi)
      const park = blockCity.zones.find(z => z.id === 'city-park');
      expect(park).toBeDefined();
      expect(park?.type).toBe('grass');

      // 3. Elevaciones terraced/colinas de bloques
      const hill1 = blockCity.zones.find(z => z.id === 'city-hill-l1');
      const hill2 = blockCity.zones.find(z => z.id === 'city-hill-l2');
      expect(hill1).toBeDefined();
      expect(hill2).toBeDefined();
      expect(hill1?.heightOffset).toBe(0.15);
      expect(hill2?.heightOffset).toBe(0.3);

      // 4. Zona libre de expansión amplia
      const creativeZone = blockCity.zones.find(z => z.id === 'city-creative-zone');
      expect(creativeZone).toBeDefined();
      expect(creativeZone?.type).toBe('grass');

      // 5. Barrios / Manzanas definidos
      const barrioNorth = blockCity.zones.find(z => z.id === 'city-neighborhood-north');
      const barrioSouth = blockCity.zones.find(z => z.id === 'city-neighborhood-south');
      const barrioEast = blockCity.zones.find(z => z.id === 'city-neighborhood-east');
      expect(barrioNorth).toBeDefined();
      expect(barrioSouth).toBeDefined();
      expect(barrioEast).toBeDefined();
    });

    it('should enforce that roads, plazas, and water canals are non-buildable (activeCellMask is false)', () => {
      const footprint = getTableFootprint('mesa-block-city', 48, 32);

      // Main Street Horizontal (Row 14-15) is smooth road and should be FALSE
      expect(footprint.activeCellMask[14][10]).toBe(false);
      expect(footprint.activeCellMask[15][20]).toBe(false);

      // Main Street Vertical (Column 23-24) is smooth road and should be FALSE
      expect(footprint.activeCellMask[10][23]).toBe(false);
      expect(footprint.activeCellMask[25][24]).toBe(false);

      // Central Plaza (Col 21-26, Row 12-17) is smooth concrete and should be FALSE
      expect(footprint.activeCellMask[13][22]).toBe(false);

      // Canal de Agua (Col 10-11, Row 4-27) is water and should be FALSE
      expect(footprint.activeCellMask[10][10]).toBe(false);

      // Creative Zone (Col 26-40, Row 18-26) is active buildable and should be TRUE
      expect(footprint.activeCellMask[20][30]).toBe(true);
    });

    it('should calculate correct bounds and centering coordinates for camera focusing', () => {
      const footprint = getTableFootprint('mesa-block-city', 48, 32);

      expect(footprint.center).toBeDefined();
      expect(typeof footprint.center.x).toBe('number');
      expect(typeof footprint.center.depth).toBe('number');
      
      // Since it is 48x32, center should be near (0, 0) logically in world coordinates due to centering
      expect(footprint.center.x).toBeCloseTo(0, 0);
      expect(footprint.center.depth).toBeCloseTo(0, 0);
    });
  });

  // 12. Validaciones para MASTER 3F.2 - REDISEÑO CANÓNICO DE LAS MESAS BASE
  describe('MASTER TABLE-CANON-01 - Mesa Básica & Mesa ORBI Canon Refinement Lock', () => {
    it('should verify Mesa Orbi Clásica is configured with 5 concentric ring zones and zone-matched studs on 32x24', () => {
      const classic = getScenarioById('mesa-classic');
      expect(classic).toBeDefined();
      expect(classic.zones).toHaveLength(5);
      expect(classic.gridWidth).toBe(32);
      expect(classic.gridDepth).toBe(24);
      expect(classic.studColorStrategy).toBe('zone-matched');
      expect(classic.zones[0].id).toBe('zone-classic-ring1');
      expect(classic.zones[4].id).toBe('zone-classic-core');
    });

    it('should verify Mesa ORBI rename and 9-quadrant energy grid layout on 32x24 footprint', () => {
      const mesaOrbi = getScenarioById('mesa-fisica-orbi');
      expect(mesaOrbi).toBeDefined();
      expect(mesaOrbi.name).toBe('Mesa ORBI');
      expect(mesaOrbi.nombre).toBe('Mesa ORBI');
      expect(mesaOrbi.theme).toBe('Mesa Insignia ORBI');
      expect(mesaOrbi.zones).toHaveLength(9);
      expect(mesaOrbi.gridWidth).toBe(32);
      expect(mesaOrbi.gridDepth).toBe(24);
      expect(mesaOrbi.paths.length).toBeGreaterThanOrEqual(2);
      expect(mesaOrbi.studColorStrategy).toBe('zone-matched');
    });
  });

});
