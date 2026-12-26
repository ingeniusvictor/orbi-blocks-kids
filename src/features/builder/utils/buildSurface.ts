/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance, TableFootprintDefinition, TableFootprintKind, TableCell } from '../../../types';
import { getPlacementProfile, getTableFootprint } from '../engine/builderEngine3D';
import { resolveWorldProfile } from '../worlds/energyWorlds/energyWorldRegistry';
import { isWholeWorld, WORLD_COLUMNS, WORLD_ROWS } from '../../wholeWorld/wholeWorld';

export type ResolvedBuildSurface = {
  worldId: string;
  tableProfile: "classic" | "expanded" | "large";

  columns: number;
  rows: number;
  gridPitch: number;

  widthWorld: number;
  depthWorld: number;

  minX: number;
  maxX: number;
  minDepth: number;
  maxDepth: number;

  centerX: number;
  centerDepth: number;

  originMode: "centered";
};

/**
 * Resolves the build surface dimensions and coordinates based on the active world (scenario) and table profile.
 */
export function resolveBuildSurface(params?: {
  worldId?: string;
  tableProfile?: "classic" | "expanded" | "large" | "standard" | "canonical-large" | string;
}): ResolvedBuildSurface {
  const worldId = params?.worldId || "mesa-classic";
  const worldProfile = resolveWorldProfile(worldId);

  const whole = isWholeWorld(worldId);
  const columns = whole ? WORLD_COLUMNS : worldProfile.logicalColumns;
  const rows = whole ? WORLD_ROWS : worldProfile.logicalRows;

  const profile: "classic" | "expanded" | "large" =
    columns >= 48 && rows >= 32 ? "large" : "classic";

  const gridPitch = 1.0;
  const widthWorld = columns * gridPitch;
  const depthWorld = rows * gridPitch;

  return {
    worldId,
    tableProfile: profile,
    columns,
    rows,
    gridPitch,
    widthWorld,
    depthWorld,
    minX: -widthWorld / 2,
    maxX: widthWorld / 2,
    minDepth: -depthWorld / 2,
    maxDepth: depthWorld / 2,
    centerX: 0,
    centerDepth: 0,
    originMode: "centered",
  };
}

/**
 * Converts logical grid coordinates (column, row) to centered 3D world coordinates.
 */
export function gridToWorld(
  column: number,
  row: number,
  surface: ResolvedBuildSurface
): { x: number; z: number } {
  return {
    x: (column + 0.5) * surface.gridPitch - surface.widthWorld / 2,
    z: (row + 0.5) * surface.gridPitch - surface.depthWorld / 2,
  };
}

/**
 * Converts centered 3D world coordinates back to logical grid coordinates.
 */
export function worldToGrid(
  x: number,
  z: number,
  surface: ResolvedBuildSurface
): { column: number; row: number } {
  return {
    column: Math.floor((x + surface.widthWorld / 2) / surface.gridPitch),
    row: Math.floor((z + surface.depthWorld / 2) / surface.gridPitch),
  };
}

/**
 * Validates and adjusts all placed blocks to make sure they fit inside the resolved build surface.
 * Shifty/out of bounds blocks are shifted to fit; if they cannot fit, they are removed.
 */
export function validateAllPlacedPiecesAgainstSurface(
  blocks: BlockInstance[],
  surface: ResolvedBuildSurface
): { validatedBlocks: BlockInstance[]; removedIds: string[] } {
  const validatedBlocks: BlockInstance[] = [];
  const removedIds: string[] = [];

  for (const block of blocks) {
    const profile = getPlacementProfile(
      block.blockDefinitionId,
      block.rotation,
      block.rotationX || 0,
      block.rotationY || 0
    );
    const w = profile.dimensions.w;
    const d = profile.dimensions.d;

    const isOut = block.x < 0 || block.y < 0 || (block.x + w) > surface.columns || (block.y + d) > surface.rows;

    if (isOut) {
      let newX = block.x;
      let newY = block.y;

      if (newX + w > surface.columns) {
        newX = surface.columns - w;
      }
      if (newX < 0) {
        newX = 0;
      }

      if (newY + d > surface.rows) {
        newY = surface.rows - d;
      }
      if (newY < 0) {
        newY = 0;
      }

      const fits = newX >= 0 && newY >= 0 && (newX + w) <= surface.columns && (newY + d) <= surface.rows;

      if (fits) {
        validatedBlocks.push({
          ...block,
          x: newX,
          y: newY,
        });
      } else {
        removedIds.push(block.instanceId);
      }
    } else {
      validatedBlocks.push(block);
    }
  }

  return { validatedBlocks, removedIds };
}
