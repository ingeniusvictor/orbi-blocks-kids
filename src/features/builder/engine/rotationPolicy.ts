/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const ROTATION_STEP_45 = 45;

/**
 * Normalizes an angle in degrees to [0, 360) range,
 * cleaning floating-point residual inaccuracies.
 */
export function normalizeRotationAngle(angle: number): number {
  if (isNaN(angle) || !isFinite(angle)) return 0;

  let normalized = ((angle % 360) + 360) % 360;

  // Clean floating point residual near integer degrees
  if (Math.abs(normalized - Math.round(normalized)) < 1e-6) {
    normalized = Math.round(normalized);
  }

  // Normalize 360 or negative zero to 0
  if (normalized === 360 || Math.abs(normalized - 360) < 1e-6 || Object.is(normalized, -0)) {
    normalized = 0;
  }

  return normalized;
}

/**
 * Advances a rotation angle by a specified step (default 45°) in forward (+1) or backward (-1) direction.
 */
export function stepRotationAngle(
  currentAngle: number = 0,
  direction: 1 | -1 = 1,
  step: number = ROTATION_STEP_45
): number {
  const norm = normalizeRotationAngle(currentAngle);
  const rawNext = norm + direction * step;
  return normalizeRotationAngle(rawNext);
}

/**
 * Snaps any numeric input angle to the nearest canonical 45-degree increment
 * [0, 45, 90, 135, 180, 225, 270, 315].
 */
export function snapToNearest45Angle(angle: number = 0): number {
  const norm = normalizeRotationAngle(angle);
  const stepCount = Math.round(norm / ROTATION_STEP_45);
  const snapped = stepCount * ROTATION_STEP_45;
  return normalizeRotationAngle(snapped);
}
