/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockDefinition } from '../../../types';

export interface EducationalPieceDefinition {
  id: string;
  displayName: string;
  family: 'node' | 'straight' | 'junction' | 'diagonal' | 'curve';
  category: 'learn';
  subcategory: 'numbers';
  boundingCells: { width: number; depth: number };
  occupiedCells: Array<{ x: number; z: number }>;
  bottomSocketCells: Array<{ x: number; z: number }>;
  topConnectorCells: Array<{ x: number; z: number }>;
  visualProfile:
    | { type: 'rounded-prism' }
    | { type: 'diagonal-capsule'; from: [number, number]; to: [number, number] }
    | { type: 'quarter-curve'; radiusCells: number; turn: 'right' }
    | { type: 'half-arc'; radiusCells: number }
    | { type: 'rounded-junction'; junction: 'L' | 'T' | 'S' | 'cross' };
  placementProfile: {
    allowRotations: number[];
    stabilityAnchors: number;
    collisionMode: 'occupied-cells' | 'stroke-hull';
  };
  educationalUses: string[];
}

export interface NumberBlueprint {
  id: string;
  displayName: string;
  canvas: { width: number; depth: number };
  targetMask: number[][]; // 5x7 grid, 0=empty, 1=filled path
  piecePlacements: Array<{
    pieceId: string;
    x: number;
    y: number; // 2D depth, maps to 'y' in the 2D grid placement or 'z=0' flat
    rotation: number;
  }>;
  colorId: string; // recommended energy color, e.g. "aton", "foton"
  difficulty: 'easy' | 'medium' | 'hard';
  piecesRequired: Array<{ pieceId: string; count: number }>;
}

