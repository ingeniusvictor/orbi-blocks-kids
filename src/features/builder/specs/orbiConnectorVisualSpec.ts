/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export type OrbiConnectorVisualSpec = {
  revision: string;
  visibleDiameter: number;
  visibleCylinderHeight: number;
  visibleDomeHeight: number;
  visibleDomeRadius: number;
  baseFlareRadius: number;
  baseFilletHeight: number;
  topSurfaceOffset: number;
  radialSegments: number;
  verticalSegments: number;
};

export type OrbiMaxiConnectorVisualProfileType = {
  revision: string;
  visibleDiameter: number;
  visibleCylinderHeight: number;
  visibleDomeHeight: number;
  visibleDomeRadius: number;
  baseFlareRadius: number;
  baseFilletHeight: number;
  topSurfaceOffset: number;
  radialSegments: number;
  verticalSegments: number;
  socketInnerDiameter: number;
  socketDepth: number;
  socketWallThickness: number;
};

export type OrbiBoardConnectorVisualSpec = {
  visibleDiameter: number;
  visibleHeight: number;
  radialSegments: number;
  
  // Custom integrated baseplate factory params
  baseplateStudDiameterRatio: number;
  baseplateStudHeightRatio: number;
  baseplateStudPedestalHeightRatio: number;
  baseplateStudBaseBlendRatio: number;
  baseplateStudDomeHeightRatio: number;
  baseplateStudRevision: string;
};

/**
 * OrbiMaxiConnectorVisualProfile
 * 
 * Distinct visual profile to govern the 3D representation of ORBI Block top connectors.
 * Separated from the logical OrbiConnectorSpec to allow dramatic visual prominence 
 * without modifying snapping physics, grid calculations, or logical collision boundaries.
 * 
 * Calibrated specifically for MAXI bricks:
 * - diameter: 0.64 of the pitch (within the 0.60–0.66 range)
 * - visible height: 0.54 of the pitch (Hero increased height from v0.2.2's 0.38)
 * - socket depth: 0.54 (housing the connector 100% inside for perfect, deep alignment)
 */
export const OrbiMaxiConnectorVisualProfile: OrbiMaxiConnectorVisualProfileType = {
  revision: "v0.2.3a3-integrated-baseplate-studs-full-engagement-lock",
  visibleDiameter: 0.64,             // 0.64 of pitch (0.60–0.66 range)
  visibleCylinderHeight: 0.32,       // Tall, hero-sized cylindrical body (increased from 0.20)
  visibleDomeHeight: 0.18,           // Semirounded head (increased from 0.15)
  visibleDomeRadius: 0.32,           // Matches visibleDiameter / 2
  baseFlareRadius: 0.34,             // Elegant fillet flare transition
  baseFilletHeight: 0.04,            // Fillet height (increased from 0.03)
  topSurfaceOffset: 0.001,           // Prevent z-fighting with lid
  radialSegments: 32,                // High fidelity circular segments
  verticalSegments: 16,              // High fidelity dome segments
  socketInnerDiameter: 0.66,         // Comfortably houses 0.64 diameter connector
  socketDepth: 0.54,                 // Matches increased total visible height (0.04 + 0.32 + 0.18) for 100% lock!
  socketWallThickness: 0.08,         // Solid visual sleeve thickness
};

/**
 * OrbiConnectorVisualSpec
 * 
 * Backwards compatibility mirror of OrbiMaxiConnectorVisualProfile for top connectors.
 */
export const orbiConnectorVisualSpec: OrbiConnectorVisualSpec = {
  revision: OrbiMaxiConnectorVisualProfile.revision,
  visibleDiameter: OrbiMaxiConnectorVisualProfile.visibleDiameter,
  visibleCylinderHeight: OrbiMaxiConnectorVisualProfile.visibleCylinderHeight,
  visibleDomeHeight: OrbiMaxiConnectorVisualProfile.visibleDomeHeight,
  visibleDomeRadius: OrbiMaxiConnectorVisualProfile.visibleDomeRadius,
  baseFlareRadius: OrbiMaxiConnectorVisualProfile.baseFlareRadius,
  baseFilletHeight: OrbiMaxiConnectorVisualProfile.baseFilletHeight,
  topSurfaceOffset: OrbiMaxiConnectorVisualProfile.topSurfaceOffset,
  radialSegments: OrbiMaxiConnectorVisualProfile.radialSegments,
  verticalSegments: OrbiMaxiConnectorVisualProfile.verticalSegments,
};

/**
 * OrbiBoardConnectorVisualSpec
 * 
 * Governs the visual presentation of the baseplate ground studs.
 * Fully integrated factory parameters to represent a monoblock molded child block table surface.
 */
export const orbiBoardConnectorVisualSpec: OrbiBoardConnectorVisualSpec = {
  visibleDiameter: 0.62,             // 0.62 of pitch (highly prominent, matches block stud base)
  visibleHeight: 0.40,               // Tall, hero-sized visual height (doubled from previous 0.20)
  radialSegments: 32,                // High fidelity circular segments
  
  baseplateStudDiameterRatio: 0.62,
  baseplateStudHeightRatio: 0.40,
  baseplateStudPedestalHeightRatio: 0.08,  // Height of the smooth, flared base fillet pedestal
  baseplateStudBaseBlendRatio: 0.25,       // 25% extra radius at the bottom to merge seamlessly with the baseplate
  baseplateStudDomeHeightRatio: 0.14,      // Rounded dome height (leaves 0.18 for cylinder body)
  baseplateStudRevision: "v0.2.3a3-integrated-baseplate-studs-full-engagement-lock",
};

/**
 * Calculates the exact vertical extent of a visual connector mesh.
 */
export function getConnectorVisibleExtent(mesh?: THREE.Object3D | null): {
  topSurfaceY: number;
  connectorTopY: number;
  visibleHeight: number;
  visibleDiameter: number;
} {
  const hFillet = orbiConnectorVisualSpec.baseFilletHeight;
  const hCyl = orbiConnectorVisualSpec.visibleCylinderHeight;
  const hDome = orbiConnectorVisualSpec.visibleDomeHeight;
  const totalH = hFillet + hCyl + hDome;
  return {
    topSurfaceY: 0,
    connectorTopY: totalH,
    visibleHeight: totalH,
    visibleDiameter: orbiConnectorVisualSpec.visibleDiameter,
  };
}
