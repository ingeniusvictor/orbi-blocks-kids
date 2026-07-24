/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LearnGhostInstance,
  LearnGhostOrientationCalibration,
  LearnGhostRotation,
  LearnGhostSymbol
} from '../../../types';

export const LEARN_GHOST_CANONICAL_ROTATION: LearnGhostRotation = {
  xQuarterTurns: 0,
  yQuarterTurns: 0,
  zQuarterTurns: 0
};

// Base calibrations per symbol or blueprint ID if an individual geometry blueprint needs visual alignment
const SYMBOL_CALIBRATIONS: Record<string, Partial<LearnGhostOrientationCalibration>> = {
  // All standard letters & numbers use standard flat canonical orientation
};

export function getCanonicalLearnGhostTransform(
  blueprintIdOrSymbol: string
): LearnGhostOrientationCalibration {
  const custom = SYMBOL_CALIBRATIONS[blueprintIdOrSymbol] || {};
  return {
    baseRotationX: (custom.baseRotationX ?? 0) as 0 | 1 | 2 | 3,
    baseRotationY: (custom.baseRotationY ?? 0) as 0 | 1 | 2 | 3,
    baseRotationZ: (custom.baseRotationZ ?? 0) as 0 | 1 | 2 | 3,
    mirrorX: custom.mirrorX ?? false,
    mirrorZ: custom.mirrorZ ?? false,
    flipHorizontal: custom.flipHorizontal ?? false,
    flipVertical: custom.flipVertical ?? false
  };
}

/**
 * Normalizes any legacy or saved ghost instance into version 2 format with 3-axis userRotation.
 * Idempotent: safe to run multiple times without corrupting rotations.
 */
export function normalizeLearnGhostInstance(ghost: any): LearnGhostInstance {
  const orientationVersion = ghost.orientationVersion || 1;

  let userRot: LearnGhostRotation;

  if (ghost.userRotation && typeof ghost.userRotation.yQuarterTurns === 'number') {
    userRot = {
      xQuarterTurns: ((ghost.userRotation.xQuarterTurns ?? 0) % 4 + 4) % 4 as 0 | 1 | 2 | 3,
      yQuarterTurns: ((ghost.userRotation.yQuarterTurns ?? 0) % 4 + 4) % 4 as 0 | 1 | 2 | 3,
      zQuarterTurns: ((ghost.userRotation.zQuarterTurns ?? 0) % 4 + 4) % 4 as 0 | 1 | 2 | 3
    };
  } else {
    const yTurns = ((ghost.rotationQuarterTurns ?? 0) % 4 + 4) % 4 as 0 | 1 | 2 | 3;
    userRot = {
      xQuarterTurns: 0,
      yQuarterTurns: yTurns,
      zQuarterTurns: 0
    };
  }

  return {
    ...ghost,
    rotationQuarterTurns: userRot.yQuarterTurns,
    userRotation: userRot,
    orientationVersion: 2
  };
}

/**
 * Calculates the combined 3-axis rotation (in radians or quarter turns)
 * combining canonical base calibration and user choices.
 */
export function computeFinalGhostRotation(
  blueprintId: string,
  userRotation?: LearnGhostRotation
): {
  rotXQuarterTurns: number;
  rotYQuarterTurns: number;
  rotZQuarterTurns: number;
  userRotation: LearnGhostRotation;
  calibration: LearnGhostOrientationCalibration;
} {
  const calibration = getCanonicalLearnGhostTransform(blueprintId);
  const safeUserRot: LearnGhostRotation = {
    xQuarterTurns: userRotation?.xQuarterTurns ?? 0,
    yQuarterTurns: userRotation?.yQuarterTurns ?? 0,
    zQuarterTurns: userRotation?.zQuarterTurns ?? 0
  };
  return {
    rotXQuarterTurns: (calibration.baseRotationX + safeUserRot.xQuarterTurns) % 4,
    rotYQuarterTurns: (calibration.baseRotationY + safeUserRot.yQuarterTurns) % 4,
    rotZQuarterTurns: (calibration.baseRotationZ + safeUserRot.zQuarterTurns) % 4,
    userRotation: safeUserRot,
    calibration
  };
}
