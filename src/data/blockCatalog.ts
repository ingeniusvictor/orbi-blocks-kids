/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockDefinition, BlockInstance, GeometryTemplateKey } from '../types';
import { EDUCATIONAL_PIECES } from '../features/builder/data/educationalCatalog';
import { AVIATION_BLOCKS } from '../features/builder/data/aviationCatalog';

export const BLOCKS: BlockDefinition[] = [
  // BÁSICOS (12 piezas)
  {
    id: 'block_1x1',
    nameKey: 'Cubo Divertido (1x1)',
    category: 'basics',
    widthUnits: 1,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_1x1',
    defaultColor: 'aero',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 1, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aero',
    complexityLevel: 1,
    tags: ['cubo', 'básico']
  },
  {
    id: 'block_1x2',
    nameKey: 'Bloque Doble (1x2)',
    category: 'basics',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_1x2',
    defaultColor: 'termo',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'termo',
    complexityLevel: 1,
    tags: ['bloque', 'básico']
  },
  {
    id: 'block_1x3',
    nameKey: 'Bloque Triple (1x3)',
    category: 'basics',
    widthUnits: 3,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_1x3',
    defaultColor: 'foton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 3, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'foton',
    complexityLevel: 1,
    tags: ['bloque', 'básico']
  },
  {
    id: 'block_base_1x4',
    nameKey: 'Bloque Cuádruple (1x4)',
    category: 'basics',
    widthUnits: 4,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_base_1x4',
    defaultColor: 'aton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 1,
    tags: ['bloque', 'largo', 'básico']
  },
  {
    id: 'orbi_block_1x6',
    nameKey: 'Mega Viga (1x6)',
    category: 'basics',
    widthUnits: 6,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_block_1x6',
    defaultColor: 'hydro',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 6, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'hydro',
    complexityLevel: 2,
    tags: ['viga', 'básico']
  },
  {
    id: 'block_2x2',
    nameKey: 'Bloque Cuadrado (2x2)',
    category: 'basics',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_2x2',
    defaultColor: 'aton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 1,
    tags: ['cuadrado', 'básico']
  },
  {
    id: 'orbi_block_2x3',
    nameKey: 'Bloque Súper (2x3)',
    category: 'basics',
    widthUnits: 3,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_block_2x3',
    defaultColor: 'magne',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 3, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'magne',
    complexityLevel: 2,
    tags: ['grande', 'básico']
  },
  {
    id: 'orbi_block_2x4',
    nameKey: 'Bloque Gigante (2x4)',
    category: 'basics',
    widthUnits: 4,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_block_2x4',
    defaultColor: 'termo',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'termo',
    complexityLevel: 2,
    tags: ['gigante', 'básico']
  },
  {
    id: 'core-half-1x1',
    nameKey: 'Medio Cubo (1x1x0.5)',
    category: 'basics',
    widthUnits: 1,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'core-half-1x1',
    defaultColor: 'aero',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 1, depth: 1, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aero',
    complexityLevel: 1,
    tags: ['medio', 'cubo', 'básico'],
    heightProfile: 'half'
  },
  {
    id: 'core-half-1x2',
    nameKey: 'Medio Bloque (1x2x0.5)',
    category: 'basics',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'core-half-1x2',
    defaultColor: 'quantum',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 1, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'quantum',
    complexityLevel: 1,
    tags: ['medio', 'bloque', 'básico'],
    heightProfile: 'half'
  },
  {
    id: 'core-half-1x3',
    nameKey: 'Medio Bloque (1x3x0.5)',
    category: 'basics',
    widthUnits: 3,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'core-half-1x3',
    defaultColor: 'foton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 3, depth: 1, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'foton',
    complexityLevel: 1,
    tags: ['medio', 'bloque', 'triple', 'básico'],
    heightProfile: 'half'
  },
  {
    id: 'core-half-1x4',
    nameKey: 'Medio Bloque (1x4x0.5)',
    category: 'basics',
    widthUnits: 4,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'core-half-1x4',
    defaultColor: 'h2nova',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 1, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'h2nova',
    complexityLevel: 2,
    tags: ['medio', 'bloque', 'largo', 'básico'],
    heightProfile: 'half'
  },
  {
    id: 'core-half-2x2',
    nameKey: 'Medio Bloque (2x2x0.5)',
    category: 'basics',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'core-half-2x2',
    defaultColor: 'gaia',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 2, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'gaia',
    complexityLevel: 1,
    tags: ['medio', 'cuadrado', 'básico'],
    heightProfile: 'half'
  },
  {
    id: 'block_alto_1x1',
    nameKey: 'Columna Alta (1x1x2)',
    category: 'basics',
    widthUnits: 1,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_alto_1x1',
    defaultColor: 'quantum',
    family: 'basic_blocks',
    geometryTemplate: 'TallColumnTemplate',
    dimensions: { width: 1, depth: 1, height: 2 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'quantum',
    complexityLevel: 1,
    tags: ['columna', 'alta', 'básico'],
    heightProfile: 'double'
  },

  // FORMAS (10 piezas)
  {
    id: 'block_inclinado_1x2',
    nameKey: 'Rampa Suave (1x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_inclinado_1x2',
    defaultColor: 'kinetrix',
    family: 'slopes',
    geometryTemplate: 'StraightSlopeTemplate',
    dimensions: { width: 2, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wedge',
    connectionProfileKey: 'orbi_smooth_slope',
    thumbnailRendererKey: 'isometric_slope',
    defaultEnergyId: 'kinetrix',
    complexityLevel: 2,
    tags: ['rampa', 'inclinada', 'formas']
  },
  {
    id: 'orbi_rampa_2x2',
    nameKey: 'Rampa Ancha (2x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_rampa_2x2',
    defaultColor: 'termo',
    family: 'slopes',
    geometryTemplate: 'StraightSlopeTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wedge',
    connectionProfileKey: 'orbi_smooth_slope',
    thumbnailRendererKey: 'isometric_slope',
    defaultEnergyId: 'termo',
    complexityLevel: 2,
    tags: ['rampa', 'ancha', 'formas']
  },
  {
    id: 'orbi_esquina_inclinada',
    nameKey: 'Esquina Inclinada (2x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_esquina_inclinada',
    defaultColor: 'foton',
    family: 'slopes',
    geometryTemplate: 'CornerSlopeTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wedge',
    connectionProfileKey: 'orbi_smooth_slope',
    thumbnailRendererKey: 'isometric_slope_corner',
    defaultEnergyId: 'foton',
    complexityLevel: 3,
    tags: ['esquina', 'rampa', 'formas']
  },
  {
    id: 'block_arco_2x1',
    nameKey: 'Arco de Puente (2x1)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_arco_2x1',
    defaultColor: 'h2nova',
    family: 'curves',
    geometryTemplate: 'ArchTemplate',
    dimensions: { width: 2, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'arch',
    connectionProfileKey: 'orbi_frame_connection',
    thumbnailRendererKey: 'isometric_arch',
    defaultEnergyId: 'h2nova',
    complexityLevel: 2,
    tags: ['arco', 'puente', 'formas']
  },
  {
    id: 'orbi_arco_largo_4x1',
    nameKey: 'Arco Largo (4x1)',
    category: 'shapes',
    widthUnits: 4,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_arco_largo_4x1',
    defaultColor: 'aero',
    family: 'curves',
    geometryTemplate: 'ArchTemplate',
    dimensions: { width: 4, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'arch',
    connectionProfileKey: 'orbi_frame_connection',
    thumbnailRendererKey: 'isometric_arch',
    defaultEnergyId: 'aero',
    complexityLevel: 2,
    tags: ['arco', 'largo', 'formas']
  },
  {
    id: 'block_ventana_2x2',
    nameKey: 'Marco de Ventana (2x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_ventana_2x2',
    defaultColor: 'gaia',
    family: 'architecture',
    geometryTemplate: 'WindowFrameTemplate',
    dimensions: { width: 2, depth: 1, height: 2 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'window',
    connectionProfileKey: 'orbi_frame_connection',
    thumbnailRendererKey: 'isometric_window',
    defaultEnergyId: 'gaia',
    complexityLevel: 2,
    tags: ['ventana', 'marco', 'formas']
  },
  {
    id: 'orbi_marco_puerta_2x3',
    nameKey: 'Marco de Puerta (2x1x3)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_marco_puerta_2x3',
    defaultColor: 'termo',
    family: 'architecture',
    geometryTemplate: 'DoorFrameTemplate',
    dimensions: { width: 2, depth: 1, height: 3 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'door',
    connectionProfileKey: 'orbi_frame_connection',
    thumbnailRendererKey: 'isometric_door',
    defaultEnergyId: 'termo',
    complexityLevel: 3,
    tags: ['puerta', 'marco', 'formas']
  },
  {
    id: 'HABITAT-03',
    nameKey: 'Adaptador Muro-a-Techo 45° (2x2)',
    category: 'habitat',
    constructionFamily: 'habitat',
    displayFamily: 'ORBI HABITAT',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_adaptador_techo_2x2',
    defaultColor: 'termo',
    heightProfile: 'standard',
    family: 'habitat',
    geometryTemplate: 'HabitatAdapterTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_slope',
    defaultEnergyId: 'termo',
    complexityLevel: 1,
    tags: ['habitat', 'roof', 'adapter', '45deg'],
    placementStrategy: 'connector'
  },
  {
    id: 'orbi_techo_curvo_2x2',
    nameKey: 'Techo Curvo (2x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_techo_curvo_2x2',
    defaultColor: 'foton',
    family: 'curves',
    geometryTemplate: 'StraightSlopeTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wedge',
    connectionProfileKey: 'orbi_smooth_slope',
    thumbnailRendererKey: 'isometric_slope',
    defaultEnergyId: 'foton',
    complexityLevel: 2,
    tags: ['techo', 'curvo', 'formas']
  },
  {
    id: 'orbi_media_curva_1x2',
    nameKey: 'Media Curva (1x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_media_curva_1x2',
    defaultColor: 'magne',
    family: 'curves',
    geometryTemplate: 'StraightSlopeTemplate',
    dimensions: { width: 2, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wedge',
    connectionProfileKey: 'orbi_smooth_slope',
    thumbnailRendererKey: 'isometric_slope',
    defaultEnergyId: 'magne',
    complexityLevel: 2,
    tags: ['curva', 'media', 'formas']
  },
  {
    id: 'orbi_bloque_semicircular_2x2',
    nameKey: 'Bloque Semicircular (2x2)',
    category: 'shapes',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_bloque_semicircular_2x2',
    defaultColor: 'hydro',
    family: 'curves',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'hydro',
    complexityLevel: 2,
    tags: ['semicirculo', 'curva', 'formas']
  },

  // ESPECIALES (8 piezas)
  {
    id: 'orbi_base_vehiculo_4x2',
    nameKey: 'Base de Vehículo (4x2)',
    category: 'special',
    widthUnits: 4,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_base_vehiculo_4x2',
    defaultColor: 'kinetrix',
    family: 'vehicles',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 2, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'thin',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'kinetrix',
    complexityLevel: 2,
    tags: ['vehículo', 'base', 'especiales']
  },
  {
    id: 'orbi_rueda_grande_2x2',
    nameKey: 'Rueda Grande (2x2)',
    category: 'special',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_rueda_grande_2x2',
    defaultColor: 'termo',
    family: 'motion',
    geometryTemplate: 'WheelTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wheel',
    connectionProfileKey: 'orbi_axial_connection',
    thumbnailRendererKey: 'isometric_wheel',
    defaultEnergyId: 'termo',
    complexityLevel: 2,
    tags: ['rueda', 'grande', 'especiales']
  },
  {
    id: 'block_rueda_1x1',
    nameKey: 'Rueda Pequeña (1x1)',
    category: 'special',
    widthUnits: 1,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'block_rueda_1x1',
    defaultColor: 'gaia',
    family: 'motion',
    geometryTemplate: 'WheelTemplate',
    dimensions: { width: 1, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'wheel',
    connectionProfileKey: 'orbi_axial_connection',
    thumbnailRendererKey: 'isometric_wheel',
    defaultEnergyId: 'gaia',
    complexityLevel: 1,
    tags: ['rueda', 'pequeña', 'especiales']
  },
  {
    id: 'orbi_eje_simple_1x2',
    nameKey: 'Eje Simple (1x2)',
    category: 'special',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_eje_simple_1x2',
    defaultColor: 'aton',
    family: 'motion',
    geometryTemplate: 'AxleTemplate',
    dimensions: { width: 2, depth: 1, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'thin',
    connectionProfileKey: 'orbi_axial_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 2,
    tags: ['eje', 'conector', 'especiales']
  },
  {
    id: 'orbi_rotor_1x1',
    nameKey: 'Conector de Rotor (1x1)',
    category: 'special',
    widthUnits: 1,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_rotor_1x1',
    defaultColor: 'magne',
    family: 'motion',
    geometryTemplate: 'RotorTemplate',
    dimensions: { width: 1, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_rotor_center',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'magne',
    complexityLevel: 2,
    tags: ['rotor', 'giro', 'especiales']
  },
  {
    id: 'orbi_helice_3x3',
    nameKey: 'Hélice de Giro (3x3)',
    category: 'special',
    widthUnits: 3,
    heightUnits: 3,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_helice_3x3',
    defaultColor: 'aero',
    family: 'motion',
    geometryTemplate: 'RotorTemplate',
    dimensions: { width: 3, depth: 3, height: 0.5 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'thin',
    connectionProfileKey: 'orbi_no_stack',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aero',
    complexityLevel: 3,
    tags: ['hélice', 'viento', 'especiales']
  },
  {
    id: 'orbi_valla_1x3',
    nameKey: 'Valla de Jardín (1x3)',
    category: 'special',
    widthUnits: 3,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_valla_1x3',
    defaultColor: 'gaia',
    family: 'environment',
    geometryTemplate: 'FenceTemplate',
    dimensions: { width: 3, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_environment_base',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'gaia',
    complexityLevel: 1,
    tags: ['valla', 'jardín', 'especiales']
  },
  {
    id: 'orbi_copa_arbol',
    nameKey: 'Copa de Árbol (2x2x2)',
    category: 'special',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'orbi_copa_arbol',
    defaultColor: 'aton',
    family: 'environment',
    geometryTemplate: 'OrganicCloudTemplate',
    dimensions: { width: 2, depth: 2, height: 2 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_environment_base',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 1,
    tags: ['árbol', 'copa', 'especiales']
  },
  // REDONDEADOS (7 piezas)
  {
    id: 'soft-rounded-1x1',
    nameKey: 'Redondeado 1x1',
    category: 'soft',
    widthUnits: 1,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-1x1',
    defaultColor: 'aero',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 1, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aero',
    complexityLevel: 1,
    tags: ['redondeado', 'suave', '1x1']
  },
  {
    id: 'soft-rounded-1x2',
    nameKey: 'Redondeado 1x2',
    category: 'soft',
    widthUnits: 2,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-1x2',
    defaultColor: 'termo',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'termo',
    complexityLevel: 1,
    tags: ['redondeado', 'suave', '1x2']
  },
  {
    id: 'soft-rounded-1x3',
    nameKey: 'Redondeado 1x3',
    category: 'soft',
    widthUnits: 3,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-1x3',
    defaultColor: 'foton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 3, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'foton',
    complexityLevel: 1,
    tags: ['redondeado', 'suave', '1x3']
  },
  {
    id: 'soft-rounded-1x4',
    nameKey: 'Redondeado 1x4',
    category: 'soft',
    widthUnits: 4,
    heightUnits: 1,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-1x4',
    defaultColor: 'aton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 1,
    tags: ['redondeado', 'suave', 'largo', '1x4']
  },
  {
    id: 'soft-rounded-2x2',
    nameKey: 'Redondeado 2x2',
    category: 'soft',
    widthUnits: 2,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-2x2',
    defaultColor: 'aton',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 1,
    tags: ['redondeado', 'suave', 'cuadrado', '2x2']
  },
  {
    id: 'soft-rounded-2x3',
    nameKey: 'Redondeado 2x3',
    category: 'soft',
    widthUnits: 3,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-2x3',
    defaultColor: 'magne',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 3, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'magne',
    complexityLevel: 2,
    tags: ['redondeado', 'suave', '2x3']
  },
  {
    id: 'soft-rounded-2x4',
    nameKey: 'Redondeado 2x4',
    category: 'soft',
    widthUnits: 4,
    heightUnits: 2,
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'soft-rounded-2x4',
    defaultColor: 'termo',
    family: 'basic_blocks',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'termo',
    complexityLevel: 2,
    tags: ['redondeado', 'suave', 'gigante', '2x4']
  }
];

export const MOTION_BLOCKS: BlockDefinition[] = [
  {
    id: 'motion-01-chassis-2x4',
    nameKey: 'Chasis de Vagón 2x4',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 4,
    heightUnits: 2,
    heightProfile: 'half',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-01-chassis-2x4',
    defaultColor: 'aero',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aero',
    complexityLevel: 1,
    tags: ['chasis', 'vagón', 'vehículo', 'motion', 'ruedas'],
    motionCategory: 'chassis',
    wheelCount: 4,
    wheelSystem: {
      axleCount: 2,
      wheelCount: 4,
      wheelRadius: 0.35,
      wheelWidth: 0.18,
      axleOffsetZ: [-1, 1],
      wheelRotationAxis: 'x',
      visualRotationEnabled: true,
      physicalSimulationEnabled: false
    },
    couplingPoints: [
      { id: 'c_front', side: 'front', localPosition: [2, 0, 0], forwardVector: [1, 0, 0], couplingType: 'orbi-universal-train' },
      { id: 'c_rear', side: 'rear', localPosition: [-2, 0, 0], forwardVector: [-1, 0, 0], couplingType: 'orbi-universal-train' }
    ],
    educationalDescription: 'Chasis estándar de 2x4 para construir vagones y autos compactos.',
    futureVehicleUses: ['Vagón de tren', 'Auto pequeño', 'Remolque', 'Carrito']
  },
  {
    id: 'motion-02-chassis-2x6',
    nameKey: 'Chasis Largo 2x6',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 6,
    heightUnits: 2,
    heightProfile: 'half',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-02-chassis-2x6',
    defaultColor: 'termo',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 6, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'termo',
    complexityLevel: 2,
    tags: ['chasis', 'largo', 'autobús', 'camión', 'motion'],
    motionCategory: 'chassis',
    wheelCount: 4,
    wheelSystem: {
      axleCount: 2,
      wheelCount: 4,
      wheelRadius: 0.35,
      wheelWidth: 0.18,
      axleOffsetZ: [-2, 2],
      wheelRotationAxis: 'x',
      visualRotationEnabled: true,
      physicalSimulationEnabled: false
    },
    couplingPoints: [
      { id: 'c_front', side: 'front', localPosition: [3, 0, 0], forwardVector: [1, 0, 0], couplingType: 'orbi-universal-train' },
      { id: 'c_rear', side: 'rear', localPosition: [-3, 0, 0], forwardVector: [-1, 0, 0], couplingType: 'orbi-universal-train' }
    ],
    educationalDescription: 'Chasis extendido de 2x6 para vehículos largos o colectivos.',
    futureVehicleUses: ['Autobús', 'Camión', 'Vagón largo', 'Vehículo creativo']
  },
  {
    id: 'motion-03-locomotive-chassis-2x4',
    nameKey: 'Chasis Locomotora 2x4',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 4,
    heightUnits: 2,
    heightProfile: 'half',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-03-locomotive-chassis-2x4',
    defaultColor: 'foton',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'foton',
    complexityLevel: 2,
    tags: ['chasis', 'locomotora', 'tren', 'motion'],
    motionCategory: 'chassis',
    wheelCount: 4,
    wheelSystem: {
      axleCount: 2,
      wheelCount: 4,
      wheelRadius: 0.38,
      wheelWidth: 0.18,
      axleOffsetZ: [-1, 1],
      wheelRotationAxis: 'x',
      visualRotationEnabled: true,
      physicalSimulationEnabled: false
    },
    couplingPoints: [
      { id: 'c_rear', side: 'rear', localPosition: [-2, 0, 0], forwardVector: [-1, 0, 0], couplingType: 'orbi-universal-train' }
    ],
    educationalDescription: 'Chasis de locomotora con orientación frontal marcada y acople trasero.',
    futureVehicleUses: ['Locomotora principal', 'Tractor de arrastre']
  },
  {
    id: 'motion-04-front-curved-2x2',
    nameKey: 'Frente Curvo ORBI 2x2',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 2,
    heightUnits: 2,
    heightProfile: 'standard',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-04-front-curved-2x2',
    defaultColor: 'hydro',
    geometryTemplate: 'StraightSlopeTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_slope',
    defaultEnergyId: 'hydro',
    complexityLevel: 1,
    tags: ['frente', 'aerodinámico', 'locomotora', 'curvo'],
    motionCategory: 'train-body',
    educationalDescription: 'Frontal redondeado aerodinámico para locomotoras y frentes de vehículos.',
    futureVehicleUses: ['Frente de tren', 'Cromado aerodinámico']
  },
  {
    id: 'motion-05-boiler-curved-2x2',
    nameKey: 'Caldera Curva 2x2',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 2,
    heightUnits: 2,
    heightProfile: 'standard',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-05-boiler-curved-2x2',
    defaultColor: 'aton',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'aton',
    complexityLevel: 1,
    tags: ['caldera', 'tanque', 'locomotora', 'vapor'],
    motionCategory: 'train-body',
    educationalDescription: 'Cuerpo cilíndrico horizontal estilizado para simular la caldera de vapor.',
    futureVehicleUses: ['Caldera de locomotora', 'Cisterna', 'Tanque de combustible']
  },
  {
    id: 'motion-06-train-cab-2x2',
    nameKey: 'Cabina ORBI 2x2',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 2,
    heightUnits: 2,
    heightProfile: 'double',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-06-train-cab-2x2',
    defaultColor: 'magne',
    geometryTemplate: 'CabTemplate',
    dimensions: { width: 2, depth: 2, height: 2 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_frame_connection',
    thumbnailRendererKey: 'isometric_cab',
    defaultEnergyId: 'magne',
    complexityLevel: 2,
    tags: ['cabina', 'conductor', 'tren', 'ventana'],
    motionCategory: 'cab',
    educationalDescription: 'Módulo de cabina para el maquinista con aperturas amplias.',
    futureVehicleUses: ['Cabina de tren', 'Puesto de control', 'Camioneta']
  },
  {
    id: 'motion-07-rounded-roof-2x2',
    nameKey: 'Techo de Cabina 2x2',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 2,
    heightUnits: 2,
    heightProfile: 'half',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-07-rounded-roof-2x2',
    defaultColor: 'aero',
    geometryTemplate: 'ThinPlateTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'thin',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_plate',
    defaultEnergyId: 'aero',
    complexityLevel: 1,
    tags: ['techo', 'cabina', 'cubierta', 'curvo'],
    motionCategory: 'roof',
    educationalDescription: 'Cubierta redondeada SOFT para rematar cabinas y estructuras.',
    futureVehicleUses: ['Techo de locomotora', 'Cúpula', 'Toldo de auto']
  },
  {
    id: 'motion-08-chimney-1x1',
    nameKey: 'Chimenea ORBI 1x1',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 1,
    heightUnits: 1,
    heightProfile: 'standard',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-08-chimney-1x1',
    defaultColor: 'termo',
    geometryTemplate: 'AxleTemplate',
    dimensions: { width: 1, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'termo',
    complexityLevel: 1,
    tags: ['chimenea', 'vapor', 'detalle', 'locomotora'],
    motionCategory: 'vehicle-detail',
    educationalDescription: 'Cilindro con borde acampanado superior para escape de vapor.',
    futureVehicleUses: ['Chimenea de vapor', 'Tubo de escape', 'Bomba']
  },
  {
    id: 'motion-09-steam-dome-1x1',
    nameKey: 'Domo Redondeado 1x1',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 1,
    heightUnits: 1,
    heightProfile: 'half',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-09-steam-dome-1x1',
    defaultColor: 'foton',
    geometryTemplate: 'ThinPlateTemplate',
    dimensions: { width: 1, depth: 1, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'thin',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_plate',
    defaultEnergyId: 'foton',
    complexityLevel: 1,
    tags: ['domo', 'vapor', 'campana', 'detalle'],
    motionCategory: 'vehicle-detail',
    educationalDescription: 'Domo bajo con tapa semi-esférica para decoración de caldera.',
    futureVehicleUses: ['Domo de vapor', 'Luz superior', 'Sirena']
  },
  {
    id: 'motion-10-windshield-2x2',
    nameKey: 'Marco Ventana ORBI 2x2',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 2,
    heightUnits: 2,
    heightProfile: 'double',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-10-windshield-2x2',
    defaultColor: 'hydro',
    geometryTemplate: 'WindowFrameTemplate',
    dimensions: { width: 2, depth: 2, height: 2 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'window',
    connectionProfileKey: 'orbi_frame_connection',
    thumbnailRendererKey: 'isometric_window',
    defaultEnergyId: 'hydro',
    complexityLevel: 2,
    tags: ['ventana', 'parabrisas', 'cristal', 'visión'],
    motionCategory: 'cab',
    educationalDescription: 'Marco robusto MAXI con panel transparente central.',
    futureVehicleUses: ['Parabrisas de tren', 'Ventanal de bus', 'Cabina de nave']
  },
  {
    id: 'motion-11-fender-double-2x2',
    nameKey: 'Guardabarros Doble 2x2',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 2,
    heightUnits: 2,
    heightProfile: 'standard',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-11-fender-double-2x2',
    defaultColor: 'aton',
    geometryTemplate: 'ArchTemplate',
    dimensions: { width: 2, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'arch',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_arch',
    defaultEnergyId: 'aton',
    complexityLevel: 2,
    tags: ['guardabarros', 'ruedas', 'arco', 'protección'],
    motionCategory: 'vehicle-detail',
    educationalDescription: 'Dos arcos laterales para dar holgura a las ruedas del vehículo.',
    futureVehicleUses: ['Guardabarros de auto', 'Cubreruedas de vagón']
  },
  {
    id: 'motion-12-open-wagon-2x4',
    nameKey: 'Vagón Abierto 2x4',
    category: 'vehicles',
    family: 'motion',
    constructionFamily: 'motion',
    displayFamily: 'ORBI MOTION',
    catalogCategory: 'vehicles',
    widthUnits: 4,
    heightUnits: 2,
    heightProfile: 'standard',
    allowedRotations: [0, 90, 180, 270],
    rendererKey: 'motion-12-open-wagon-2x4',
    defaultColor: 'magne',
    geometryTemplate: 'RectangularBlockTemplate',
    dimensions: { width: 4, depth: 2, height: 1 },
    allowedRotationSteps: { x: [0], y: [0], z: [0, 90, 180, 270] },
    placementProfileKey: 'standard',
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: 'isometric_block',
    defaultEnergyId: 'magne',
    complexityLevel: 2,
    tags: ['vagón', 'carga', 'abierto', 'ruedas', 'contenedor'],
    motionCategory: 'train-body',
    wheelCount: 4,
    wheelSystem: {
      axleCount: 2,
      wheelCount: 4,
      wheelRadius: 0.35,
      wheelWidth: 0.18,
      axleOffsetZ: [-1, 1],
      wheelRotationAxis: 'x',
      visualRotationEnabled: true,
      physicalSimulationEnabled: false
    },
    couplingPoints: [
      { id: 'c_front', side: 'front', localPosition: [2, 0, 0], forwardVector: [1, 0, 0], couplingType: 'orbi-universal-train' },
      { id: 'c_rear', side: 'rear', localPosition: [-2, 0, 0], forwardVector: [-1, 0, 0], couplingType: 'orbi-universal-train' }
    ],
    educationalDescription: 'Caja baja con bordes elevados y espacio interior para transportar carga.',
    futureVehicleUses: ['Vagón de carga', 'Volquete', 'Camioneta de carga']
  }
];

import {
  UNIVERSAL_REFERENCE_PIECES,
  convertUniversalPieceToBlockDef
} from '../features/builder/data/universalCatalog';

export const UNIVERSAL_BLOCKS: BlockDefinition[] = UNIVERSAL_REFERENCE_PIECES.map(p =>
  convertUniversalPieceToBlockDef(p)
);

BLOCKS.push(...EDUCATIONAL_PIECES);
BLOCKS.push(...MOTION_BLOCKS);
BLOCKS.push(...UNIVERSAL_BLOCKS);
BLOCKS.push(...AVIATION_BLOCKS);

BLOCKS.forEach(block => {
  if (block.category === 'special') {
    block.constructionFamily = 'legacy-special';
    block.catalogCategory = 'special';
    block.displayFamily = 'ORBI LEGACY';
    block.catalogStatus = 'legacy-pending-physical-audit';
  } else if (block.family === 'aviation' || block.category === 'aviation' || block.constructionFamily === 'aviation') {
    block.constructionFamily = 'aviation';
    block.category = 'aviation';
    block.catalogCategory = 'aviation';
    block.displayFamily = 'ORBI AVIATION';
  } else if (block.family === 'motion' || block.category === 'vehicles' || block.constructionFamily === 'motion') {
    block.constructionFamily = 'motion';
    block.category = 'vehicles';
    block.catalogCategory = 'vehicles';
    block.displayFamily = 'ORBI MOTION';
  } else if (block.id.startsWith('EDU-') || block.category === 'learn' || block.category === 'tubular') {
    block.constructionFamily = 'flow';
    block.category = 'tubular';
    block.catalogCategory = 'tubular';
    block.displayFamily = 'ORBI FLOW';
  } else if (block.category === 'basics') {
    block.constructionFamily = 'core';
    block.catalogCategory = 'basics';
    block.displayFamily = 'ORBI CORE';
  } else if (block.category === 'soft') {
    block.constructionFamily = 'soft';
    block.catalogCategory = 'soft';
    block.displayFamily = 'ORBI SOFT';
  } else if (block.category === 'shapes') {
    block.constructionFamily = 'legacy-shape';
    block.catalogCategory = 'shapes';
    block.displayFamily = 'ORBI LEGACY';
    block.catalogStatus = 'legacy-pending-physical-audit';
  } else if (block.category === 'mechanisms' || block.category === 'habitat' || block.category === 'nature' || block.category === 'creatures') {
    block.constructionFamily = block.category as any;
    block.catalogCategory = block.category as any;
    block.displayFamily = `ORBI ${(block.category as string).toUpperCase()}` as any;
  }
});

/**
 * Piezas que solo existen en creaciones antiguas: no aparecen en la bandeja.
 * La puerta estuvo registrada con un piso de alto, aunque siempre se dibujó de tres. Donde ya
 * había algo apoyado encima, conserva esa medida para que la creación no cambie.
 */
export const SHORT_DOOR_ID = 'HABITAT-01-H1';
const RETIRED_BLOCKS: BlockDefinition[] = BLOCKS.filter(b => b.id === 'HABITAT-01').map(door => ({
  ...door, id: SHORT_DOOR_ID, dimensions: { ...door.dimensions, height: 1 }
}));

export function getBlockDefinitionById(id: string): BlockDefinition {
  return BLOCKS.find(b => b.id === id) || RETIRED_BLOCKS.find(b => b.id === id) || BLOCKS[0];
}

// ==========================================
// PARAMETRIC PIECE REGISTRY SYSTEM
// ==========================================

// 1. Geometry Template Registry
export interface GeometryTemplate {
  key: GeometryTemplateKey;
  name: string;
  description: string;
  hasStuds: boolean;
  requiresExtrusion: boolean;
}

export class GeometryTemplateRegistryClass {
  private registry = new Map<GeometryTemplateKey, GeometryTemplate>();

  constructor() {
    this.prepopulate();
  }

  register(template: GeometryTemplate): void {
    this.registry.set(template.key, template);
  }

  get(key: GeometryTemplateKey): GeometryTemplate | undefined {
    return this.registry.get(key);
  }

  has(key: GeometryTemplateKey): boolean {
    return this.registry.has(key);
  }

  getAll(): GeometryTemplate[] {
    return Array.from(this.registry.values());
  }

  private prepopulate() {
    const templates: GeometryTemplate[] = [
      { key: 'RectangularBlockTemplate', name: 'Bloque Rectangular', description: 'Bloque básico prismático con conectores superiores estándar.', hasStuds: true, requiresExtrusion: false },
      { key: 'ThinPlateTemplate', name: 'Placa Delgada', description: 'Placa de un tercio de altura de un bloque estándar con conectores.', hasStuds: true, requiresExtrusion: false },
      { key: 'TallColumnTemplate', name: 'Columna Alta', description: 'Columna con el doble de altura de un bloque estándar.', hasStuds: true, requiresExtrusion: false },
      { key: 'StraightSlopeTemplate', name: 'Rampa Recta', description: 'Rampa inclinada de superficie lisa para deslizamiento o techos.', hasStuds: false, requiresExtrusion: true },
      { key: 'CornerSlopeTemplate', name: 'Esquina Inclinada', description: 'Esquina de rampa para uniones angulares de techos o rampas.', hasStuds: false, requiresExtrusion: true },
      { key: 'ArchTemplate', name: 'Arco de Puente', description: 'Pieza con apertura arqueada inferior para soporte o túneles.', hasStuds: true, requiresExtrusion: true },
      { key: 'WindowFrameTemplate', name: 'Marco de Ventana', description: 'Marco vertical con alféizar y cristal transparente integrado.', hasStuds: true, requiresExtrusion: true },
      { key: 'DoorFrameTemplate', name: 'Marco de Puerta', description: 'Marco de puerta con dintel, umbral y hoja empotrada.', hasStuds: true, requiresExtrusion: true },
      { key: 'CabTemplate', name: 'Cabina', description: 'Cabina con ventanas a los cuatro lados y techo con conectores.', hasStuds: true, requiresExtrusion: true },
      { key: 'HingeTemplate', name: 'Bisagra Articulada', description: 'Mecanismo de bisagra pivotante para rotación angular de hojas.', hasStuds: true, requiresExtrusion: false },
      { key: 'TurntableTemplate', name: 'Plataforma Giratoria', description: 'Base con plato giratorio 360 grados.', hasStuds: true, requiresExtrusion: false },
      { key: 'DumperTemplate', name: 'Tolva Basculante', description: 'Caja basculante de camión de volteo con eje de inclinación.', hasStuds: false, requiresExtrusion: false },
      { key: 'LoaderBucketTemplate', name: 'Pala de Cargadora', description: 'Cuchara excavadora móvil con dientes de agarre.', hasStuds: true, requiresExtrusion: false },
      { key: 'PropellerTemplate', name: 'Módulo de Hélice', description: 'Aspas de rotación aerodinámica.', hasStuds: true, requiresExtrusion: false },
      { key: 'TreeTrunkTemplate', name: 'Tronco de Árbol', description: 'Cilindro flautado de madera.', hasStuds: true, requiresExtrusion: false },
      { key: 'TreeFoliageTemplate', name: 'Follaje de Árbol', description: 'Copa orgánica de hojas.', hasStuds: false, requiresExtrusion: false },
      { key: 'EyeBlockTemplate', name: 'Bloque de Ojos', description: 'Bloque con pupilas y esclera blanca.', hasStuds: true, requiresExtrusion: false },
      { key: 'FenceTemplate', name: 'Valla de Jardín', description: 'Cerca perimetral con postes y travesaños horizontales.', hasStuds: false, requiresExtrusion: false },
      { key: 'WheelTemplate', name: 'Rueda Giratoria', description: 'Rueda cilíndrica con llanta de tracción y centro de eje axial.', hasStuds: false, requiresExtrusion: false },
      { key: 'AxleTemplate', name: 'Eje Simple', description: 'Pieza cilíndrica delgada para acoplar ruedas de movimiento.', hasStuds: false, requiresExtrusion: false },
      { key: 'RotorTemplate', name: 'Conector de Rotor / Hélice', description: 'Pieza de eje con aspas de hélice integradas para rotación.', hasStuds: false, requiresExtrusion: false },
      { key: 'OrganicCloudTemplate', name: 'Copa Orgánica', description: 'Forma esférica irregular simulando follaje o nubes.', hasStuds: false, requiresExtrusion: false },
      { key: 'ChannelTemplate', name: 'Canal Técnico', description: 'Canal longitudinal para enrutamiento o guiado de ejes y energía.', hasStuds: false, requiresExtrusion: true },
      { key: 'ConnectorTemplate', name: 'Conector de Acople', description: 'Pieza pequeña para unión y fijación macho/hembra de sub-estructuras.', hasStuds: true, requiresExtrusion: false },
      { key: 'CockpitTemplate', name: 'Cabina Aerodinámica', description: 'Cabina con parabrisas panorámico para aviación.', hasStuds: true, requiresExtrusion: true },
      { key: 'FuselageTemplate', name: 'Fuselaje Tubular', description: 'Estructura cilíndrica aerodinámica para cuerpo de avión.', hasStuds: true, requiresExtrusion: true },
      { key: 'WingTemplate', name: 'Ala Principal', description: 'Superficie alar plana/curva para sustentación aérea.', hasStuds: true, requiresExtrusion: true },
      { key: 'TailFinTemplate', name: 'Cola Estabilizadora', description: 'Estabilizador de deriva vertical.', hasStuds: true, requiresExtrusion: true },
      { key: 'LandingGearTemplate', name: 'Tren de Aterrizaje', description: 'Estructura de soporte de ruedas para aterrizaje.', hasStuds: true, requiresExtrusion: true },
      { key: 'HelicopterRotorTemplate', name: 'Rotor Superior', description: 'Rotor de helicóptero cinético.', hasStuds: true, requiresExtrusion: true },
      { key: 'HabitatAdapterTemplate', name: 'Adaptador de Techo 45°', description: 'Adaptador angular de muro a techo.', hasStuds: true, requiresExtrusion: true }
    ];
    templates.forEach(t => this.register(t));
  }
}
export const GeometryTemplateRegistry = new GeometryTemplateRegistryClass();

// 2. Placement Profile Registry
export interface PlacementProfile {
  key: string;
  name: string;
  canStackOnTop: boolean;
  canBeStackedUpon: boolean;
  snapsToGrid: boolean;
  requiredGroundSupport: boolean;
}

export class PlacementProfileRegistryClass {
  private registry = new Map<string, PlacementProfile>();

  constructor() {
    this.prepopulate();
  }

  register(profile: PlacementProfile): void {
    this.registry.set(profile.key, profile);
  }

  get(key: string): PlacementProfile | undefined {
    return this.registry.get(key);
  }

  has(key: string): boolean {
    return this.registry.has(key);
  }

  getAll(): PlacementProfile[] {
    return Array.from(this.registry.values());
  }

  private prepopulate() {
    const profiles: PlacementProfile[] = [
      { key: 'standard', name: 'Estándar', canStackOnTop: true, canBeStackedUpon: true, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'thin', name: 'Placa Delgada', canStackOnTop: true, canBeStackedUpon: true, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'wedge', name: 'Inclinado', canStackOnTop: true, canBeStackedUpon: false, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'arch', name: 'Estructura Arco', canStackOnTop: true, canBeStackedUpon: true, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'window', name: 'Marco Ventana', canStackOnTop: true, canBeStackedUpon: true, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'door', name: 'Marco Puerta', canStackOnTop: true, canBeStackedUpon: true, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'wheel', name: 'Rueda Giratoria', canStackOnTop: false, canBeStackedUpon: false, snapsToGrid: true, requiredGroundSupport: false },
      { key: 'standard_stud_grid', name: 'Grilla de Conectores Estándar', canStackOnTop: true, canBeStackedUpon: true, snapsToGrid: true, requiredGroundSupport: false }
    ];
    profiles.forEach(p => this.register(p));
  }
}
export const PlacementProfileRegistry = new PlacementProfileRegistryClass();

// 3. Connection Profile Registry
export interface ConnectionProfile {
  key: string;
  name: string;
  topConnectorType: 'none' | 'orbi_top_connectors' | 'rotor_pin' | 'axle_hub';
  bottomConnectorType: 'none' | 'orbi_parametric_receivers' | 'rotor_socket' | 'axle_shaft';
  sideConnectorType: 'none' | 'orbi_female_clip' | 'orbi_male_peg';
}

export class ConnectionProfileRegistryClass {
  private registry = new Map<string, ConnectionProfile>();

  constructor() {
    this.prepopulate();
  }

  register(profile: ConnectionProfile): void {
    this.registry.set(profile.key, profile);
  }

  get(key: string): ConnectionProfile | undefined {
    return this.registry.get(key);
  }

  has(key: string): boolean {
    return this.registry.has(key);
  }

  getAll(): ConnectionProfile[] {
    return Array.from(this.registry.values());
  }

  private prepopulate() {
    const profiles: ConnectionProfile[] = [
      { key: 'orbi_standard_connection', name: 'Ladrillo Estándar ORBI', topConnectorType: 'orbi_top_connectors', bottomConnectorType: 'orbi_parametric_receivers', sideConnectorType: 'none' },
      { key: 'orbi_smooth_slope', name: 'Superficie Lisa Inclinada ORBI', topConnectorType: 'none', bottomConnectorType: 'orbi_parametric_receivers', sideConnectorType: 'none' },
      { key: 'orbi_axial_connection', name: 'Conexión Axial Rotativa ORBI', topConnectorType: 'axle_hub', bottomConnectorType: 'axle_shaft', sideConnectorType: 'none' },
      { key: 'orbi_rotor_center', name: 'Centro de Rotor ORBI', topConnectorType: 'rotor_pin', bottomConnectorType: 'rotor_socket', sideConnectorType: 'none' },
      { key: 'orbi_environment_base', name: 'Base Ambiental ORBI', topConnectorType: 'none', bottomConnectorType: 'orbi_parametric_receivers', sideConnectorType: 'none' },
      { key: 'orbi_frame_connection', name: 'Conexión de Estructura ORBI', topConnectorType: 'orbi_top_connectors', bottomConnectorType: 'orbi_parametric_receivers', sideConnectorType: 'none' },
      { key: 'orbi_no_stack', name: 'Sin Apilamiento Estándar ORBI', topConnectorType: 'none', bottomConnectorType: 'none', sideConnectorType: 'none' },
      { key: 'orbi_standard_maxi', name: 'Conexión Estándar Maxi ORBI', topConnectorType: 'orbi_top_connectors', bottomConnectorType: 'orbi_parametric_receivers', sideConnectorType: 'none' }
    ];
    profiles.forEach(p => this.register(p));
  }
}
export const ConnectionProfileRegistry = new ConnectionProfileRegistryClass();

// 4. Thumbnail Renderer Registry
export interface ThumbnailRenderer {
  key: string;
  name: string;
  renderType: 'svg' | 'canvas' | 'css';
}

export class ThumbnailRendererRegistryClass {
  private registry = new Map<string, ThumbnailRenderer>();

  constructor() {
    this.prepopulate();
  }

  register(renderer: ThumbnailRenderer): void {
    this.registry.set(renderer.key, renderer);
  }

  get(key: string): ThumbnailRenderer | undefined {
    return this.registry.get(key);
  }

  has(key: string): boolean {
    return this.registry.has(key);
  }

  getAll(): ThumbnailRenderer[] {
    return Array.from(this.registry.values());
  }

  private prepopulate() {
    const renderers: ThumbnailRenderer[] = [
      { key: 'isometric_block', name: 'Isometric Block SVG', renderType: 'svg' },
      { key: 'isometric_plate', name: 'Isometric Plate SVG', renderType: 'svg' },
      { key: 'isometric_slope', name: 'Isometric Slope SVG', renderType: 'svg' },
      { key: 'isometric_slope_corner', name: 'Isometric Slope Corner SVG', renderType: 'svg' },
      { key: 'isometric_arch', name: 'Isometric Arch SVG', renderType: 'svg' },
      { key: 'isometric_window', name: 'Isometric Window SVG', renderType: 'svg' },
      { key: 'isometric_door', name: 'Isometric Door SVG', renderType: 'svg' },
      { key: 'isometric_cab', name: 'Isometric Cab SVG', renderType: 'svg' },
      { key: 'isometric_hinge', name: 'Isometric Hinge SVG', renderType: 'svg' },
      { key: 'isometric_turntable', name: 'Isometric Turntable SVG', renderType: 'svg' },
      { key: 'isometric_tipper', name: 'Isometric Tipper SVG', renderType: 'svg' },
      { key: 'isometric_shovel', name: 'Isometric Shovel SVG', renderType: 'svg' },
      { key: 'isometric_propeller', name: 'Isometric Propeller SVG', renderType: 'svg' },
      { key: 'isometric_door_open', name: 'Isometric Door Open SVG', renderType: 'svg' },
      { key: 'isometric_window_glass', name: 'Isometric Window Glass SVG', renderType: 'svg' },
      { key: 'isometric_tree_trunk', name: 'Isometric Tree Trunk SVG', renderType: 'svg' },
      { key: 'isometric_foliage', name: 'Isometric Foliage SVG', renderType: 'svg' },
      { key: 'isometric_creature_eyes', name: 'Isometric Creature Eyes SVG', renderType: 'svg' },
      { key: 'isometric_wheel', name: 'Isometric Wheel SVG', renderType: 'svg' },
      { key: 'isometric_cockpit_small', name: 'Isometric Cockpit Small SVG', renderType: 'svg' },
      { key: 'isometric_fuselage_short', name: 'Isometric Fuselage Short SVG', renderType: 'svg' },
      { key: 'isometric_fuselage_long', name: 'Isometric Fuselage Long SVG', renderType: 'svg' },
      { key: 'isometric_wing_straight', name: 'Isometric Wing Straight SVG', renderType: 'svg' },
      { key: 'isometric_wing_curved', name: 'Isometric Wing Curved SVG', renderType: 'svg' },
      { key: 'isometric_tail_fin', name: 'Isometric Tail Fin SVG', renderType: 'svg' },
      { key: 'isometric_landing_gear', name: 'Isometric Landing Gear SVG', renderType: 'svg' },
      { key: 'isometric_heli_cockpit', name: 'Isometric Heli Cockpit SVG', renderType: 'svg' },
      { key: 'isometric_heli_rotor', name: 'Isometric Heli Rotor SVG', renderType: 'svg' }
    ];
    renderers.forEach(r => this.register(r));
  }
}
export const ThumbnailRendererRegistry = new ThumbnailRendererRegistryClass();

// 5. Block Registry (with validation)
export class BlockRegistryClass {
  private registry = new Map<string, BlockDefinition>();

  constructor() {
    // Auto-register default blocks from BLOCKS catalog
    BLOCKS.forEach(block => this.register(block));
  }

  register(def: BlockDefinition): void {
    if (!def.id) throw new Error("BlockDefinition must have a valid id");
    if (!def.geometryTemplate) throw new Error(`BlockDefinition ${def.id} must specify a geometryTemplate`);
    if (!def.placementProfileKey) throw new Error(`BlockDefinition ${def.id} must specify a placementProfileKey`);
    if (!def.connectionProfileKey) throw new Error(`BlockDefinition ${def.id} must specify a connectionProfileKey`);

    this.registry.set(def.id, def);
  }

  get(id: string): BlockDefinition | undefined {
    return this.registry.get(id);
  }

  getAll(): BlockDefinition[] {
    return Array.from(this.registry.values());
  }

  validate(id: string): boolean {
    const def = this.get(id);
    if (!def) return false;
    
    return (
      GeometryTemplateRegistry.has(def.geometryTemplate) &&
      PlacementProfileRegistry.has(def.placementProfileKey) &&
      ConnectionProfileRegistry.has(def.connectionProfileKey) &&
      ThumbnailRendererRegistry.has(def.thumbnailRendererKey)
    );
  }
}
export const BlockRegistry = new BlockRegistryClass();

// 6. Block Factory
export const BlockFactory = {
  createInstance(blockDefinitionId: string, options: Partial<BlockInstance> = {}): BlockInstance {
    const def = BlockRegistry.get(blockDefinitionId);
    if (!def) {
      throw new Error(`Cannot create instance for unregistered ORBI block ID: ${blockDefinitionId}`);
    }

    const now = Date.now();
    return {
      instanceId: options.instanceId || `inst_${Math.random().toString(36).substr(2, 9)}`,
      blockDefinitionId,
      x: options.x !== undefined ? options.x : 0,
      y: options.y !== undefined ? options.y : 0,
      z: options.z !== undefined ? options.z : 0,
      zIndex: options.zIndex !== undefined ? options.zIndex : 0,
      rotation: options.rotation !== undefined ? options.rotation : 0,
      rotationX: options.rotationX !== undefined ? options.rotationX : 0,
      rotationY: options.rotationY !== undefined ? options.rotationY : 0,
      colorId: options.colorId || def.defaultEnergyId || def.defaultColor,
      createdAt: options.createdAt || now,
      updatedAt: options.updatedAt || now,
    };
  }
};
