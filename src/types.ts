/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BlockFamily =
  | 'basic_blocks'
  | 'plates'
  | 'slopes'
  | 'curves'
  | 'architecture'
  | 'vehicles'
  | 'motion'
  | 'aviation'
  | 'environment'
  | 'connectors'
  | 'educational'
  | 'mechanisms'
  | 'habitat'
  | 'nature'
  | 'creatures'
  | 'forms'
  | 'special';

export type GeometryTemplateKey =
  | 'RectangularBlockTemplate'
  | 'ThinPlateTemplate'
  | 'TallColumnTemplate'
  | 'StraightSlopeTemplate'
  | 'CornerSlopeTemplate'
  | 'ArchTemplate'
  | 'WindowFrameTemplate'
  | 'DoorFrameTemplate'
  | 'CabTemplate'
  | 'FenceTemplate'
  | 'WheelTemplate'
  | 'AxleTemplate'
  | 'RotorTemplate'
  | 'ChannelTemplate'
  | 'OrganicCloudTemplate'
  | 'ConnectorTemplate'
  | 'HingeTemplate'
  | 'TurntableTemplate'
  | 'DumperTemplate'
  | 'LoaderBucketTemplate'
  | 'PropellerTemplate'
  | 'TreeTrunkTemplate'
  | 'TreeFoliageTemplate'
  | 'EyeBlockTemplate'
  | 'CockpitTemplate'
  | 'FuselageTemplate'
  | 'WingTemplate'
  | 'TailFinTemplate'
  | 'LandingGearTemplate'
  | 'HelicopterRotorTemplate'
  | 'HabitatAdapterTemplate';

export type ConstructionFamily =
  | 'core'
  | 'flow'
  | 'soft'
  | 'motion'
  | 'aviation'
  | 'habitat'
  | 'nature'
  | 'creatures'
  | 'mechanisms'
  | 'forms'
  | 'special'
  | 'legacy-shape'
  | 'legacy-special';

export type MotionPieceCategory =
  | 'chassis'
  | 'wheel-system'
  | 'train-body'
  | 'cab'
  | 'roof'
  | 'vehicle-detail'
  | 'coupling-preview'
  | 'accessory'
  | 'fender';

export interface MotionWheelSystemDefinition {
  axleCount: 1 | 2 | 3;
  wheelCount: number;
  wheelRadius: number;
  wheelWidth: number;
  axleOffsetZ: number[];
  wheelRotationAxis: 'x' | 'z';
  visualRotationEnabled: boolean;
  physicalSimulationEnabled: false;
}

export interface MotionCouplingPoint {
  id: string;
  side: 'front' | 'rear';
  localPosition: [number, number, number];
  forwardVector: [number, number, number];
  couplingType: 'orbi-universal-train';
}

export interface MotionPieceDefinition {
  pieceId: string;
  motionCategory: MotionPieceCategory;
  wheelSystem?: MotionWheelSystemDefinition;
  couplingPoints?: MotionCouplingPoint[];
  educationalDescription: string;
  futureVehicleUses: string[];
}

export interface BlockDefinition {
  id: string;
  nameKey: string;
  category: 'basics' | 'tubular' | 'soft' | 'shapes' | 'special' | 'learn' | 'vehicles' | 'mechanisms' | 'habitat' | 'nature' | 'creatures' | 'aviation';
  constructionFamily?: ConstructionFamily;
  catalogCategory?: 'basics' | 'tubular' | 'soft' | 'shapes' | 'special' | 'vehicles' | 'mechanisms' | 'habitat' | 'nature' | 'creatures' | 'aviation';
  displayFamily?: 'ORBI CORE' | 'ORBI FLOW' | 'ORBI SOFT' | 'ORBI MOTION' | 'ORBI AVIATION' | 'ORBI HABITAT' | 'ORBI NATURE' | 'ORBI CREATURES' | 'ORBI LEGACY';
  catalogStatus?: 'legacy-pending-physical-audit';
  widthUnits: number; // width in grid units
  heightUnits: number; // height in grid units
  allowedRotations: number[]; // e.g. [0, 90, 180, 270]
  rendererKey: string; // which SVG shape to render
  defaultColor: string;
  educational?: any;
  heightProfile?: 'half' | 'standard' | 'double';
  
  // Motion Family Attributes
  motionCategory?: MotionPieceCategory;
  wheelSystem?: MotionWheelSystemDefinition;
  couplingPoints?: MotionCouplingPoint[];
  futureVehicleUses?: string[];
  educationalDescription?: string;
  wheelCount?: number;

  // Parametric Piece Catalog Foundation
  family: BlockFamily;
  geometryTemplate: GeometryTemplateKey;
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  allowedRotationSteps: {
    x: number[];
    y: number[];
    z: number[];
  };
  placementProfileKey: string;
  connectionProfileKey: string;
  thumbnailRendererKey: string;
  defaultEnergyId: string;
  complexityLevel: 1 | 2 | 3;
  tags: string[];
  universalSpec?: any;
  connectorMap?: OrbiConnectorMap;
  placementStrategy?: 'grid' | 'connector' | 'hybrid';
}

