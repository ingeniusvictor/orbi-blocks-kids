/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ConnectorLayout = any;
export type SocketLayout = any;

export type OrbiUniversalPieceFamily =
  | 'core'
  | 'soft'
  | 'flow'
  | 'motion'
  | 'habitat'
  | 'nature'
  | 'creatures'
  | 'mechanisms'
  | 'forms'
  | 'special';

export type OrbiPieceBehaviorType =
  | 'static'
  | 'compound'
  | 'rotating'
  | 'hinged'
  | 'tilting'
  | 'sliding'
  | 'telescopic'
  | 'articulated';

export type OrbiPieceMaterialRole =
  | 'body'
  | 'accent'
  | 'transparent'
  | 'metallic-visual'
  | 'rubber-visual'
  | 'emissive-visual';

export type OrbiPieceSubpartRole =
  | 'body'
  | 'wheel'
  | 'door'
  | 'window'
  | 'blade'
  | 'bucket'
  | 'ladder'
  | 'arm'
  | 'roof'
  | 'decorative';

export interface OrbiPieceSubpartDefinition {
  id: string;
  role: OrbiPieceSubpartRole;
  localPosition: [number, number, number];
  localRotation: [number, number, number];
  geometryProfile: string;
  materialRole: OrbiPieceMaterialRole;
  selectable: false; // Subparts cannot be selected independently
  independentlyPersistent: false;
  independentlyCollidable: boolean;
}

export type OrbiFunctionalJointType =
  | 'hinge'
  | 'pivot'
  | 'axle'
  | 'slider'
  | 'telescopic'
  | 'ball-joint-reserved';

export interface OrbiFunctionalJointDefinition {
  id: string;
  type: OrbiFunctionalJointType;
  parentSubpartId: string;
  childSubpartId: string;
  localAnchor: [number, number, number];
  localAxis: [number, number, number]; // e.g. [0, 1, 0] or [1, 0, 0]

  minimumValue: number;
  maximumValue: number;
  defaultValue: number;
  step?: number;

  userControllable: boolean;
  animatedPreviewAllowed: boolean;
  physicsSimulationEnabled: false;
}

export type OrbiAttachmentPointRole =
  | 'coupling'
  | 'hinge-mount'
  | 'axle-mount'
  | 'tool-mount'
  | 'roof-mount'
  | 'wing-mount'
  | 'door-mount'
  | 'creature-limb-mount';

export interface OrbiFunctionalAttachmentPoint {
  id: string;
  role: OrbiAttachmentPointRole;
  localPosition: [number, number, number];
  forwardVector: [number, number, number];
  upVector: [number, number, number];
  compatibilityType: string;
}

export type OrbiSupportSurfaceRole =
  | 'fixed'
  | 'moving-visual-only'
  | 'not-supporting';

export interface OrbiUniversalPieceDefinition {
  id: string;
  catalogVersion: number;
  displayName: string;
  shortName: string;
  family: OrbiUniversalPieceFamily;
  category: string;
  behaviorType: OrbiPieceBehaviorType;

  footprint: {
    columns: number;
    rows: number;
  };

  visualBoundsProfile: string;
  collisionProfile: string;
  placementProfile: string;
  supportProfile: OrbiSupportSurfaceRole;

  heightProfile: 'half' | 'standard' | 'double' | 'custom';

  topConnectorLayout?: ConnectorLayout;
  bottomSocketLayout?: SocketLayout;

  subparts?: OrbiPieceSubpartDefinition[];
  joints?: OrbiFunctionalJointDefinition[];
  attachmentPoints?: OrbiFunctionalAttachmentPoint[];

  materialRoles: OrbiPieceMaterialRole[];

  allowedRotations: number[];
  defaultTransform?: {
    position: [number, number, number];
    rotation: [number, number, number];
  };

  thumbnailProfile: string;
  educationalDescription: string;
  suggestedUses: string[];
  compatibilityTags: string[];
  placementStrategy?: 'grid' | 'connector' | 'hybrid';
}

export interface OrbiFunctionalPieceState {
  pieceInstanceId: string;
  jointValues: Record<string, number>;
  activeAnimation?: string | null;
  interactionVersion: number;
}

export interface OrbiSuggestedPack {
  id: string;
  displayName: string;
  pieceIds: string[];
  category: string;
  educationalGoal?: string;
}

export interface UniversalCatalogIntegrityReport {
  catalogVersion: number;
  registeredFamilies: string[];
  activeVisibleFamilies: string[];
  totalUniversalPieces: number;
  staticPieces: number;
  compoundPieces: number;
  rotatingPieces: number;
  hingedPieces: number;
  tiltingPieces: number;
  transparentPieces: number;
  registeredJoints: number;
  activeJointInteractions: number;
  orphanSubparts: number;
  orphanMaterials: number;
  duplicatedListeners: number;
  thumbnailCacheEntries: number;
  persistedFunctionalStates: number;
  invalidFunctionalStates: number;
  universalCatalogIntegrity: 'PASS' | 'FAIL';
}