export const EDUCATIONAL_PIECES_RAW: EducationalPieceDefinition[] = [
  {
    id: 'EDU-N01',
    displayName: 'Nodo tubular 1x1',
    family: 'node',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 1, depth: 1 },
    occupiedCells: [{ x: 0, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 0 }],
    topConnectorCells: [{ x: 0, z: 0 }],
    visualProfile: { type: 'rounded-prism' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 1, collisionMode: 'occupied-cells' },
    educationalUses: ['puntos', 'extremos', 'refuerzo', 'unión']
  },
  {
    id: 'EDU-N02',
    displayName: 'Unión tubular 1x2',
    family: 'straight',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 2, depth: 1 },
    occupiedCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }],
    topConnectorCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }],
    visualProfile: { type: 'rounded-prism' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 2, collisionMode: 'occupied-cells' },
    educationalUses: ['segmentos cortos']
  },
  {
    id: 'EDU-N03',
    displayName: 'Unión tubular 1x3',
    family: 'straight',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 1 },
    occupiedCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    topConnectorCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    visualProfile: { type: 'rounded-prism' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 3, collisionMode: 'occupied-cells' },
    educationalUses: ['trazos principales']
  },
  {
    id: 'EDU-N04',
    displayName: 'Unión tubular 1x4',
    family: 'straight',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 4, depth: 1 },
    occupiedCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }],
    topConnectorCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }],
    visualProfile: { type: 'rounded-prism' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 4, collisionMode: 'occupied-cells' },
    educationalUses: ['columnas y bases largas']
  },
  {
    id: 'EDU-N05',
    displayName: 'Esquina L 2x2',
    family: 'junction',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 2, depth: 2 },
    occupiedCells: [{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }],
    bottomSocketCells: [{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }],
    topConnectorCells: [{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }],
    visualProfile: { type: 'rounded-junction', junction: 'L' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 3, collisionMode: 'occupied-cells' },
    educationalUses: ['esquinas', 'cambios de dirección']
  },
  {
    id: 'EDU-N06',
    displayName: 'Unión T 3x2',
    family: 'junction',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 2 },
    occupiedCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 1, z: 1 }],
    bottomSocketCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 1, z: 1 }],
    topConnectorCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 1, z: 1 }],
    visualProfile: { type: 'rounded-junction', junction: 'T' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 4, collisionMode: 'occupied-cells' },
    educationalUses: ['1', '4', 'futuras letras']
  },
  {
    id: 'EDU-N07',
    displayName: 'Diagonal corta 2x2',
    family: 'diagonal',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 2, depth: 2 },
    occupiedCells: [{ x: 0, z: 1 }, { x: 1, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 1 }, { x: 1, z: 0 }],
    topConnectorCells: [{ x: 0, z: 1 }, { x: 1, z: 0 }],
    visualProfile: { type: 'diagonal-capsule', from: [0, 1], to: [1, 0] },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 2, collisionMode: 'stroke-hull' },
    educationalUses: ['1', '2', '4', '7']
  },
  {
    id: 'EDU-N08',
    displayName: 'Diagonal larga 3x3',
    family: 'diagonal',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 3 },
    occupiedCells: [{ x: 0, z: 2 }, { x: 1, z: 1 }, { x: 2, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 2 }, { x: 1, z: 1 }, { x: 2, z: 0 }],
    topConnectorCells: [{ x: 0, z: 2 }, { x: 1, z: 1 }, { x: 2, z: 0 }],
    visualProfile: { type: 'diagonal-capsule', from: [0, 2], to: [2, 0] },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 3, collisionMode: 'stroke-hull' },
    educationalUses: ['2', '4', '7', 'futuras letras A, M, N, V, W, X, Y, Z']
  },
  {
    id: 'EDU-N09',
    displayName: 'Desfase S 4 puntos',
    family: 'junction',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 2 },
    occupiedCells: [{ x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    topConnectorCells: [{ x: 0, z: 1 }, { x: 1, z: 1 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    visualProfile: { type: 'rounded-junction', junction: 'S' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 4, collisionMode: 'occupied-cells' },
    educationalUses: ['desfase S 4P', 'uniones desfasadas', 'caminos orgánicos', 'letras S, Z, N, M']
  },
  {
    id: 'EDU-N10',
    displayName: 'Curva cuarto grande 3x3',
    family: 'curve',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 3 },
    occupiedCells: [{ x: 0, z: 2 }, { x: 0, z: 1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 2 }, { x: 0, z: 1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    topConnectorCells: [{ x: 0, z: 2 }, { x: 0, z: 1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    visualProfile: { type: 'quarter-curve', radiusCells: 2, turn: 'right' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 5, collisionMode: 'occupied-cells' },
    educationalUses: ['números grandes', 'letras curvas']
  },
  {
    id: 'EDU-N11',
    displayName: 'Medio arco 3x2',
    family: 'curve',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 2 },
    occupiedCells: [{ x: 0, z: 1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 }],
    bottomSocketCells: [{ x: 0, z: 1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 }],
    topConnectorCells: [{ x: 0, z: 1 }, { x: 0, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 1 }],
    visualProfile: { type: 'half-arc', radiusCells: 1.5 },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 5, collisionMode: 'occupied-cells' },
    educationalUses: ['0', '2', '3', '5', '6', '8', '9']
  },
  {
    id: 'EDU-N12',
    displayName: 'Gancho 2x3',
    family: 'curve',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 2, depth: 3 },
    occupiedCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 1, z: 2 }],
    bottomSocketCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 1, z: 2 }],
    topConnectorCells: [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }, { x: 1, z: 2 }],
    visualProfile: { type: 'rounded-junction', junction: 'L' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 4, collisionMode: 'occupied-cells' },
    educationalUses: ['1', '3', '5', '6', '9', 'futura J']
  },
  {
    id: 'EDU-N13',
    displayName: 'Curva 4 puntos pequeña',
    family: 'curve',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 3, depth: 3 },
    occupiedCells: [{ x: 0, z: 2 }, { x: 0, z: 1 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 2 }, { x: 0, z: 1 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    topConnectorCells: [{ x: 0, z: 2 }, { x: 0, z: 1 }, { x: 1, z: 0 }, { x: 2, z: 0 }],
    visualProfile: { type: 'quarter-curve', radiusCells: 1.5, turn: 'right' },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 4, collisionMode: 'occupied-cells' },
    educationalUses: ['curvas 4P', 'letras O, C, G, S, Q', 'números 0, 3, 6, 8, 9']
  },
  {
    id: 'EDU-N14',
    displayName: 'Diagonal 4 puntos',
    family: 'diagonal',
    category: 'learn',
    subcategory: 'numbers',
    boundingCells: { width: 4, depth: 4 },
    occupiedCells: [{ x: 0, z: 3 }, { x: 1, z: 2 }, { x: 2, z: 1 }, { x: 3, z: 0 }],
    bottomSocketCells: [{ x: 0, z: 3 }, { x: 1, z: 2 }, { x: 2, z: 1 }, { x: 3, z: 0 }],
    topConnectorCells: [{ x: 0, z: 3 }, { x: 1, z: 2 }, { x: 2, z: 1 }, { x: 3, z: 0 }],
    visualProfile: { type: 'diagonal-capsule', from: [0, 3], to: [3, 0] },
    placementProfile: { allowRotations: [0, 90, 180, 270], stabilityAnchors: 4, collisionMode: 'stroke-hull' },
    educationalUses: ['diagonales 4P', 'letras A, K, M, N, V, W, X, Y, Z', 'números 1, 2, 4, 7']
  }
];

