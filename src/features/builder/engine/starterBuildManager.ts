/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance } from '../../../types';
import { getBlockDefinitionById } from '../../../data/blockCatalog';
import { check3DCellOverlap, getPlacementProfile } from './builderEngine3D';

export interface StarterBuildAssembly {
  assemblyId: string;
  starterBuildType: string;
  pieceInstanceIds: string[];
  origin: { x: number; y: number; z: number };
  createdAt: number;
}

export interface AddStarterBuildOptions {
  currentBlocks: BlockInstance[];
  templateBlocks: BlockInstance[];
  starterBuildType: string;
  tableWidth?: number;
  tableDepth?: number;
  preferredOrigin?: { x: number; y: number };
}

export interface AddStarterBuildResult {
  success: boolean;
  newBlocks: BlockInstance[];
  addedInstances: BlockInstance[];
  assembly: StarterBuildAssembly | null;
  message?: string;
}

/**
 * Finds an available position on the grid for a starter build assembly
 * and appends new block instances additively without clearing or overwriting existing blocks.
 */
export function placeStarterBuildAdditively(options: AddStarterBuildOptions): AddStarterBuildResult {
  const {
    currentBlocks,
    templateBlocks,
    starterBuildType,
    tableWidth = 24,
    tableDepth = 24,
    preferredOrigin
  } = options;

  if (!templateBlocks || templateBlocks.length === 0) {
    return {
      success: false,
      newBlocks: currentBlocks,
      addedInstances: [],
      assembly: null,
      message: 'No hay piezas en la plantilla de construcción.'
    };
  }

  // 1. Calculate relative bounds of template
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  templateBlocks.forEach((tb) => {
    const def = getBlockDefinitionById(tb.blockDefinitionId);
    const w = def?.dimensions?.width || 1;
    const d = def?.dimensions?.depth || 1;
    const rot = tb.rotation || 0;
    const rw = rot === 90 || rot === 270 ? d : w;
    const rd = rot === 90 || rot === 270 ? w : d;

    minX = Math.min(minX, tb.x);
    maxX = Math.max(maxX, tb.x + rw);
    minY = Math.min(minY, tb.y);
    maxY = Math.max(maxY, tb.y + rd);
  });

  const spanX = maxX - minX;
  const spanY = maxY - minY;

  // Center on table if no preferredOrigin is specified
  const centerOX = Math.max(0, Math.floor((tableWidth - spanX) / 2));
  const centerOY = Math.max(0, Math.floor((tableDepth - spanY) / 2));

  let targetOX = preferredOrigin?.x ?? centerOX;
  let targetOY = preferredOrigin?.y ?? centerOY;

  let foundValidPlacement = false;

  if (currentBlocks.length === 0) {
    // Empty table -> center directly
    targetOX = Math.max(0, Math.min(tableWidth - spanX, targetOX));
    targetOY = Math.max(0, Math.min(tableDepth - spanY, targetOY));
    foundValidPlacement = true;
  } else {
    // Search candidates ordered by distance from centerOX, centerOY
    const candidates: { ox: number; oy: number; dist: number }[] = [];

    const maxXOffset = Math.max(0, tableWidth - spanX);
    const maxYOffset = Math.max(0, tableDepth - spanY);

    for (let ox = 0; ox <= maxXOffset; ox++) {
      for (let oy = 0; oy <= maxYOffset; oy++) {
        const dist = Math.hypot(ox - centerOX, oy - centerOY);
        candidates.push({ ox, oy, dist });
      }
    }

    candidates.sort((a, b) => a.dist - b.dist || a.ox - b.ox || a.oy - b.oy);

    // Test candidates
    for (const cand of candidates) {
      const candidateOX = cand.ox;
      const candidateOY = cand.oy;

      // Construct tentative new blocks
      const tentative = templateBlocks.map((tb) => ({
        ...tb,
        x: tb.x - minX + candidateOX,
        y: tb.y - minY + candidateOY
      }));

      // Check 3D cell overlap against all existing blocks
      let hasOverlap = false;
      for (const tBlock of tentative) {
        const tProfile = getPlacementProfile(
          tBlock.blockDefinitionId,
          tBlock.rotation || 0,
          tBlock.rotationX || 0,
          tBlock.rotationY || 0
        );

        for (const eBlock of currentBlocks) {
          const eProfile = getPlacementProfile(
            eBlock.blockDefinitionId,
            eBlock.rotation || 0,
            eBlock.rotationX || 0,
            eBlock.rotationY || 0
          );

          if (check3DCellOverlap(tProfile, tBlock.x, tBlock.y, tBlock.z || 0, eProfile, eBlock.x, eBlock.y, eBlock.z || 0)) {
            hasOverlap = true;
            break;
          }
        }
        if (hasOverlap) break;
      }

      if (!hasOverlap) {
        targetOX = candidateOX;
        targetOY = candidateOY;
        foundValidPlacement = true;
        break;
      }
    }
  }

  if (!foundValidPlacement) {
    return {
      success: false,
      newBlocks: currentBlocks,
      addedInstances: [],
      assembly: null,
      message: 'No hay suficiente espacio libre para esta construcción. Mueve algunas piezas o utiliza una mesa más grande.'
    };
  }

  // Generate unique assembly ID and instance IDs
  const uniqueStamp = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
  const assemblyId = `asm_${starterBuildType}_${uniqueStamp}`;

  const addedInstances: BlockInstance[] = templateBlocks.map((tb, idx) => {
    const newX = tb.x - minX + targetOX;
    const newY = tb.y - minY + targetOY;
    const instanceId = `${assemblyId}_p${idx}_${tb.blockDefinitionId}`;

    return {
      ...tb,
      instanceId,
      assemblyId,
      starterBuildType,
      x: newX,
      y: newY,
      createdAt: Date.now()
    };
  });

  const assembly: StarterBuildAssembly = {
    assemblyId,
    starterBuildType,
    pieceInstanceIds: addedInstances.map((p) => p.instanceId),
    origin: { x: targetOX, y: targetOY, z: 0 },
    createdAt: Date.now()
  };

  return {
    success: true,
    newBlocks: [...currentBlocks, ...addedInstances],
    addedInstances,
    assembly
  };
}
