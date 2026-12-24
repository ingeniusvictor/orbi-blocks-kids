/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockDefinition, BlockInstance } from '../../../types';
import { getBlockDefinitionById } from '../../../data/blockCatalog';

export const GRID_COLS = 16;
export const GRID_ROWS = 12;

/**
 * Calculates the grid width and height taking rotation into account.
 * For 90 and 270 degrees, width and height swap.
 */
export function getRotatedDimensions(
  widthUnits: number,
  heightUnits: number,
  rotation: number
): { w: number; h: number } {
  const normRot = ((rotation % 360) + 360) % 360;
  if (normRot === 90 || normRot === 270) {
    return { w: heightUnits, h: widthUnits };
  }
  return { w: widthUnits, h: heightUnits };
}

/**
 * Snaps a pixel coordinate to the nearest grid step.
 */
export function snapToGrid(pixelCoord: number, cellSize: number): number {
  return Math.round(pixelCoord / cellSize);
}

/**
 * Clamps coordinates to keep the block fully within grid limits.
 */
export function clampToBoard(
  gridX: number,
  gridY: number,
  blockWidth: number,
  blockHeight: number,
  maxCols: number = GRID_COLS,
  maxRows: number = GRID_ROWS
): { x: number; y: number } {
  const x = Math.max(0, Math.min(gridX, maxCols - blockWidth));
  const y = Math.max(0, Math.min(gridY, maxRows - blockHeight));
  return { x, y };
}

/**
 * Checks if two bounding boxes on the grid overlap.
 */
export function checkOverlap(
  x1: number,
  y1: number,
  w1: number,
  h1: number,
  x2: number,
  y2: number,
  w2: number,
  h2: number
): boolean {
  return !(
    x1 + w1 <= x2 ||
    x2 + w2 <= x1 ||
    y1 + h1 <= y2 ||
    y2 + h2 <= y1
  );
}

/**
 * Checks if a block placement is within limits and returns if it overlaps with others.
 */
export function getPlacementStatus(
  gridX: number,
  gridY: number,
  blockDef: BlockDefinition,
  rotation: number,
  otherBlocks: BlockInstance[],
  ignoreInstanceId?: string,
  maxCols: number = GRID_COLS,
  maxRows: number = GRID_ROWS
): { inBounds: boolean; overlaps: boolean } {
  const { w, h } = getRotatedDimensions(blockDef.widthUnits, blockDef.heightUnits, rotation);
  
  // Check bounds
  const inBounds = gridX >= 0 && gridY >= 0 && (gridX + w) <= maxCols && (gridY + h) <= maxRows;
  
  if (!inBounds) {
    return { inBounds: false, overlaps: false };
  }

  // Check overlaps
  let overlaps = false;
  for (const block of otherBlocks) {
    if (block.instanceId === ignoreInstanceId) continue;
    const def = getBlockDefinitionById(block.blockDefinitionId);
    const otherDim = getRotatedDimensions(def.widthUnits, def.heightUnits, block.rotation);
    if (checkOverlap(gridX, gridY, w, h, block.x, block.y, otherDim.w, otherDim.h)) {
      overlaps = true;
      break;
    }
  }

  return { inBounds: true, overlaps };
}

/**
 * Finds the nearest valid grid coordinate that is in bounds.
 */
export function findNearestValidPosition(
  gridX: number,
  gridY: number,
  blockDef: BlockDefinition,
  rotation: number,
  maxCols: number = GRID_COLS,
  maxRows: number = GRID_ROWS
): { x: number; y: number } {
  const { w, h } = getRotatedDimensions(blockDef.widthUnits, blockDef.heightUnits, rotation);
  return clampToBoard(gridX, gridY, w, h, maxCols, maxRows);
}

/**
 * Creates a brand new block instance.
 */
export function createBlockInstance(
  blockDefinitionId: string,
  x: number,
  y: number,
  colorId: string,
  zIndex: number,
  rotation: number = 0
): BlockInstance {
  const timestamp = Date.now();
  return {
    instanceId: `instance_${Math.random().toString(36).substring(2, 11)}_${timestamp}`,
    blockDefinitionId,
    x,
    y,
    rotation,
    colorId,
    zIndex,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

import { stepRotationAngle } from './rotationPolicy';

/**
 * Rotates a block 45 degrees clockwise.
 */
export function rotateBlock(currentRotation: number): number {
  return stepRotationAngle(currentRotation, 1, 45);
}

/**
 * Deep-copies an existing block instance with a new unique ID and slight offset.
 */
export function duplicateBlock(
  block: BlockInstance,
  highestZIndex: number,
  maxCols: number = GRID_COLS,
  maxRows: number = GRID_ROWS
): BlockInstance {
  const def = getBlockDefinitionById(block.blockDefinitionId);
  const { w, h } = getRotatedDimensions(def.widthUnits, def.heightUnits, block.rotation);
  
  // Try placing it slightly shifted (+1, +1), clamp to board
  let newX = block.x + 1;
  let newY = block.y + 1;
  if (newX + w > maxCols) newX = block.x - 1;
  if (newY + h > maxRows) newY = block.y - 1;
  
  const clamped = clampToBoard(newX, newY, w, h, maxCols, maxRows);
  
  const duplicated = createBlockInstance(
    block.blockDefinitionId,
    clamped.x,
    clamped.y,
    block.colorId,
    highestZIndex + 1,
    block.rotation
  );

  return {
    ...duplicated,
    z: block.z,
    rotationX: block.rotationX,
    rotationY: block.rotationY,
    mirrored: block.mirrored
  };
}
