/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OrbiConnectorSpecType = {
  units: "orbi-grid-unit";
  gridPitch: number;
  blockUnitHeight: number;
  topShellThickness: number;
  wallThickness: number;
  topConnectorDiameter: number;
  topConnectorHeight: number;
  topConnectorDomeRadius: number;
  topConnectorBaseFillet: number;
  socketInnerDiameter: number;
  socketDepth: number;
  socketWallThickness: number;
  innerRadialClearance: number;
  bottomLipThickness: number;
  boardConnectorDiameter: number;
  boardConnectorHeight: number;
  boardConnectorDomeRadius: number;
  visualInsertionDepthPieceToPiece: number;
  visualInsertionDepthBoardToPiece: number;

  // Legacy fields
  innerClearance: number;
  boardConnectorRoundness: number;
  visualInsertionDepth: number;
};

/**
 * OrbiConnectorSpec
 *
 * Central source of truth for the physical visual representation of ORBI Blocks.
 * Resolves mathematical clearances:
 * - Radial Clearance (Piece-to-Piece) = (socketInnerDiameter - topConnectorDiameter) / 2 = (0.32 - 0.28) / 2 = 0.02
 * - Radial Clearance (Board-to-Piece) = (socketInnerDiameter - boardConnectorDiameter) / 2 = (0.32 - 0.28) / 2 = 0.02
 *
 * This ensures identical visual compatibility and physical feel on both piece-to-piece and piece-to-board joints!
 */
export const OrbiConnectorSpec: OrbiConnectorSpecType = {
  units: "orbi-grid-unit",
  gridPitch: 1.0,                                 // Standard coordinate space per grid column/row
  blockUnitHeight: 0.96,                          // Height of standard 1x1 block
  topShellThickness: 0.08,                        // Ceiling/lid thickness
  wallThickness: 0.08,                            // Outer shell side thickness
  topConnectorDiameter: 0.28,                     // Outer diameter of the top stud cylinder
  topConnectorHeight: 0.08,                       // Height of the top stud cylinder
  topConnectorDomeRadius: 0.14,                   // Sphere radius of the child-safe rounded dome cap
  topConnectorBaseFillet: 0.01,                   // Small fillet radius at the base of the stud
  socketInnerDiameter: 0.32,                      // Inner hollow receiving socket diameter
  socketDepth: 0.22,                              // Internal hollow pocket depth for top studs
  socketWallThickness: 0.08,                      // Outer wall thickness of the receiving sleeve
  innerRadialClearance: 0.02,                     // Comfort buffer to ease slide-in rendering without z-clipping
  bottomLipThickness: 0.03,                       // Bevel edge highlight thickness at the bottom of the block
  boardConnectorDiameter: 0.24,                   // Legacy calibrated board/baseplate connector diameter
  boardConnectorHeight: 0.06,                     // Legacy board connector height
  boardConnectorDomeRadius: 0.12,                 // Board connector dome radius
  visualInsertionDepthPieceToPiece: 0.04,         // Visual vertical overlapping depth to convey secure interlocking
  visualInsertionDepthBoardToPiece: 0.04,         // Visual vertical overlapping depth on the baseplate

  // Legacy values
  innerClearance: 0.02,
  boardConnectorRoundness: 0.3,
  visualInsertionDepth: 0.04
};
