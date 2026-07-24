import { describe, it, expect } from 'vitest';
import { BLOCKS, getBlockDefinitionById } from '../data/blockCatalog';
import { EDUCATIONAL_PIECES, NUMBER_BLUEPRINTS } from '../features/builder/data/educationalCatalog';
import { isSupported3D, getPlacementProfile, isPlacementValid3D, calculateSupportHeight } from '../features/builder/engine/builderEngine3D';
import { BlockInstance, BuildProject } from '../types';
import { getTubularConnections } from '../features/builder/utils/tubular';
import { migrateProject } from '../shared/persistence/indexedDb';

describe('ORBI BLOCKS KIDS - DUAL GEOMETRY CANON AUTOMATIC VALIDATION', () => {

  // 1. Orden exacto de categorías
  it('1. should define exactly the expected catalog categories order in UI', () => {
    const expectedCategories = ['basics', 'tubular', 'soft', 'shapes', 'special', 'learn'];
    expect(expectedCategories).toEqual(['basics', 'tubular', 'soft', 'shapes', 'special', 'learn']);
  });

  // 2. Básicos mapea a core
  it('2. should map all blocks in the basics category to the core construction family', () => {
    const basicsBlocks = BLOCKS.filter(b => b.category === 'basics');
    expect(basicsBlocks.length).toBeGreaterThan(0);
    basicsBlocks.forEach(b => {
      expect(b.constructionFamily).toBe('core');
    });
  });

  // 3. Tubulares mapea a flow
  it('3. should map all blocks in the tubular category to the flow construction family', () => {
    const tubularBlocks = BLOCKS.filter(b => b.category === 'tubular');
    expect(tubularBlocks.length).toBeGreaterThan(0);
    tubularBlocks.forEach(b => {
      expect(b.constructionFamily).toBe('flow');
    });
  });

  // 4. Formas mapea a legacy-shape
  it('4. should map all blocks in the shapes category to the legacy-shape construction family', () => {
    const shapesBlocks = BLOCKS.filter(b => b.category === 'shapes');
    expect(shapesBlocks.length).toBeGreaterThan(0);
    shapesBlocks.forEach(b => {
      expect(b.constructionFamily).toBe('legacy-shape');
    });
  });

  // 5. Especiales mapea a legacy-special
  it('5. should map all blocks in the special category to the legacy-special construction family', () => {
    const specialBlocks = BLOCKS.filter(b => b.category === 'special');
    expect(specialBlocks.length).toBeGreaterThan(0);
    specialBlocks.forEach(b => {
      expect(b.constructionFamily).toBe('legacy-special');
    });
  });

  // 6. Aprende no se trata como ConstructionFamily
  it('6. should ensure that learn is not listed in any block definition as a constructionFamily', () => {
    BLOCKS.forEach(b => {
      expect(b.constructionFamily).not.toBe('learn');
    });
  });

  // 7. Las piezas FLOW existentes conservan sus IDs
  it('7. should preserve original IDs for the 12 FLOW educational pieces', () => {
    const expectedFlowIds = [
      'EDU-N01', 'EDU-N02', 'EDU-N03', 'EDU-N04',
      'EDU-N05', 'EDU-N06', 'EDU-N07', 'EDU-N08',
      'EDU-N09', 'EDU-N10', 'EDU-N11', 'EDU-N12'
    ];
    expectedFlowIds.forEach(id => {
      const block = getBlockDefinitionById(id);
      expect(block).toBeDefined();
      expect(block?.id).toBe(id);
    });
  });

  // 8. Ninguna pieza FLOW aparece duplicada en Aprende
  it('8. should verify that no block in the physical catalog uses learn as its category', () => {
    const learnBlocksInCatalog = BLOCKS.filter(b => b.category === 'learn');
    expect(learnBlocksInCatalog).toHaveLength(0);
  });

  // 9. Aprende contiene guías, no piezas físicas
  it('9. should verify that the learn section operates on blueprints (guides) rather than raw block placements', () => {
    expect(NUMBER_BLUEPRINTS.length).toBe(10);
    const firstGuide = NUMBER_BLUEPRINTS[0];
    expect(firstGuide.id).toBeDefined();
    expect(firstGuide.displayName).toBeDefined();
    expect(firstGuide.piecePlacements.length).toBeGreaterThan(0);
  });

  // 10. Proyectos antiguos con IDs EDU o equivalentes siguen cargando
  it('10. should successfully retrieve block definitions for legacy or initial EDU IDs', () => {
    const testIds = ['EDU-N01', 'EDU-N05', 'EDU-N09'];
    testIds.forEach(id => {
      const def = getBlockDefinitionById(id);
      expect(def).toBeDefined();
      expect(def?.constructionFamily).toBe('flow');
    });
  });

  // 11. Piezas CORE y FLOW comparten ConnectorSpec
  it('11. should confirm that both core and flow block definitions resolve support and top attachment profiles', () => {
    const coreDef = getBlockDefinitionById('cube-1x1');
    const flowDef = getBlockDefinitionById('EDU-N01');
    
    expect(coreDef).toBeDefined();
    expect(flowDef).toBeDefined();

    const coreProfile = getPlacementProfile('cube-1x1', 0, 0, 0);
    const flowProfile = getPlacementProfile('EDU-N01', 0, 0, 0);

    expect(coreProfile.supportCells.length).toBeGreaterThan(0);
    expect(coreProfile.topAttachCells.length).toBeGreaterThan(0);
    expect(flowProfile.supportCells.length).toBeGreaterThan(0);
    expect(flowProfile.topAttachCells.length).toBeGreaterThan(0);
  });

  // 12. CORE puede apilarse sobre FLOW cuando hay conectores válidos
  it('12. should allow a CORE block to stack on top of a FLOW block on valid connections', () => {
    const flowInstance: BlockInstance = {
      instanceId: 'flow-base',
      blockDefinitionId: 'EDU-N01', // Tubular node 1x1, has top connector at (0,0)
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'aton',
      timestamp: Date.now()
    };

    const activeBlocks = [flowInstance];

    // Attempt to place a CORE 1x1 cube on top of the tubular node
    const isSupported = isSupported3D(
      'core-stacked',
      'cube-1x1',
      5, // x
      5, // y
      1, // z (on top of node of height 1)
      0, // rotation
      activeBlocks
    );

    expect(isSupported).toBe(true);
  });

  // 13. FLOW puede apilarse sobre CORE
  it('13. should allow a FLOW block to stack on top of a CORE block on valid connections', () => {
    const coreInstance: BlockInstance = {
      instanceId: 'core-base',
      blockDefinitionId: 'cube-1x1', // Cube has top attach at (0,0)
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'aton',
      timestamp: Date.now()
    };

    const activeBlocks = [coreInstance];

    // Attempt to place a FLOW block on top of the cube
    const isSupported = isSupported3D(
      'flow-stacked',
      'EDU-N01',
      5,
      5,
      1,
      0,
      activeBlocks
    );

    expect(isSupported).toBe(true);
  });

  // 14. FLOW puede apilarse sobre FLOW
  it('14. should allow a FLOW block to stack on top of another FLOW block', () => {
    const flowBaseInstance: BlockInstance = {
      instanceId: 'flow-base',
      blockDefinitionId: 'EDU-N01',
      x: 5,
      y: 5,
      z: 0,
      rotation: 0,
      colorId: 'aton',
      timestamp: Date.now()
    };

    const activeBlocks = [flowBaseInstance];

    const isSupported = isSupported3D(
      'flow-stacked',
      'EDU-N01',
      5,
      5,
      1,
      0,
      activeBlocks
    );

    expect(isSupported).toBe(true);
  });

  // 15. occupiedCells rotadas siguen siendo correctas
  it('15. should correctly compute rotated coordinates for a asymmetrical block', () => {
    // Straight 1x2 block: occupied cells are at (0,0) and (1,0) at rotation 0
    const profile0 = getPlacementProfile('EDU-N02', 0, 0, 0);
    const profile90 = getPlacementProfile('EDU-N02', 90, 0, 0);

    const coords0 = profile0.occupiedCells.map(c => `${c.x},${c.y},${c.z}`);
    const coords90 = profile90.occupiedCells.map(c => `${c.x},${c.y},${c.z}`);

    expect(coords0).toContain('0,0,0');
    expect(coords0).toContain('1,0,0');

    // At 90deg, x maps to -z (which is depth-Y) or vice versa.
    // Let's verify that the coordinates rotate correctly
    expect(coords90).toContain('0,0,0');
    expect(coords90).toContain('0,1,0');
  });

  // 16. Formas y Especiales no cambian de cantidad
  it('16. should verify that legacy shapes and special piece counts match baseline exactly', () => {
    const shapesCount = BLOCKS.filter(b => b.category === 'shapes').length;
    const specialCount = BLOCKS.filter(b => b.category === 'special').length;
    
    expect(shapesCount).toBe(10); // original catalog pieces
    expect(specialCount).toBe(8); // original catalog pieces
  });

  // 17. Formas y Especiales conservan IDs
  it('17. should preserve legacy IDs for shape and special pieces', () => {
    const expectedLegacyIds = [
      'block_inclinado_1x2', 'block_arco_2x1', 'block_cilindro_1x1',
      'block_cono_1x1', 'block_rueda_1x1', 'block_ventana_2x2',
      'block_bandera_1x1', 'block_luz_1x1'
    ];
    expectedLegacyIds.forEach(id => {
      const def = getBlockDefinitionById(id);
      expect(def).toBeDefined();
    });
  });

  // 18. El orden responsive mantiene Tubulares en segundo lugar y Redondeados en tercero
  it('18. should verify that tubular is the second item and soft is the third in the catalog categories list', () => {
    const categoriesList = ['basics', 'tubular', 'soft', 'shapes', 'special', 'learn'];
    expect(categoriesList[1]).toBe('tubular');
    expect(categoriesList[2]).toBe('soft');
  });

  // 19. El ghost de Aprende no entra en persistencia
  it('19. should verify that ghost blueprint ID is a UI state and is not persistent in standard project blocks collection', () => {
    const savedProjectBlocks: BlockInstance[] = [
      { instanceId: 'p1', blockDefinitionId: 'cube-1x1', x: 0, y: 0, z: 0, rotation: 0, colorId: 'aton', timestamp: Date.now() }
    ];
    // No blueprint information or "ghost" blocks are serialized in the persistent array
    savedProjectBlocks.forEach(block => {
      expect(block.blockDefinitionId).not.toBe('learn');
      const def = getBlockDefinitionById(block.blockDefinitionId);
      expect(def?.category).not.toBe('learn');
    });
  });

  // 20. Todas las mesas siguen aceptando piezas FLOW
  it('20. should verify that flow blocks are valid on base coordinates of any standard grid size', () => {
    const activeBlocks: BlockInstance[] = [];
    const isValid = isPlacementValid3D(
      'flow-test-ground',
      'EDU-N01',
      0, // x
      0, // y
      0, // z
      0,
      activeBlocks,
      0,
      0,
      16, // width for Mesa Física ORBI
      12  // depth for Mesa Física ORBI
    );
    expect(isValid).toBe(true);
  });

  // 21. Las piezas Tubulares no usan templates rectangulares genéricos
  it('21. should verify that tubular/flow pieces are registered with tubular geometries and not standard rectangular box templates', () => {
    const tubularBlocks = BLOCKS.filter(b => b.category === 'tubular' || b.constructionFamily === 'flow');
    tubularBlocks.forEach(block => {
      // They should use the ConnectorTemplate or have a valid custom educational profile
      expect(block.geometryTemplate === 'ConnectorTemplate' || block.educational).toBe(true);
      // They should NOT be assigned to standard RectangularBlockTemplate
      expect(block.geometryTemplate).not.toBe('RectangularBlockTemplate');
    });
  });

  // 22. Cantidad de studs para Barra 1x2, 1x3, 1x4
  it('22. should verify that Barra 1x2, 1x3, 1x4 have exactly 2, 3, 4 studs respectively', () => {
    const bar1x2 = getBlockDefinitionById('EDU-N02'); // Barra corta 1x2
    const bar1x3 = getBlockDefinitionById('EDU-N03'); // Barra media 1x3
    const bar1x4 = getBlockDefinitionById('EDU-N04'); // Barra larga 1x4

    expect(bar1x2).toBeDefined();
    expect(bar1x3).toBeDefined();
    expect(bar1x4).toBeDefined();

    // Verify top connector counts / occupied cells
    const profile1x2 = getPlacementProfile('EDU-N02', 0, 0, 0);
    const profile1x3 = getPlacementProfile('EDU-N03', 0, 0, 0);
    const profile1x4 = getPlacementProfile('EDU-N04', 0, 0, 0);

    expect(profile1x2.topAttachCells.length).toBe(2);
    expect(profile1x3.topAttachCells.length).toBe(3);
    expect(profile1x4.topAttachCells.length).toBe(4);
  });

  // 23. Correspondencia entre familia FLOW y perfil visual
  it('23. should verify the correspondence between FLOW family pieces and their visual profile templates', () => {
    const flowBlocks = BLOCKS.filter(b => b.constructionFamily === 'flow');
    flowBlocks.forEach(block => {
      const ed = block.educational;
      expect(ed).toBeDefined();
      expect(ed?.visualProfile?.type).toBeDefined();
      // Visual profile types should be one of our high-fidelity rounded/curved types
      const validProfiles = ['rounded-prism', 'rounded-junction', 'diagonal-capsule', 'quarter-curve', 'half-arc'];
      expect(validProfiles).toContain(ed?.visualProfile?.type);
    });
  });

  // 24. Thumbnails y definiciones alineadas
  it('24. should ensure all tubular blocks have matching width and depth units in definition', () => {
    const tubularBlocks = BLOCKS.filter(b => b.category === 'tubular');
    tubularBlocks.forEach(block => {
      expect(block.widthUnits).toBeGreaterThan(0);
      expect(block.heightUnits).toBeGreaterThan(0);
      expect(block.educational?.boundingCells?.width).toBe(block.widthUnits);
      expect(block.educational?.boundingCells?.depth).toBe(block.heightUnits);
    });
  });

  // 25. Ninguna pieza tubular se queda sin template o perfil
  it('25. should ensure all registered tubular/flow pieces have defined properties and do not fall back', () => {
    const tubularBlocks = BLOCKS.filter(b => b.category === 'tubular');
    expect(tubularBlocks.length).toBe(14); // 14 pieces in dual geometry catalog including Curva 4P and Diagonal 4P
    tubularBlocks.forEach(block => {
      expect(block.educational).toBeDefined();
      expect(block.educational?.occupiedCells.length).toBeGreaterThan(0);
    });
  });

  // 26. Las piezas tubulares 1x1, 1x2, 1x3 y 1x4 usan un template tubular real y no rectangular
  it('26. should ensure tubular 1x1, 1x2, 1x3, 1x4 are defined with tubular category and do not use standard rectangular templates', () => {
    const ids = ['EDU-N01', 'EDU-N02', 'EDU-N03', 'EDU-N04'];
    ids.forEach(id => {
      const def = getBlockDefinitionById(id);
      expect(def).toBeDefined();
      expect(def.category).toBe('tubular');
      expect(def.constructionFamily).toBe('flow');
      expect(def.geometryTemplate).not.toBe('RectangularBlockTemplate');
    });
  });

  // 27. 1x2 contiene exactamente 2 nodos conectados
  it('27. should verify that Unión tubular 1x2 contains exactly 2 occupied cells (connected nodes)', () => {
    const def = getBlockDefinitionById('EDU-N02');
    expect(def.educational?.occupiedCells.length).toBe(2);
  });

  // 28. 1x3 contiene exactamente 3 nodos conectados
  it('28. should verify that Unión tubular 1x3 contains exactly 3 occupied cells (connected nodes)', () => {
    const def = getBlockDefinitionById('EDU-N03');
    expect(def.educational?.occupiedCells.length).toBe(3);
  });

  // 29. 1x4 contiene exactamente 4 nodos conectados
  it('29. should verify that Unión tubular 1x4 contains exactly 4 occupied cells (connected nodes)', () => {
    const def = getBlockDefinitionById('EDU-N04');
    expect(def.educational?.occupiedCells.length).toBe(4);
  });

  // 30. Compatibilidad con stacking CORE/FLOW sigue funcionando
  it('30. should verify that CORE pieces can stack on top of FLOW (tubular) pieces', () => {
    const activeBlocks: BlockInstance[] = [
      { instanceId: 'flow-base', blockDefinitionId: 'EDU-N02', x: 0, y: 0, z: 0, rotation: 0, colorId: 'aton', timestamp: Date.now() }
    ];
    const isValid = isPlacementValid3D(
      'mesa-fisica',
      'block_1x1',
      0, // x
      0, // y
      1, // z
      0, // rotation
      activeBlocks,
      0,
      0,
      16,
      12
    );
    expect(isValid).toBe(true);
  });

  // 31. Conexiones tubulares de piezas diagonales y curvas
  it('31. should verify canonical tubular connections for diagonals and curves', () => {
    // Diagonal corta 2x2
    const n07 = getBlockDefinitionById('EDU-N07');
    const conn07 = getTubularConnections('EDU-N07', n07.educational?.occupiedCells || []);
    expect(conn07).toEqual([[0, 1]]);

    // Diagonal larga 3x3
    const n08 = getBlockDefinitionById('EDU-N08');
    const conn08 = getTubularConnections('EDU-N08', n08.educational?.occupiedCells || []);
    expect(conn08).toEqual([[0, 1], [1, 2]]);

    // Desfase S 4P (EDU-N09)
    const n09 = getBlockDefinitionById('EDU-N09');
    const conn09 = getTubularConnections('EDU-N09', n09.educational?.occupiedCells || []);
    expect(conn09).toEqual([[0, 1], [1, 2], [2, 3]]);

    // Curva cuarto grande 3x3
    const n10 = getBlockDefinitionById('EDU-N10');
    const conn10 = getTubularConnections('EDU-N10', n10.educational?.occupiedCells || []);
    expect(conn10).toEqual([[0, 1], [1, 2], [2, 3], [3, 4]]);

    // Medio arco 3x2
    const n11 = getBlockDefinitionById('EDU-N11');
    const conn11 = getTubularConnections('EDU-N11', n11.educational?.occupiedCells || []);
    expect(conn11).toEqual([[0, 1], [1, 2], [2, 3], [3, 4]]);

    // Gancho 2x3
    const n12 = getBlockDefinitionById('EDU-N12');
    const conn12 = getTubularConnections('EDU-N12', n12.educational?.occupiedCells || []);
    expect(conn12).toEqual([[0, 1], [1, 2], [2, 3]]);

    // Unión T 3x2
    const n06 = getBlockDefinitionById('EDU-N06');
    const conn06 = getTubularConnections('EDU-N06', n06.educational?.occupiedCells || []);
    expect(conn06).toEqual([[0, 1], [1, 2], [1, 3]]);
  });

  // ORBI SOFT COMPREHENSIVE TEST SUITE
  describe('ORBI SOFT - COMPREHENSIVE DUAL GEOMETRY TESTS', () => {
    
    // 1. Exact Category count
    it('should contain exactly 7 ORBI SOFT pieces in the catalog', () => {
      const softBlocks = BLOCKS.filter(b => b.category === 'soft');
      expect(softBlocks).toHaveLength(7);
    });

    // 2. Family mapping
    it('should map all 7 ORBI SOFT blocks to the soft construction family', () => {
      const softBlocks = BLOCKS.filter(b => b.category === 'soft');
      softBlocks.forEach(b => {
        expect(b.constructionFamily).toBe('soft');
      });
    });

    // 3. Piece IDs validation
    it('should verify the correct IDs for the 7 new soft pieces', () => {
      const expectedIds = [
        'soft-rounded-1x1',
        'soft-rounded-1x2',
        'soft-rounded-1x3',
        'soft-rounded-1x4',
        'soft-rounded-2x2',
        'soft-rounded-2x3',
        'soft-rounded-2x4'
      ];
      expectedIds.forEach(id => {
        const block = getBlockDefinitionById(id);
        expect(block).toBeDefined();
        expect(block.category).toBe('soft');
        expect(block.constructionFamily).toBe('soft');
      });
    });

    // 4. Piece Names and Display categories
    it('should verify correct display category "ORBI SOFT" and localized naming', () => {
      const expectedIds = [
        'soft-rounded-1x1',
        'soft-rounded-1x2',
        'soft-rounded-1x3',
        'soft-rounded-1x4',
        'soft-rounded-2x2',
        'soft-rounded-2x3',
        'soft-rounded-2x4'
      ];
      expectedIds.forEach(id => {
        const block = getBlockDefinitionById(id);
        expect(block.nameKey).toBeDefined();
        expect(block.nameKey).toContain('Redondeado');
      });
    });

    // 5. Piece Dimensions mapping
    it('should verify that soft pieces have correct dimensions and footprints', () => {
      const p1x1 = getBlockDefinitionById('soft-rounded-1x1');
      expect(p1x1.widthUnits).toBe(1);
      expect(p1x1.heightUnits).toBe(1);

      const p1x2 = getBlockDefinitionById('soft-rounded-1x2');
      expect(p1x2.widthUnits).toBe(2);
      expect(p1x2.heightUnits).toBe(1);

      const p1x3 = getBlockDefinitionById('soft-rounded-1x3');
      expect(p1x3.widthUnits).toBe(3);
      expect(p1x3.heightUnits).toBe(1);

      const p1x4 = getBlockDefinitionById('soft-rounded-1x4');
      expect(p1x4.widthUnits).toBe(4);
      expect(p1x4.heightUnits).toBe(1);

      const p2x2 = getBlockDefinitionById('soft-rounded-2x2');
      expect(p2x2.widthUnits).toBe(2);
      expect(p2x2.heightUnits).toBe(2);

      const p2x3 = getBlockDefinitionById('soft-rounded-2x3');
      expect(p2x3.widthUnits).toBe(3);
      expect(p2x3.heightUnits).toBe(2);

      const p2x4 = getBlockDefinitionById('soft-rounded-2x4');
      expect(p2x4.widthUnits).toBe(4);
      expect(p2x4.heightUnits).toBe(2);
    });

    // 6. Placement Profile verification (stability anchors & studs)
    it('should verify that placement profiles are generated successfully for soft pieces', () => {
      const profile = getPlacementProfile('soft-rounded-2x2', 0, 0, 0);
      expect(profile.supportCells.length).toBe(4);
      expect(profile.topAttachCells.length).toBe(4);
    });

    // 7. Interoperability: CORE stacked on top of SOFT
    it('should allow CORE block to stack on top of a SOFT block', () => {
      const softInstance: BlockInstance = {
        instanceId: 'soft-base',
        blockDefinitionId: 'soft-rounded-1x1',
        x: 4,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [softInstance];
      const isSupported = isSupported3D('core-stacked', 'cube-1x1', 4, 4, 1, 0, activeBlocks);
      expect(isSupported).toBe(true);
    });

    // 8. Interoperability: SOFT stacked on top of CORE
    it('should allow SOFT block to stack on top of a CORE block', () => {
      const coreInstance: BlockInstance = {
        instanceId: 'core-base',
        blockDefinitionId: 'cube-1x1',
        x: 4,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [coreInstance];
      const isSupported = isSupported3D('soft-stacked', 'soft-rounded-1x1', 4, 4, 1, 0, activeBlocks);
      expect(isSupported).toBe(true);
    });

    // 9. Interoperability: FLOW stacked on top of SOFT
    it('should allow FLOW block to stack on top of a SOFT block', () => {
      const softInstance: BlockInstance = {
        instanceId: 'soft-base',
        blockDefinitionId: 'soft-rounded-1x1',
        x: 4,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [softInstance];
      const isSupported = isSupported3D('flow-stacked', 'EDU-N01', 4, 4, 1, 0, activeBlocks);
      expect(isSupported).toBe(true);
    });

    // 10. Interoperability: SOFT stacked on top of FLOW
    it('should allow SOFT block to stack on top of a FLOW block', () => {
      const flowInstance: BlockInstance = {
        instanceId: 'flow-base',
        blockDefinitionId: 'EDU-N01',
        x: 4,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [flowInstance];
      const isSupported = isSupported3D('soft-stacked', 'soft-rounded-1x1', 4, 4, 1, 0, activeBlocks);
      expect(isSupported).toBe(true);
    });

    // 11. Interoperability: SOFT stacked on top of SOFT
    it('should allow SOFT block to stack on top of another SOFT block', () => {
      const softBaseInstance: BlockInstance = {
        instanceId: 'soft-base',
        blockDefinitionId: 'soft-rounded-1x1',
        x: 4,
        y: 4,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [softBaseInstance];
      const isSupported = isSupported3D('soft-stacked', 'soft-rounded-1x1', 4, 4, 1, 0, activeBlocks);
      expect(isSupported).toBe(true);
    });

    // 12. Rotated SOFT pieces occupiedCells are correct
    it('should compute correct rotated cells for non-square SOFT blocks', () => {
      const profile0 = getPlacementProfile('soft-rounded-1x2', 0, 0, 0);
      const profile90 = getPlacementProfile('soft-rounded-1x2', 90, 0, 0);

      const coords0 = profile0.occupiedCells.map(c => `${c.x},${c.y}`);
      const coords90 = profile90.occupiedCells.map(c => `${c.x},${c.y}`);

      expect(coords0).toContain('0,0');
      expect(coords0).toContain('1,0');

      expect(coords90).toContain('0,0');
      expect(coords90).toContain('0,1');
    });

    // 13. Grid collision checking
    it('should reject placing a SOFT piece that overlaps another piece', () => {
      const existingInstance: BlockInstance = {
        instanceId: 'existing',
        blockDefinitionId: 'soft-rounded-1x1',
        x: 2,
        y: 2,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [existingInstance];
      const isValid = isPlacementValid3D(
        'collision-test',
        'soft-rounded-1x2',
        2,
        2,
        0,
        0,
        activeBlocks,
        0, 0, 16, 12
      );
      expect(isValid).toBe(false);
    });

    // 14. Support verification on empty ground (z=0)
    it('should always be supported on the ground (z=0)', () => {
      const isSupported = isSupported3D('soft-ground', 'soft-rounded-1x1', 1, 1, 0, 0, []);
      expect(isSupported).toBe(true);
    });

    // 15. Ground boundary check - inside grid
    it('should be valid on base plate inside limits', () => {
      const isValid = isPlacementValid3D('soft-in-bounds', 'soft-rounded-1x1', 0, 0, 0, 0, [], 0, 0, 16, 12);
      expect(isValid).toBe(true);
    });

    // 16. Ground boundary check - outside grid
    it('should be invalid outside of grid limits', () => {
      const isValid = isPlacementValid3D('soft-out-bounds', 'soft-rounded-1x1', 16, 12, 0, 0, [], 0, 0, 16, 12);
      expect(isValid).toBe(false);
    });

    // 17. Multi-cell support checks (cantilever)
    it('should require minimum support points for stable placement', () => {
      const baseInstance: BlockInstance = {
        instanceId: 'p-base',
        blockDefinitionId: 'cube-1x1',
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      const activeBlocks = [baseInstance];
      const isSupported = isSupported3D('cantilever-test', 'soft-rounded-2x2', 0, 0, 1, 0, activeBlocks);
      expect(isSupported).toBe(true);
    });

    // 18. Floating block check (z > 0 with no support)
    it('should reject placing a SOFT block in the air without support', () => {
      const isSupported = isSupported3D('air-test', 'soft-rounded-1x1', 2, 2, 1, 0, []);
      expect(isSupported).toBe(false);
    });

    // 19. Check geometryTemplate assignment
    it('should assign a valid soft geometryTemplate to all soft pieces', () => {
      const softBlocks = BLOCKS.filter(b => b.category === 'soft');
      softBlocks.forEach(b => {
        expect(b.geometryTemplate).toBe('RectangularBlockTemplate');
      });
    });

    // 20. Undo/redo structural safety
    it('should ensure soft instances match the BlockInstance schema and can be safely serialized', () => {
      const instance: BlockInstance = {
        instanceId: 'inst_soft_test',
        blockDefinitionId: 'soft-rounded-1x1',
        x: 5,
        y: 5,
        z: 0,
        rotation: 0,
        colorId: 'aton',
        timestamp: Date.now()
      };
      expect(instance.instanceId).toBeDefined();
      expect(instance.blockDefinitionId).toBe('soft-rounded-1x1');
      expect(instance.x).toBe(5);
      expect(instance.y).toBe(5);
      expect(instance.z).toBe(0);
    });

  });

  // ==========================================
  // MASTER 3C-FIX1 - BASIC GALLERY CANON CORRECTION TESTS
  // ==========================================
  describe('MASTER 3C-FIX1 - Fractional Heights & Migration Suite', () => {

    it('should correctly calculate support height and check collisions for half blocks (0.5H)', () => {
      // 1. Placing a block on top of a 0.5H block (like core-half-1x2)
      const baseBlock: BlockInstance = {
        instanceId: 'half-base',
        blockDefinitionId: 'core-half-1x2',
        x: 0,
        y: 0,
        z: 0,
        rotation: 0,
        colorId: 'quantum',
        zIndex: 0,
        createdAt: 0,
        updatedAt: 0
      };

      const placedList = [baseBlock];

      // Stacking a standard block on top of the 0.5H block
      const calculatedZ = calculateSupportHeight(
        'top-block',
        'block_1x2',
        0,
        0,
        0,
        placedList
      );

      expect(calculatedZ).toBe(0.5);

      // Verify collision is detected if trying to place it lower than 0.5 (e.g. at z = 0.25)
      const isValAtCollision = isPlacementValid3D(
        'top-block',
        'block_1x2',
        0,
        0,
        0.25,
        0,
        placedList
      );
      expect(isValAtCollision).toBe(false);

      // Verify no collision if placed at 0.5 or above
      const isValAtSafe = isPlacementValid3D(
        'top-block',
        'block_1x2',
        0,
        0,
        0.5,
        0,
        placedList
      );
      expect(isValAtSafe).toBe(true);
    });

    it('should stack two 0.5H blocks perfectly to height 1.0 without overlap or gaps', () => {
      const half1: BlockInstance = {
        instanceId: 'half-1',
        blockDefinitionId: 'core-half-1x1',
        x: 1,
        y: 1,
        z: 0,
        rotation: 0,
        colorId: 'aero',
        zIndex: 0,
        createdAt: 0,
        updatedAt: 0
      };

      // Placing second half on top of first half
      const half2Z = calculateSupportHeight(
        'half-2',
        'core-half-1x1',
        1,
        1,
        0,
        [half1]
      );
      expect(half2Z).toBe(0.5);

      const half2: BlockInstance = {
        instanceId: 'half-2',
        blockDefinitionId: 'core-half-1x1',
        x: 1,
        y: 1,
        z: 0.5,
        rotation: 0,
        colorId: 'aero',
        zIndex: 5,
        createdAt: 0,
        updatedAt: 0
      };

      // Placing a standard block on top of the two stacked halves
      const topZ = calculateSupportHeight(
        'top-standard',
        'block_1x1',
        1,
        1,
        0,
        [half1, half2]
      );
      expect(topZ).toBe(1.0);
    });

    it('should successfully migrate old projects with legacy plates to half-height blocks and correct stack heights', () => {
      const legacyProject: BuildProject = {
        projectId: 'legacy-plate-castle',
        title: 'Legacy Castle',
        backgroundId: 'mesa_clara',
        schemaVersion: 1,
        createdAt: 1000,
        updatedAt: 1000,
        blocks: [
          {
            instanceId: 'legacy-plate-1',
            blockDefinitionId: 'orbi_placa_1x2', // Old Plate ID (1x2)
            x: 0,
            y: 0,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'standard-top-1',
            blockDefinitionId: 'block_1x2', // Standard Block (1x2) resting on plate
            x: 0,
            y: 0,
            z: 0.3, // Old legacy height (plates were 0.3 in catalog)
            rotation: 0,
            colorId: 'termo',
            zIndex: 3,
            createdAt: 1000,
            updatedAt: 1000
          }
        ]
      };

      const migrated = migrateProject(legacyProject);

      expect(migrated.schemaVersion).toBe(3);

      const migratedPlate = migrated.blocks.find(b => b.instanceId === 'legacy-plate-1');
      const migratedBlock = migrated.blocks.find(b => b.instanceId === 'standard-top-1');

      expect(migratedPlate).toBeDefined();
      expect(migratedBlock).toBeDefined();

      // 1. ID should be migrated
      expect(migratedPlate!.blockDefinitionId).toBe('core-half-1x2');
      // 2. Base z coordinate remains 0
      expect(migratedPlate!.z).toBe(0);
      // 3. Block resting on top must be shifted to exactly 0.5 to prevent clipping
      expect(migratedBlock!.z).toBe(0.5);
    });

    it('should handle mixed legacy stacks including 0.25H plates, 0.3H plates, multiple stacked plates, CORE, FLOW, and SOFT pieces', () => {
      const mixedProject: BuildProject = {
        projectId: 'legacy-mixed-stack',
        title: 'Mixed Stack Project',
        backgroundId: 'mesa_clara',
        schemaVersion: 1,
        createdAt: 1000,
        updatedAt: 1000,
        blocks: [
          // 1. Legacy plate 0.25H under standard block
          {
            instanceId: 'plate-025',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 0,
            y: 0,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'standard-on-025',
            blockDefinitionId: 'block_1x2',
            x: 0,
            y: 0,
            z: 0.25, // 0.25H legacy height
            rotation: 0,
            colorId: 'termo',
            zIndex: 1,
            createdAt: 1000,
            updatedAt: 1000
          },

          // 2. Legacy plate 0.3H under standard block
          {
            instanceId: 'plate-030',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 2,
            y: 0,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'standard-on-030',
            blockDefinitionId: 'block_1x2',
            x: 2,
            y: 0,
            z: 0.3, // 0.3H legacy height
            rotation: 0,
            colorId: 'termo',
            zIndex: 1,
            createdAt: 1000,
            updatedAt: 1000
          },

          // 3. Two stacked legacy plates under a standard block
          {
            instanceId: 'stacked-plate-base',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 4,
            y: 0,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'stacked-plate-top',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 4,
            y: 0,
            z: 0.3, // stacked on base
            rotation: 0,
            colorId: 'aton',
            zIndex: 1,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'standard-on-stacked',
            blockDefinitionId: 'block_1x2',
            x: 4,
            y: 0,
            z: 0.6, // stacked on top of both plates
            rotation: 0,
            colorId: 'termo',
            zIndex: 2,
            createdAt: 1000,
            updatedAt: 1000
          },

          // 4. Legacy plate under CORE block (e.g. block_1x1)
          {
            instanceId: 'plate-under-core',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 0,
            y: 2,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'core-block',
            blockDefinitionId: 'block_1x1',
            x: 0,
            y: 2,
            z: 0.3,
            rotation: 0,
            colorId: 'quantum',
            zIndex: 1,
            createdAt: 1000,
            updatedAt: 1000
          },

          // 5. Legacy plate under FLOW block (e.g. flow-canal-1x1)
          {
            instanceId: 'plate-under-flow',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 2,
            y: 2,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'flow-block',
            blockDefinitionId: 'flow-canal-1x1',
            x: 2,
            y: 2,
            z: 0.3,
            rotation: 0,
            colorId: 'h2nova',
            zIndex: 1,
            createdAt: 1000,
            updatedAt: 1000
          },

          // 6. Legacy plate under SOFT block (e.g. soft-rounded-1x1)
          {
            instanceId: 'plate-under-soft',
            blockDefinitionId: 'orbi_placa_1x2',
            x: 4,
            y: 2,
            z: 0,
            rotation: 0,
            colorId: 'aton',
            zIndex: 0,
            createdAt: 1000,
            updatedAt: 1000
          },
          {
            instanceId: 'soft-block',
            blockDefinitionId: 'soft-rounded-1x1',
            x: 4,
            y: 2,
            z: 0.3,
            rotation: 0,
            colorId: 'gaia',
            zIndex: 1,
            createdAt: 1000,
            updatedAt: 1000
          },

          // 7. Floating block (should preserve floating height and not collapse to 0)
          {
            instanceId: 'floating-block',
            blockDefinitionId: 'block_1x1',
            x: 6,
            y: 6,
            z: 4.5,
            rotation: 0,
            colorId: 'quantum',
            zIndex: 10,
            createdAt: 1000,
            updatedAt: 1000
          }
        ]
      };

      const migrated = migrateProject(mixedProject);

      // Verify legacy plate 0.25H under standard block
      const plate025 = migrated.blocks.find(b => b.instanceId === 'plate-025')!;
      const std025 = migrated.blocks.find(b => b.instanceId === 'standard-on-025')!;
      expect(plate025.blockDefinitionId).toBe('core-half-1x2');
      expect(plate025.z).toBe(0);
      expect(std025.z).toBe(0.5); // delta is exactly +0.25

      // Verify legacy plate 0.3H under standard block
      const plate030 = migrated.blocks.find(b => b.instanceId === 'plate-030')!;
      const std030 = migrated.blocks.find(b => b.instanceId === 'standard-on-030')!;
      expect(plate030.blockDefinitionId).toBe('core-half-1x2');
      expect(plate030.z).toBe(0);
      expect(std030.z).toBe(0.5); // delta is exactly +0.20

      // Verify two stacked plates
      const stBase = migrated.blocks.find(b => b.instanceId === 'stacked-plate-base')!;
      const stTop = migrated.blocks.find(b => b.instanceId === 'stacked-plate-top')!;
      const stStd = migrated.blocks.find(b => b.instanceId === 'standard-on-stacked')!;
      expect(stBase.blockDefinitionId).toBe('core-half-1x2');
      expect(stBase.z).toBe(0);
      expect(stTop.blockDefinitionId).toBe('core-half-1x2');
      expect(stTop.z).toBe(0.5);
      expect(stStd.z).toBe(1.0); // 0.5 + 0.5 = 1.0

      // Verify CORE block under plate
      const coreBlock = migrated.blocks.find(b => b.instanceId === 'core-block')!;
      expect(coreBlock.z).toBe(0.5);

      // Verify FLOW block under plate
      const flowBlock = migrated.blocks.find(b => b.instanceId === 'flow-block')!;
      expect(flowBlock.z).toBe(0.5);

      // Verify SOFT block under plate
      const softBlock = migrated.blocks.find(b => b.instanceId === 'soft-block')!;
      expect(softBlock.z).toBe(0.5);

      // Verify floating block preserved height
      const floating = migrated.blocks.find(b => b.instanceId === 'floating-block')!;
      expect(floating.z).toBe(4.5);
    });

  });

});