export interface BlockInstance {
  instanceId: string;
  blockDefinitionId: string;
  x: number; // grid X coordinate
  y: number; // grid Y coordinate
  rotation: number; // 0, 90, 180, 270
  rotationX?: number; // 0, 90, 180, 270
  rotationY?: number; // 0, 90, 180, 270
  colorId: string; // references ColorDefinition.id
  zIndex?: number;
  createdAt?: number;
  updatedAt?: number;
  z?: number; // grid Z coordinate (height level)
  timestamp?: number; // legacy property used in test suite
  assemblyId?: string;
  starterBuildType?: string;
  functionalState?: {
    pieceInstanceId: string;
    jointValues: Record<string, number>;
    activeAnimation?: string | null;
    interactionVersion: number;
  };
  jointValues?: Record<string, number>;
  mirrored?: boolean;
  parentPieceInstanceId?: string;
  parentConnectorId?: string;
  childConnectorId?: string;
  connectionType?: string;
  legacyUnverified?: boolean;
}

export interface ColorDefinition {
  id: string;
  nameKey: string;
  hex: string;
  pattern?: 'dots' | 'stripes' | 'waves' | 'none'; // accessibility pattern
  patternColor?: string;
  textColor: string; // readable text color on top of this color
}

export interface BackgroundDefinition {
  id: string;
  nameKey: string;
  cssClass: string;
  bgColor: string;
  gridColor: string;
  skyAndGround?: boolean; // specialized rendering
}

export interface BuildProject {
  projectId: string;
  title: string;
  backgroundId: string;
  scenarioId?: string;
  blocks: BlockInstance[];
  thumbnailDataUrl?: string;
  createdAt: number;
  updatedAt: number;
  schemaVersion: number;
  tableProfile?: 'standard' | 'expanded' | 'large' | 'canonical-large';
  columns?: number;
  rows?: number;
  worldId?: string;
  tableSizeVersion?: number;
  migrationSourceSize?: '16x12' | '24x16';
  migrationTargetSize?: '32x24';
  sizeMigrationApplied?: boolean;
  cameraPosition?: { x: number; y: number; z: number };
  cameraTarget?: { x: number; y: number; z: number };
}

export interface AdultSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  /** Las voces de los héroes. Sin anotar, encendidas. */
  heroVoices?: boolean;
  reducedMotion: boolean;
}

export type TableFootprintKind =
  | "rectangle"
  | "roundedRectangle"
  | "circle"
  | "ellipse"
  | "capsule"
  | "polygon"
  | "ring"
  | "composite"
  | "customMask";

export type TableCell = {
  column: number;
  row: number;
};

export type TableFootprintDefinition = {
  id: string;
  columns: number;
  rows: number;
  footprintKind: TableFootprintKind;
  activeCellMask: boolean[][];
  activeCells: TableCell[];
  worldBounds: {
    minX: number;
    maxX: number;
    minDepth: number;
    maxDepth: number;
  };
  center: {
    x: number;
    depth: number;
  };
  allowInternalHoles: boolean;
};

// --- Learn Multi-Ghost Blueprint Composer Types ---
export type LearnGhostKind = "letter" | "number";

export type LearnGhostSymbol =
  | "A" | "B" | "C" | "D" | "E" | "F" | "G"
  | "H" | "I" | "J" | "K" | "L" | "M" | "N"
  | "Ñ" | "O" | "P" | "Q" | "R" | "S" | "T"
  | "U" | "V" | "W" | "X" | "Y" | "Z"
  | "0" | "1" | "2" | "3" | "4"
  | "5" | "6" | "7" | "8" | "9";

export interface LearnGhostRotation {
  xQuarterTurns: 0 | 1 | 2 | 3;
  yQuarterTurns: 0 | 1 | 2 | 3;
  zQuarterTurns: 0 | 1 | 2 | 3;
}

export interface LearnGhostOrientationCalibration {
  baseRotationX: 0 | 1 | 2 | 3;
  baseRotationY: 0 | 1 | 2 | 3;
  baseRotationZ: 0 | 1 | 2 | 3;
  mirrorX: boolean;
  mirrorZ: boolean;
  flipHorizontal?: boolean;
  flipVertical?: boolean;
}

export interface LearnGhostInstance {
  id: string;
  kind: LearnGhostKind;
  symbol: LearnGhostSymbol;
  blueprintId: string;
  worldId?: string;
  ownerChunkId?: string;
  globalColumn: number; // maps to x in grid coordinates
  globalRow: number;    // maps to y (depth) in grid coordinates
  elevationUnits: number; // z coordinate
  rotationQuarterTurns?: 0 | 1 | 2 | 3; // deprecated single-axis, maps to userRotation.yQuarterTurns
  userRotation: LearnGhostRotation;
  orientationVersion?: number; // 2
  opacity: number;
  visible: boolean;
  selected: boolean;
  createdAt: number;
}

export type OrbiConnectorMap = {
  topStuds: OrbiConnectorPoint[];
  bottomSockets: OrbiConnectorPoint[];
  sideConnectors?: OrbiConnectorPoint[];
  axleMounts?: OrbiConnectorPoint[];
  hingeMounts?: OrbiConnectorPoint[];
  couplingPoints?: OrbiConnectorPoint[];
  supportSurfaces: OrbiSupportSurface[];
};

export type OrbiConnectorPoint = {
  id: string;
  role:
    | "stud"
    | "socket"
    | "axle"
    | "hinge"
    | "coupling"
    | "tool-mount";

  localGridPosition: {
    column: number;
    row: number;
    level: number;
  };

  localOffset: [number, number, number];
  facing: [number, number, number];
  connectorType: string;
  diameter: number;
  depthOrHeight: number;
  compatibleWith: string[];
};

export type OrbiSupportSurface = {
  id: string;
  localGridPosition: {
    column: number;
    row: number;
    level: number;
  };
  localOffset: [number, number, number];
  facing: [number, number, number];
  width: number;
  depth: number;
};