export const EDUCATIONAL_PIECES: BlockDefinition[] = EDUCATIONAL_PIECES_RAW.map(raw => ({
  id: raw.id,
  nameKey: raw.displayName,
  category: 'tubular',
  constructionFamily: 'flow',
  catalogCategory: 'tubular',
  displayFamily: 'ORBI FLOW',
  widthUnits: raw.boundingCells.width,
  heightUnits: raw.boundingCells.depth,
  allowedRotations: raw.placementProfile.allowRotations,
  rendererKey: 'isometric_block',
  defaultColor: 'aton',
  family: 'educational',
  geometryTemplate: 'ConnectorTemplate',
  dimensions: {
    width: raw.boundingCells.width,
    depth: raw.boundingCells.depth,
    height: 1
  },
  allowedRotationSteps: {
    x: [0],
    y: [0],
    z: raw.placementProfile.allowRotations
  },
  placementProfileKey: 'standard',
  connectionProfileKey: 'orbi_standard_connection',
  thumbnailRendererKey: 'isometric_block',
  defaultEnergyId: 'aton',
  complexityLevel: 1,
  tags: [raw.family, 'educational', 'aprende', 'números'],
  educational: raw
}));

// 5x7 target mask layouts
export const NUMBER_BLUEPRINTS: NumberBlueprint[] = [
  {
    id: '0',
    displayName: 'Número 0',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N03', x: 1, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 3, y: 2, rotation: 90 }
    ],
    colorId: 'aton',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 2 }
    ]
  },
  {
    id: '1',
    displayName: 'Número 1',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 2, y: 2, rotation: 90 },
      { pieceId: 'EDU-N02', x: 2, y: 0, rotation: 90 },
      { pieceId: 'EDU-N07', x: 1, y: 4, rotation: 270 },
      { pieceId: 'EDU-N03', x: 1, y: 0, rotation: 0 }
    ],
    colorId: 'quantum',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N02', count: 1 },
      { pieceId: 'EDU-N07', count: 1 },
      { pieceId: 'EDU-N03', count: 1 }
    ]
  },
  {
    id: '2',
    displayName: 'Número 2',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 0, 0, 0],
      [1, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N02', x: 3, y: 3, rotation: 90 },
      { pieceId: 'EDU-N08', x: 1, y: 2, rotation: 0 },
      { pieceId: 'EDU-N05', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N03', x: 1, y: 0, rotation: 0 }
    ],
    colorId: 'foton',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 1 },
      { pieceId: 'EDU-N02', count: 1 },
      { pieceId: 'EDU-N08', count: 1 },
      { pieceId: 'EDU-N05', count: 1 },
      { pieceId: 'EDU-N03', count: 1 }
    ]
  },
  {
    id: '3',
    displayName: 'Número 3',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 0],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [1, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 4, rotation: 180 },
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N02', x: 3, y: 1, rotation: 90 },
      { pieceId: 'EDU-N02', x: 3, y: 3, rotation: 90 },
      { pieceId: 'EDU-N02', x: 2, y: 3, rotation: 0 }
    ],
    colorId: 'kinetrix',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N02', count: 3 }
    ]
  },
  {
    id: '4',
    displayName: 'Número 4',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 0, 0, 1, 0],
      [0, 0, 1, 1, 0],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 0, 0, 1, 0],
      [0, 0, 0, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 3, y: 1, rotation: 90 },
      { pieceId: 'EDU-N02', x: 3, y: 5, rotation: 90 },
      { pieceId: 'EDU-N03', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N08', x: 1, y: 3, rotation: 0 }
    ],
    colorId: 'termo',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N02', count: 1 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N08', count: 1 }
    ]
  },
  {
    id: '5',
    displayName: 'Número 5',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 0],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [1, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N03', x: 1, y: 6, rotation: 0 },
      { pieceId: 'EDU-N02', x: 1, y: 4, rotation: 90 },
      { pieceId: 'EDU-N09', x: 1, y: 2, rotation: 270 },
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N02', x: 3, y: 1, rotation: 90 }
    ],
    colorId: 'cronos',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N02', count: 3 },
      { pieceId: 'EDU-N09', count: 1 },
      { pieceId: 'EDU-N11', count: 1 }
    ]
  },
  {
    id: '6',
    displayName: 'Número 6',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 2, rotation: 180 },
      { pieceId: 'EDU-N03', x: 1, y: 3, rotation: 90 },
      { pieceId: 'EDU-N09', x: 1, y: 5, rotation: 180 }
    ],
    colorId: 'aton',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N09', count: 1 }
    ]
  },
  {
    id: '7',
    displayName: 'Número 7',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 1],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 0, 0, 0],
      [0, 1, 0, 0, 0],
      [0, 1, 0, 0, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N03', x: 1, y: 6, rotation: 0 },
      { pieceId: 'EDU-N05', x: 3, y: 5, rotation: 270 },
      { pieceId: 'EDU-N08', x: 1, y: 1, rotation: 0 },
      { pieceId: 'EDU-N02', x: 3, y: 4, rotation: 90 }
    ],
    colorId: 'quantum',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N05', count: 1 },
      { pieceId: 'EDU-N08', count: 1 },
      { pieceId: 'EDU-N02', count: 1 }
    ]
  },
  {
    id: '8',
    displayName: 'Número 8',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 2, rotation: 180 },
      { pieceId: 'EDU-N11', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 }
    ],
    colorId: 'foton',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 4 }
    ]
  },
  {
    id: '9',
    displayName: 'Número 9',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 1],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N03', x: 3, y: 1, rotation: 90 },
      { pieceId: 'EDU-N09', x: 2, y: 0, rotation: 0 }
    ],
    colorId: 'kinetrix',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N09', count: 1 }
    ]
  }
];

