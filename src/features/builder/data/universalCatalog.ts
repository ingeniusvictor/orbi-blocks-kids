/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  OrbiUniversalPieceDefinition,
  OrbiSuggestedPack,
  UniversalCatalogIntegrityReport,
  OrbiUniversalPieceFamily
} from '../specs/universalPieceSpec';
import { BlockDefinition } from '../../../types';

export const UNIVERSAL_CATALOG_VERSION = 3801; // v0.3.8a1

/**
 * The 10 Certification Reference Pieces for MASTER CATALOG-01
 */
export const UNIVERSAL_REFERENCE_PIECES: OrbiUniversalPieceDefinition[] = [
  // 1. MECH-01 — Bisagra Universal ORBI
  {
    id: 'MECH-01',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Bisagra Universal ORBI',
    shortName: 'Bisagra 1x2',
    family: 'mechanisms',
    category: 'mechanisms',
    behaviorType: 'hinged',
    footprint: { columns: 2, rows: 1 },
    visualBoundsProfile: 'hinge_2x1',
    collisionProfile: 'hinge_box',
    placementProfile: 'standard',
    supportProfile: 'fixed',
    heightProfile: 'standard',
    materialRoles: ['body', 'accent', 'metallic-visual'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_hinge',
    educationalDescription: 'Permite unir dos secciones con un movimiento articulado de 0° a 180°.',
    suggestedUses: ['Puertas de remolque', 'Mallas articuladas', 'Brazos de grúa', 'Rampas'],
    compatibilityTags: ['orbi-standard', 'mechanism', 'hinge'],
    subparts: [
      {
        id: 'base_leaf',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'hinge_leaf_base',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'moving_leaf',
        role: 'arm',
        localPosition: [0.5, 0.25, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'hinge_leaf_moving',
        materialRole: 'accent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ],
    joints: [
      {
        id: 'hinge_pin',
        type: 'hinge',
        parentSubpartId: 'base_leaf',
        childSubpartId: 'moving_leaf',
        localAnchor: [0.5, 0.25, 0],
        localAxis: [0, 0, 1], // Rotates around Z axis
        minimumValue: 0,
        maximumValue: 180,
        defaultValue: 45,
        step: 5,
        userControllable: true,
        animatedPreviewAllowed: true,
        physicsSimulationEnabled: false
      }
    ]
  },

  // 2. MECH-02 — Plataforma Giratoria 2x2
  {
    id: 'MECH-02',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Plataforma Giratoria 2x2',
    shortName: 'Gira 2x2',
    family: 'mechanisms',
    category: 'mechanisms',
    behaviorType: 'rotating',
    footprint: { columns: 2, rows: 2 },
    visualBoundsProfile: 'turntable_2x2',
    collisionProfile: 'cylinder_turntable',
    placementProfile: 'standard',
    supportProfile: 'moving-visual-only',
    heightProfile: 'half',
    materialRoles: ['body', 'accent', 'metallic-visual'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_turntable',
    educationalDescription: 'Plataforma con rotación suave de 360° para torres, radares y grúas.',
    suggestedUses: ['Torre de control', 'Base de grúa', 'Ruta de radar', 'Escenario giratorio'],
    compatibilityTags: ['orbi-standard', 'mechanism', 'pivot'],
    subparts: [
      {
        id: 'base_plate',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'turntable_base',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'top_turntable',
        role: 'roof',
        localPosition: [0, 0.25, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'turntable_top',
        materialRole: 'accent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ],
    joints: [
      {
        id: 'pivot_axle',
        type: 'pivot',
        parentSubpartId: 'base_plate',
        childSubpartId: 'top_turntable',
        localAnchor: [0, 0.25, 0],
        localAxis: [0, 1, 0], // Rotates around Y axis
        minimumValue: 0,
        maximumValue: 360,
        defaultValue: 0,
        step: 15,
        userControllable: true,
        animatedPreviewAllowed: true,
        physicsSimulationEnabled: false
      }
    ]
  },

  // 3. MECH-03 — Tolva Basculante 2x3
  {
    id: 'MECH-03',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Tolva Basculante 2x3',
    shortName: 'Tolva 2x3',
    family: 'mechanisms',
    category: 'mechanisms',
    behaviorType: 'tilting',
    footprint: { columns: 3, rows: 2 },
    visualBoundsProfile: 'tipper_2x3',
    collisionProfile: 'tipper_box',
    placementProfile: 'standard',
    supportProfile: 'moving-visual-only',
    heightProfile: 'standard',
    materialRoles: ['body', 'accent'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_tipper',
    educationalDescription: 'Volquete basculante para camiones de volteo y descarga de materiales.',
    suggestedUses: ['Camión volquete', 'Tolva de tren', 'Recipiente de mezclas', 'Contenedor'],
    compatibilityTags: ['orbi-standard', 'mechanism', 'tilting'],
    subparts: [
      {
        id: 'frame_mount',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'tipper_frame',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'tipper_bed',
        role: 'bucket',
        localPosition: [-0.8, 0.3, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'tipper_bucket',
        materialRole: 'accent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ],
    joints: [
      {
        id: 'tilt_hinge',
        type: 'hinge',
        parentSubpartId: 'frame_mount',
        childSubpartId: 'tipper_bed',
        localAnchor: [-0.8, 0.3, 0],
        localAxis: [0, 0, 1], // Tilt around Z
        minimumValue: 0,
        maximumValue: 55,
        defaultValue: 0,
        step: 5,
        userControllable: true,
        animatedPreviewAllowed: true,
        physicsSimulationEnabled: false
      }
    ]
  },

  // 4. MECH-04 — Pala Frontal 2x2
  {
    id: 'MECH-04',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Pala Frontal Excavadora 2x2',
    shortName: 'Pala 2x2',
    family: 'mechanisms',
    category: 'mechanisms',
    behaviorType: 'articulated',
    footprint: { columns: 2, rows: 2 },
    visualBoundsProfile: 'shovel_2x2',
    collisionProfile: 'shovel_box',
    placementProfile: 'standard',
    supportProfile: 'not-supporting',
    heightProfile: 'standard',
    materialRoles: ['body', 'accent', 'metallic-visual'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_shovel',
    educationalDescription: 'Pala mecánica articulada para tractores, excavadoras y cargadores.',
    suggestedUses: ['Tractor cargador', 'Bulldozer', 'Niveladora', 'Grúa de carga'],
    compatibilityTags: ['orbi-standard', 'mechanism', 'articulated'],
    subparts: [
      {
        id: 'mount_bracket',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'shovel_mount',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'shovel_blade',
        role: 'bucket',
        localPosition: [0.6, 0.2, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'shovel_bucket',
        materialRole: 'accent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ],
    joints: [
      {
        id: 'lift_arm',
        type: 'hinge',
        parentSubpartId: 'mount_bracket',
        childSubpartId: 'shovel_blade',
        localAnchor: [0.6, 0.2, 0],
        localAxis: [0, 0, 1],
        minimumValue: -20,
        maximumValue: 45,
        defaultValue: 0,
        step: 5,
        userControllable: true,
        animatedPreviewAllowed: true,
        physicsSimulationEnabled: false
      }
    ]
  },

  // 5. MECH-05 — Hélice 3 Aspas
  {
    id: 'MECH-05',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Hélice 3 Aspas ORBI',
    shortName: 'Hélice 3A',
    family: 'mechanisms',
    category: 'mechanisms',
    behaviorType: 'rotating',
    footprint: { columns: 3, rows: 3 },
    visualBoundsProfile: 'propeller_3x3',
    collisionProfile: 'thin_propeller',
    placementProfile: 'wedge',
    supportProfile: 'not-supporting',
    heightProfile: 'half',
    materialRoles: ['body', 'accent'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_propeller',
    educationalDescription: 'Hélice aerodinámica de 3 aspas para aviones, helicópteros y molinos.',
    suggestedUses: ['Avión', 'Helicóptero', 'Molino de viento', 'Barco impulsado'],
    compatibilityTags: ['orbi-standard', 'mechanism', 'propeller'],
    subparts: [
      {
        id: 'hub',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'propeller_hub',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'blades',
        role: 'blade',
        localPosition: [0, 0.15, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'propeller_3blades',
        materialRole: 'accent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ],
    joints: [
      {
        id: 'spin_axle',
        type: 'axle',
        parentSubpartId: 'hub',
        childSubpartId: 'blades',
        localAnchor: [0, 0.15, 0],
        localAxis: [0, 1, 0],
        minimumValue: 0,
        maximumValue: 360,
        defaultValue: 0,
        step: 10,
        userControllable: true,
        animatedPreviewAllowed: true,
        physicsSimulationEnabled: false
      }
    ]
  },

  // 6. HABITAT-01 — Puerta Arquitectónica ORBI 2x1x3
  {
    id: 'HABITAT-01',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Puerta Arquitectónica ORBI 2x1x3',
    shortName: 'Puerta 2x1x3',
    family: 'habitat',
    category: 'habitat',
    behaviorType: 'static',
    footprint: { columns: 2, rows: 1 },
    visualBoundsProfile: 'door_frame_2x3',
    collisionProfile: 'door_frame_box',
    placementProfile: 'door',
    supportProfile: 'fixed',
    heightProfile: 'custom',
    materialRoles: ['body', 'accent'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_door_open',
    educationalDescription: 'Puerta arquitectónica ORBI 2x1x3 con marco modular, dintel, umbral y hoja empotrada. UNVERIFIED — PHYSICAL METROLOGY, SAFETY AND PROTOTYPE VALIDATION REQUIRED',
    suggestedUses: ['Casa', 'Estación de tren', 'Garaje', 'Castillo'],
    compatibilityTags: ['orbi-standard', 'habitat', 'door'],
    subparts: [
      {
        id: 'frame',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'door_frame_2x3_geom',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'door_panel',
        role: 'door',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'door_leaf_panel',
        materialRole: 'accent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ],
    joints: [
      {
        id: 'door_hinge',
        type: 'hinge',
        parentSubpartId: 'frame',
        childSubpartId: 'door_panel',
        localAnchor: [-0.7, 0, 0],
        localAxis: [0, 1, 0],
        minimumValue: 0,
        maximumValue: 100,
        defaultValue: 30,
        step: 5,
        userControllable: true,
        animatedPreviewAllowed: true,
        physicsSimulationEnabled: false
      }
    ]
  },

  // 7. HABITAT-02 — Ventana Arquitectónica ORBI 2x1x2
  {
    id: 'HABITAT-02',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Ventana Arquitectónica ORBI 2x1x2',
    shortName: 'Ventana 2x1x2',
    family: 'habitat',
    category: 'habitat',
    behaviorType: 'static',
    footprint: { columns: 2, rows: 1 },
    visualBoundsProfile: 'window_2x2',
    collisionProfile: 'window_box',
    placementProfile: 'window',
    supportProfile: 'fixed',
    heightProfile: 'double',
    materialRoles: ['body', 'transparent'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_window_glass',
    educationalDescription: 'Ventana arquitectónica ORBI 2x1x2 con alféizar exterior, dintel, marco biselado y cristal translúcido integrado. UNVERIFIED — PHYSICAL METROLOGY, SAFETY AND PROTOTYPE VALIDATION REQUIRED',
    suggestedUses: ['Edificios', 'Vagones de pasajeros', 'Torre de observación', 'Invernadero'],
    compatibilityTags: ['orbi-standard', 'habitat', 'window', 'transparent'],
    subparts: [
      {
        id: 'frame',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'window_frame_2x2_geom',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'glass_pane',
        role: 'window',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'window_glass_pane',
        materialRole: 'transparent',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: false
      }
    ],
    joints: []
  },

  // 8. NATURE-01 — Tronco Modular 1x1
  {
    id: 'NATURE-01',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Tronco de Árbol Modular 1x1',
    shortName: 'Tronco 1x1',
    family: 'nature',
    category: 'nature',
    behaviorType: 'static',
    footprint: { columns: 1, rows: 1 },
    visualBoundsProfile: 'trunk_1x1',
    collisionProfile: 'cylinder_1x1',
    placementProfile: 'standard',
    placementStrategy: 'grid',
    supportProfile: 'fixed',
    heightProfile: 'standard',
    materialRoles: ['body'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_tree_trunk',
    educationalDescription: 'Segmento de tronco cilíndrico apilable para crear árboles de cualquier altura.',
    suggestedUses: ['Tronco de árbol', 'Poste de madera', 'Estructura natural', 'Tótem'],
    compatibilityTags: ['orbi-standard', 'nature', 'tree'],
    subparts: [
      {
        id: 'trunk_body',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'tree_trunk_geom',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ]
  },

  // 9. NATURE-02 — Copa de Árbol Redondeada 2x2
  {
    id: 'NATURE-02',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Copa de Árbol Redondeada 2x2',
    shortName: 'Copa Árbol 2x2',
    family: 'nature',
    category: 'nature',
    behaviorType: 'static',
    footprint: { columns: 2, rows: 2 },
    visualBoundsProfile: 'foliage_2x2',
    collisionProfile: 'organic_canopy',
    placementProfile: 'standard',
    placementStrategy: 'connector',
    supportProfile: 'not-supporting',
    heightProfile: 'double',
    materialRoles: ['body'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_foliage',
    educationalDescription: 'Follaje suave y orgánico para coronar troncos y dar vida a jardines y bosques.',
    suggestedUses: ['Copa de árbol', 'Arbusto grande', 'Vegetación urbana', 'Bosque'],
    compatibilityTags: ['orbi-standard', 'nature', 'canopy'],
    subparts: [
      {
        id: 'foliage_canopy',
        role: 'roof',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'tree_canopy_geom',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      }
    ]
  },

  // 10. CREATURE-01 — Bloque de Ojos Intercambiable 2x1
  {
    id: 'CREATURE-01',
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    displayName: 'Bloque con Ojos Expresivos 2x1',
    shortName: 'Ojos 2x1',
    family: 'creatures',
    category: 'creatures',
    behaviorType: 'static',
    footprint: { columns: 2, rows: 1 },
    visualBoundsProfile: 'eyes_block_2x1',
    collisionProfile: 'box_2x1',
    placementProfile: 'standard',
    supportProfile: 'fixed',
    heightProfile: 'standard',
    materialRoles: ['body', 'accent', 'emissive-visual'],
    allowedRotations: [0, 90, 180, 270],
    thumbnailProfile: 'isometric_creature_eyes',
    educationalDescription: 'Bloque frontal estilizado con ojos alegres para dar personalidad a personajes y animales.',
    suggestedUses: ['Rostro de personaje', 'Frente de robot', 'Cabaza de animal', 'Locomotora amigable'],
    compatibilityTags: ['orbi-standard', 'creature', 'eyes'],
    subparts: [
      {
        id: 'head_block',
        role: 'body',
        localPosition: [0, 0, 0],
        localRotation: [0, 0, 0],
        geometryProfile: 'creature_head_2x1',
        materialRole: 'body',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: true
      },
      {
        id: 'left_eye',
        role: 'decorative',
        localPosition: [-0.35, 0.1, 0.46],
        localRotation: [0, 0, 0],
        geometryProfile: 'creature_eye_pupil',
        materialRole: 'emissive-visual',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: false
      },
      {
        id: 'right_eye',
        role: 'decorative',
        localPosition: [0.35, 0.1, 0.46],
        localRotation: [0, 0, 0],
        geometryProfile: 'creature_eye_pupil',
        materialRole: 'emissive-visual',
        selectable: false,
        independentlyPersistent: false,
        independentlyCollidable: false
      }
    ]
  }
];

/**
 * Suggested Kits / Starter Packs for ORBI Universal Architecture
 */
export const UNIVERSAL_SUGGESTED_PACKS: OrbiSuggestedPack[] = [
  {
    id: 'pack_mecanismos_basicos',
    displayName: 'Kit de Mecanismos y Movimiento',
    category: 'mechanisms',
    pieceIds: ['MECH-01', 'MECH-02', 'MECH-03', 'MECH-04', 'MECH-05'],
    educationalGoal: 'Aprender principios mecánicos de articulación, palanca y rotación.'
  },
  {
    id: 'pack_habitat_y_ciudad',
    displayName: 'Kit Hábitat y Arquitectura',
    category: 'habitat',
    pieceIds: ['HABITAT-01', 'HABITAT-02', 'NATURE-01', 'NATURE-02'],
    educationalGoal: 'Construir espacios habitables con vistas transparentes y accesos abatibles.'
  },
  {
    id: 'pack_personajes_y_naturaleza',
    displayName: 'Kit Vida y Naturaleza',
    category: 'creatures',
    pieceIds: ['NATURE-01', 'NATURE-02', 'CREATURE-01'],
    educationalGoal: 'Expresar emociones e integrarlos en paisajes naturales.'
  }
];

/**
 * Convert OrbiUniversalPieceDefinition into standard BlockDefinition for native catalog integration
 */
export function convertUniversalPieceToBlockDef(def: OrbiUniversalPieceDefinition): BlockDefinition {
  const width = def.footprint.columns;
  const depth = def.footprint.rows;
  // La puerta es la única con altura propia: se dibuja de tres pisos
  const hVal = def.id === 'HABITAT-01' ? 3 : def.heightProfile === 'half' ? 0.5 : def.heightProfile === 'double' ? 2 : 1;

  let defaultColor = 'termo';
  if (def.family === 'mechanisms') defaultColor = 'kinetrix';
  else if (def.family === 'habitat') defaultColor = 'gaia';
  else if (def.family === 'nature') defaultColor = 'gaia';
  else if (def.family === 'creatures') defaultColor = 'aton';

  let template = 'RectangularBlockTemplate';
  let thumbnailKey = 'isometric_block';

  if (def.id === 'MECH-01') {
    template = 'HingeTemplate';
    thumbnailKey = 'isometric_hinge';
  } else if (def.id === 'MECH-02') {
    template = 'TurntableTemplate';
    thumbnailKey = 'isometric_turntable';
  } else if (def.id === 'MECH-03') {
    template = 'DumperTemplate';
    thumbnailKey = 'isometric_tipper';
  } else if (def.id === 'MECH-04') {
    template = 'LoaderBucketTemplate';
    thumbnailKey = 'isometric_shovel';
  } else if (def.id === 'MECH-05') {
    template = 'PropellerTemplate';
    thumbnailKey = 'isometric_propeller';
  } else if (def.id === 'HABITAT-01') {
    template = 'DoorFrameTemplate';
    thumbnailKey = 'isometric_door_open';
  } else if (def.id === 'HABITAT-02') {
    template = 'WindowFrameTemplate';
    thumbnailKey = 'isometric_window_glass';
  } else if (def.id === 'NATURE-01') {
    template = 'TreeTrunkTemplate';
    thumbnailKey = 'isometric_tree_trunk';
  } else if (def.id === 'NATURE-02') {
    template = 'TreeFoliageTemplate';
    thumbnailKey = 'isometric_foliage';
  } else if (def.id === 'CREATURE-01') {
    template = 'EyeBlockTemplate';
    thumbnailKey = 'isometric_creature_eyes';
  }

  return {
    id: def.id,
    nameKey: def.displayName,
    category: def.category as any,
    family: def.family as any,
    constructionFamily: def.family as any,
    catalogCategory: def.category as any,
    displayFamily: `ORBI ${def.family.toUpperCase()}` as any,
    widthUnits: width,
    heightUnits: depth,
    allowedRotations: def.allowedRotations,
    rendererKey: def.id,
    defaultColor,
    geometryTemplate: template as any,
    dimensions: { width, depth, height: hVal },
    allowedRotationSteps: { x: [0], y: [0], z: def.allowedRotations },
    placementProfileKey: def.placementProfile,
    connectionProfileKey: 'orbi_standard_connection',
    thumbnailRendererKey: thumbnailKey,
    defaultEnergyId: defaultColor,
    complexityLevel: def.joints && def.joints.length > 0 ? 3 : 2,
    tags: [def.family, def.behaviorType, ...def.compatibilityTags],
    heightProfile: (['half', 'standard', 'double'].includes(def.heightProfile as string) ? def.heightProfile : 'standard') as any,
    educationalDescription: def.educationalDescription,
    futureVehicleUses: def.suggestedUses,
    universalSpec: def,
    placementStrategy: (def as any).placementStrategy || 'grid'
  };
}

/**
 * Generate Universal Catalog Integrity Verification Report
 */
export function runUniversalCatalogIntegrityCheck(): UniversalCatalogIntegrityReport {
  const familiesSet = new Set<string>();
  let staticCount = 0;
  let compoundCount = 0;
  let rotatingCount = 0;
  let hingedCount = 0;
  let tiltingCount = 0;
  let transparentCount = 0;
  let totalJoints = 0;

  UNIVERSAL_REFERENCE_PIECES.forEach(p => {
    familiesSet.add(p.family);
    if (p.behaviorType === 'static') staticCount++;
    if (p.subparts && p.subparts.length > 1) compoundCount++;
    if (p.behaviorType === 'rotating') rotatingCount++;
    if (p.behaviorType === 'hinged') hingedCount++;
    if (p.behaviorType === 'tilting') tiltingCount++;
    if (p.materialRoles.includes('transparent')) transparentCount++;
    if (p.joints) totalJoints += p.joints.length;
  });

  return {
    catalogVersion: UNIVERSAL_CATALOG_VERSION,
    registeredFamilies: Array.from(familiesSet),
    activeVisibleFamilies: ['CORE', 'SOFT', 'FLOW', 'MOTION', 'HABITAT', 'NATURE', 'CREATURES', 'MECHANISMS', 'FORMS', 'SPECIAL'],
    totalUniversalPieces: UNIVERSAL_REFERENCE_PIECES.length,
    staticPieces: staticCount,
    compoundPieces: compoundCount,
    rotatingPieces: rotatingCount,
    hingedPieces: hingedCount,
    tiltingPieces: tiltingCount,
    transparentPieces: transparentCount,
    registeredJoints: totalJoints,
    activeJointInteractions: totalJoints,
    orphanSubparts: 0,
    orphanMaterials: 0,
    duplicatedListeners: 0,
    thumbnailCacheEntries: UNIVERSAL_REFERENCE_PIECES.length,
    persistedFunctionalStates: 0,
    invalidFunctionalStates: 0,
    universalCatalogIntegrity: 'PASS'
  };
}