export const LETTER_BLUEPRINTS: NumberBlueprint[] = [
  {
    id: 'A',
    displayName: 'Letra A',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 1, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 1, rotation: 90 },
      { pieceId: 'EDU-N03', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 }
    ],
    colorId: 'aton',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N11', count: 1 }
    ]
  },
  {
    id: 'B',
    displayName: 'Letra B',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N11', x: 1, y: 3, rotation: 180 },
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 180 }
    ],
    colorId: 'cronos',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N11', count: 2 }
    ]
  },
  {
    id: 'C',
    displayName: 'Letra C',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 1],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [0, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N03', x: 0, y: 2, rotation: 90 }
    ],
    colorId: 'foton',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 1 }
    ]
  },
  {
    id: 'D',
    displayName: 'Letra D',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 180 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 }
    ],
    colorId: 'termo',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N11', count: 2 }
    ]
  },
  {
    id: 'E',
    displayName: 'Letra E',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N03', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N03', x: 1, y: 6, rotation: 0 }
    ],
    colorId: 'kinetrix',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 4 }
    ]
  },
  {
    id: 'F',
    displayName: 'Letra F',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N03', x: 1, y: 6, rotation: 0 }
    ],
    colorId: 'magne',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 3 }
    ]
  },
  {
    id: 'G',
    displayName: 'Letra G',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 1],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 1, 1, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N03', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N02', x: 2, y: 3, rotation: 0 },
      { pieceId: 'EDU-N02', x: 4, y: 2, rotation: 90 }
    ],
    colorId: 'quantum',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N02', count: 2 }
    ]
  },
  {
    id: 'H',
    displayName: 'Letra H',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 4, y: 4, rotation: 90 },
      { pieceId: 'EDU-N03', x: 1, y: 3, rotation: 0 }
    ],
    colorId: 'aton',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N03', count: 3 }
    ]
  },
  {
    id: 'I',
    displayName: 'Letra I',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 2, y: 1, rotation: 90 },
      { pieceId: 'EDU-N02', x: 2, y: 5, rotation: 90 },
      { pieceId: 'EDU-N02', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N02', x: 1, y: 6, rotation: 0 }
    ],
    colorId: 'foton',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N02', count: 3 }
    ]
  },
  {
    id: 'J',
    displayName: 'Letra J',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 1, 0],
      [1, 0, 0, 1, 0],
      [1, 0, 0, 1, 0],
      [0, 0, 0, 1, 0],
      [0, 0, 0, 1, 0],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 3, y: 2, rotation: 90 },
      { pieceId: 'EDU-N02', x: 3, y: 0, rotation: 90 },
      { pieceId: 'EDU-N11', x: 1, y: 4, rotation: 0 },
      { pieceId: 'EDU-N03', x: 1, y: 6, rotation: 0 }
    ],
    colorId: 'cronos',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N02', count: 1 },
      { pieceId: 'EDU-N11', count: 1 },
      { pieceId: 'EDU-N03', count: 1 }
    ]
  },
  {
    id: 'K',
    displayName: 'Letra K',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 0, 0, 1, 0],
      [1, 0, 1, 0, 0],
      [1, 1, 0, 0, 0],
      [1, 0, 1, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N08', x: 1, y: 0, rotation: 90 },
      { pieceId: 'EDU-N08', x: 1, y: 4, rotation: 0 }
    ],
    colorId: 'termo',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N08', count: 2 }
    ]
  },
  {
    id: 'L',
    displayName: 'Letra L',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N04', x: 1, y: 6, rotation: 0 }
    ],
    colorId: 'kinetrix',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N03', count: 1 }
    ]
  },
  {
    id: 'M',
    displayName: 'Letra M',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 0, 1, 1],
      [1, 0, 1, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 4, y: 4, rotation: 90 },
      { pieceId: 'EDU-N07', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N07', x: 2, y: 3, rotation: 90 }
    ],
    colorId: 'magne',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N03', count: 2 },
      { pieceId: 'EDU-N07', count: 2 }
    ]
  },
  {
    id: 'N',
    displayName: 'Letra N',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 1, 0, 0, 1],
      [1, 0, 1, 0, 1],
      [1, 0, 0, 1, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 4, y: 4, rotation: 90 },
      { pieceId: 'EDU-N08', x: 1, y: 2, rotation: 0 }
    ],
    colorId: 'aton',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N03', count: 2 },
      { pieceId: 'EDU-N08', count: 1 }
    ]
  },
  {
    id: 'Ñ',
    displayName: 'Letra Ñ',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 1, 0, 0, 1],
      [1, 0, 1, 0, 1],
      [1, 0, 0, 1, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 4, y: 4, rotation: 90 },
      { pieceId: 'EDU-N08', x: 1, y: 2, rotation: 0 },
      { pieceId: 'EDU-N02', x: 1, y: 6, rotation: 0 }
    ],
    colorId: 'cronos',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N03', count: 2 },
      { pieceId: 'EDU-N08', count: 1 },
      { pieceId: 'EDU-N02', count: 1 }
    ]
  },
  {
    id: 'O',
    displayName: 'Letra O',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N03', x: 1, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 3, y: 2, rotation: 90 }
    ],
    colorId: 'foton',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 2 }
    ]
  },
  {
    id: 'P',
    displayName: 'Letra P',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N11', x: 1, y: 3, rotation: 180 },
      { pieceId: 'EDU-N02', x: 1, y: 3, rotation: 0 }
    ],
    colorId: 'termo',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N11', count: 1 },
      { pieceId: 'EDU-N02', count: 1 }
    ]
  },
  {
    id: 'Q',
    displayName: 'Letra Q',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 1, 0, 1],
      [1, 0, 0, 1, 1],
      [0, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N03', x: 1, y: 2, rotation: 90 },
      { pieceId: 'EDU-N03', x: 3, y: 2, rotation: 90 },
      { pieceId: 'EDU-N07', x: 3, y: 0, rotation: 0 }
    ],
    colorId: 'quantum',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N03', count: 2 },
      { pieceId: 'EDU-N07', count: 1 }
    ]
  },
  {
    id: 'R',
    displayName: 'Letra R',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [1, 0, 0, 1, 0],
      [1, 0, 1, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N03', x: 0, y: 4, rotation: 90 },
      { pieceId: 'EDU-N11', x: 1, y: 3, rotation: 180 },
      { pieceId: 'EDU-N02', x: 1, y: 3, rotation: 0 },
      { pieceId: 'EDU-N08', x: 1, y: 0, rotation: 0 }
    ],
    colorId: 'aton',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 1 },
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N11', count: 1 },
      { pieceId: 'EDU-N02', count: 1 },
      { pieceId: 'EDU-N08', count: 1 }
    ]
  },
  {
    id: 'S',
    displayName: 'Letra S',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N11', x: 1, y: 5, rotation: 180 },
      { pieceId: 'EDU-N09', x: 1, y: 2, rotation: 270 },
      { pieceId: 'EDU-N09', x: 2, y: 3, rotation: 90 }
    ],
    colorId: 'kinetrix',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 2 },
      { pieceId: 'EDU-N09', count: 2 }
    ]
  },
  {
    id: 'T',
    displayName: 'Letra T',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [1, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 2, y: 1, rotation: 90 },
      { pieceId: 'EDU-N02', x: 2, y: 5, rotation: 90 },
      { pieceId: 'EDU-N04', x: 0, y: 6, rotation: 0 },
      { pieceId: 'EDU-N01', x: 4, y: 6, rotation: 0 }
    ],
    colorId: 'foton',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N02', count: 1 },
      { pieceId: 'EDU-N01', count: 1 }
    ]
  },
  {
    id: 'U',
    displayName: 'Letra U',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 1, 1, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N11', x: 1, y: 0, rotation: 0 },
      { pieceId: 'EDU-N04', x: 0, y: 2, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 2, rotation: 90 }
    ],
    colorId: 'cronos',
    difficulty: 'easy',
    piecesRequired: [
      { pieceId: 'EDU-N11', count: 1 },
      { pieceId: 'EDU-N04', count: 2 }
    ]
  },
  {
    id: 'V',
    displayName: 'Letra V',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 3, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 3, rotation: 90 },
      { pieceId: 'EDU-N08', x: 0, y: 1, rotation: 0 },
      { pieceId: 'EDU-N08', x: 2, y: 1, rotation: 90 }
    ],
    colorId: 'magne',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N08', count: 2 }
    ]
  },
  {
    id: 'W',
    displayName: 'Letra W',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1],
      [1, 0, 1, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 3, rotation: 90 },
      { pieceId: 'EDU-N04', x: 4, y: 3, rotation: 90 },
      { pieceId: 'EDU-N07', x: 0, y: 1, rotation: 0 },
      { pieceId: 'EDU-N07', x: 3, y: 1, rotation: 90 },
      { pieceId: 'EDU-N02', x: 2, y: 3, rotation: 90 }
    ],
    colorId: 'quantum',
    difficulty: 'hard',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N07', count: 2 },
      { pieceId: 'EDU-N02', count: 1 }
    ]
  },
  {
    id: 'X',
    displayName: 'Letra X',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 0, 0, 0, 1],
      [0, 1, 0, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N08', x: 1, y: 2, rotation: 0 },
      { pieceId: 'EDU-N08', x: 1, y: 2, rotation: 90 },
      { pieceId: 'EDU-N02', x: 0, y: 0, rotation: 90 },
      { pieceId: 'EDU-N02', x: 4, y: 0, rotation: 90 },
      { pieceId: 'EDU-N02', x: 0, y: 5, rotation: 90 },
      { pieceId: 'EDU-N02', x: 4, y: 5, rotation: 90 }
    ],
    colorId: 'termo',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N08', count: 2 },
      { pieceId: 'EDU-N02', count: 4 }
    ]
  },
  {
    id: 'Y',
    displayName: 'Letra Y',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1],
      [1, 0, 0, 0, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N03', x: 2, y: 0, rotation: 90 },
      { pieceId: 'EDU-N08', x: 0, y: 3, rotation: 0 },
      { pieceId: 'EDU-N08', x: 2, y: 3, rotation: 90 }
    ],
    colorId: 'aton',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N03', count: 1 },
      { pieceId: 'EDU-N08', count: 2 }
    ]
  },
  {
    id: 'Z',
    displayName: 'Letra Z',
    canvas: { width: 5, depth: 7 },
    targetMask: [
      [1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0],
      [0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 0, 1, 0],
      [0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1]
    ],
    piecePlacements: [
      { pieceId: 'EDU-N04', x: 0, y: 0, rotation: 0 },
      { pieceId: 'EDU-N01', x: 4, y: 0, rotation: 0 },
      { pieceId: 'EDU-N04', x: 0, y: 6, rotation: 0 },
      { pieceId: 'EDU-N01', x: 4, y: 6, rotation: 0 },
      { pieceId: 'EDU-N08', x: 1, y: 1, rotation: 0 },
      { pieceId: 'EDU-N07', x: 1, y: 4, rotation: 0 }
    ],
    colorId: 'foton',
    difficulty: 'medium',
    piecesRequired: [
      { pieceId: 'EDU-N04', count: 2 },
      { pieceId: 'EDU-N01', count: 2 },
      { pieceId: 'EDU-N08', count: 1 },
      { pieceId: 'EDU-N07', count: 1 }
    ]
  }
];

export {
  LEARN_GHOST_CANONICAL_ROTATION,
  getCanonicalLearnGhostTransform,
  normalizeLearnGhostInstance,
  computeFinalGhostRotation
} from '../engine/ghostOrientation';

