/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance, OrbiConnectorMap, OrbiConnectorPoint } from '../../../types';
import { getBlockDefinitionById } from '../../../data/blockCatalog';
import { rotateCell3D, getBlock3DDimensions, getRotated3DDimensions, isPlacementValid3D, getPlacementProfile } from './builderEngine3D';
import { CANOPY_ID } from './trunkFit';

export interface ConnectionValidationResult {
  success: boolean;
  message: string;
  connectedPoints?: { socketId: string; studId: string }[];
}

// Registry to log legacy-unverified horizontal touches
export const horizontalBypassRegistry: { targetBlockId: string; supportingBlockId: string; timestamp: number }[] = [];

/**
 * Explicitly generates the complete OrbiConnectorMap for a certified block definition.
 */
export function getOrbiConnectorMapForBlock(blockDefId: string): OrbiConnectorMap {
  const topStuds: OrbiConnectorPoint[] = [];
  const bottomSockets: OrbiConnectorPoint[] = [];
  const sideConnectors: OrbiConnectorPoint[] = [];
  const axleMounts: OrbiConnectorPoint[] = [];

  // Helper to generate a connector point
  function createCustomPoint(
    id: string,
    role: 'stud' | 'socket',
    col: number,
    row: number,
    level: number,
    facing: [number, number, number] = role === 'stud' ? [0, 0, 1] : [0, 0, -1],
    type: string = 'standard_stud'
  ): OrbiConnectorPoint {
    return {
      id,
      role,
      localGridPosition: { column: col, row, level },
      localOffset: [col + 0.5, row + 0.5, level],
      facing,
      connectorType: type,
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: [type]
    };
  }

  // 1. BASICS FAMILY
  if (blockDefId === 'block_1x1') {
    bottomSockets.push(createCustomPoint('socket_0_0', 'socket', 0, 0, 0));
    topStuds.push(createCustomPoint('stud_0_0', 'stud', 0, 0, 1));
  } else if (blockDefId === 'block_1x2') {
    bottomSockets.push(createCustomPoint('socket_0_0', 'socket', 0, 0, 0));
    bottomSockets.push(createCustomPoint('socket_1_0', 'socket', 1, 0, 0));
    topStuds.push(createCustomPoint('stud_0_0', 'stud', 0, 0, 1));
    topStuds.push(createCustomPoint('stud_1_0', 'stud', 1, 0, 1));
  } else if (blockDefId === 'block_1x3') {
    bottomSockets.push(createCustomPoint('socket_0_0', 'socket', 0, 0, 0));
    bottomSockets.push(createCustomPoint('socket_1_0', 'socket', 1, 0, 0));
    bottomSockets.push(createCustomPoint('socket_2_0', 'socket', 2, 0, 0));
    topStuds.push(createCustomPoint('stud_0_0', 'stud', 0, 0, 1));
    topStuds.push(createCustomPoint('stud_1_0', 'stud', 1, 0, 1));
    topStuds.push(createCustomPoint('stud_2_0', 'stud', 2, 0, 1));
  } else if (blockDefId === 'block_2x2') {
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }
  } else if (blockDefId === 'block_base_1x4') {
    for (let x = 0; x < 4; x++) {
      bottomSockets.push(createCustomPoint(`socket_${x}_0`, 'socket', x, 0, 0));
      topStuds.push(createCustomPoint(`stud_${x}_0`, 'stud', x, 0, 1));
    }

  // 2. AVIATION FAMILY
  } else if (blockDefId === 'avi-01-small-plane-cockpit' || blockDefId === 'avi-09-heli-cockpit') {
    // 2x2x2
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
      }
    }
    // Propeller front axle mount connector
    axleMounts.push({
      id: 'axle_front_cockpit',
      role: 'socket',
      localGridPosition: { column: 0, row: 0, level: 0 },
      localOffset: [0.5, 0.5, 0],
      facing: [0, -1, 0],
      connectorType: 'axle',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['axle']
    });
  } else if (blockDefId === 'avi-02-fuselage-short' || blockDefId === 'avi-08-landing-gear') {
    // 2x2x1
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }
  } else if (blockDefId === 'avi-03-fuselage-long') {
    // 2x4x1
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 4; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }
    // Left side connectors facing -X
    sideConnectors.push({
      id: 'wing_mount_left_1',
      role: 'socket',
      localGridPosition: { column: 0, row: 1, level: 0 },
      localOffset: [0.5, 1.5, 0],
      facing: [-1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
    sideConnectors.push({
      id: 'wing_mount_left_2',
      role: 'socket',
      localGridPosition: { column: 0, row: 2, level: 0 },
      localOffset: [0.5, 2.5, 0],
      facing: [-1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
    // Right side connectors facing +X
    sideConnectors.push({
      id: 'wing_mount_right_1',
      role: 'socket',
      localGridPosition: { column: 1, row: 1, level: 0 },
      localOffset: [1.5, 1.5, 0],
      facing: [1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
    sideConnectors.push({
      id: 'wing_mount_right_2',
      role: 'socket',
      localGridPosition: { column: 1, row: 2, level: 0 },
      localOffset: [1.5, 2.5, 0],
      facing: [1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
  } else if (blockDefId === 'avi-04-wing-straight') {
    // 6x2x1
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }
    // Left wing root connector facing +X
    sideConnectors.push({
      id: 'wing_mount_root_left',
      role: 'stud',
      localGridPosition: { column: 5, row: 0, level: 0 },
      localOffset: [5.5, 0.5, 0],
      facing: [1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
    // Right wing root connector facing -X
    sideConnectors.push({
      id: 'wing_mount_root_right',
      role: 'stud',
      localGridPosition: { column: 0, row: 0, level: 0 },
      localOffset: [0.5, 0.5, 0],
      facing: [-1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
  } else if (blockDefId === 'avi-05-wing-curved') {
    // 4x2x1
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }
    // Left wing curved root
    sideConnectors.push({
      id: 'wing_mount_root_curved_left',
      role: 'stud',
      localGridPosition: { column: 3, row: 0, level: 0 },
      localOffset: [3.5, 0.5, 0],
      facing: [1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
    // Right wing curved root
    sideConnectors.push({
      id: 'wing_mount_root_curved_right',
      role: 'stud',
      localGridPosition: { column: 0, row: 0, level: 0 },
      localOffset: [0.5, 0.5, 0],
      facing: [-1, 0, 0],
      connectorType: 'wing_mount',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['wing_mount']
    });
  } else if (blockDefId === 'avi-06-vertical-tail') {
    // 2x2x2
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
      }
    }
  } else if (blockDefId === 'avi-07-propeller-front' || blockDefId === 'avi-10-heli-rotor') {
    // 1x1x1
    bottomSockets.push(createCustomPoint('socket_0_0', 'socket', 0, 0, 0));
    axleMounts.push({
      id: 'propeller_axle_back',
      role: 'stud',
      localGridPosition: { column: 0, row: 0, level: 0 },
      localOffset: [0.5, 0.5, 0],
      facing: [0, 1, 0],
      connectorType: 'axle',
      diameter: 0.35,
      depthOrHeight: 1,
      compatibleWith: ['axle']
    });

  } else if (blockDefId === 'HABITAT-03' || blockDefId === 'orbi_adaptador_techo_2x2') {
    // 4 Bottom Sockets at level Z=0, facing [0, 0, -1]
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
      }
    }

    // Original 4 Inclined Top Studs at 45 degrees along Y depth (PRESERVED)
    topStuds.push({
      id: 'inclined_stud_0_0',
      role: 'stud',
      localGridPosition: { column: 0, row: 0, level: 0 },
      localOffset: [0.5, 0.3536, 0.3536],
      facing: [0, -0.7071, 0.7071],
      connectorType: 'orbi_inclined_45',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['orbi_inclined_45', 'standard_stud']
    });
    topStuds.push({
      id: 'inclined_stud_1_0',
      role: 'stud',
      localGridPosition: { column: 1, row: 0, level: 0 },
      localOffset: [1.5, 0.3536, 0.3536],
      facing: [0, -0.7071, 0.7071],
      connectorType: 'orbi_inclined_45',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['orbi_inclined_45', 'standard_stud']
    });
    topStuds.push({
      id: 'inclined_stud_0_1',
      role: 'stud',
      localGridPosition: { column: 0, row: 1, level: 0 },
      localOffset: [0.5, 1.0607, 1.0607],
      facing: [0, -0.7071, 0.7071],
      connectorType: 'orbi_inclined_45',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['orbi_inclined_45', 'standard_stud']
    });
    topStuds.push({
      id: 'inclined_stud_1_1',
      role: 'stud',
      localGridPosition: { column: 1, row: 1, level: 0 },
      localOffset: [1.5, 1.0607, 1.0607],
      facing: [0, -0.7071, 0.7071],
      connectorType: 'orbi_inclined_45',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['orbi_inclined_45', 'standard_stud']
    });

    // 2 Front-Facing Studs on Vertical Front Wall (ADDED)
    topStuds.push({
      id: 'front_stud_0',
      role: 'stud',
      localGridPosition: { column: 0, row: 0, level: 0 },
      localOffset: [0.5, 0.0, 0.5],
      facing: [0, -1, 0],
      connectorType: 'standard_stud',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['standard_stud']
    });
    topStuds.push({
      id: 'front_stud_1',
      role: 'stud',
      localGridPosition: { column: 1, row: 0, level: 0 },
      localOffset: [1.5, 0.0, 0.5],
      facing: [0, -1, 0],
      connectorType: 'standard_stud',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['standard_stud']
    });

  // 3. MOTION / TRAIN FAMILY
  } else if (blockDefId === 'motion-01-chassis-2x4' || blockDefId === 'motion-03-locomotive-chassis-2x4') {
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 4; y++) {
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }
  } else if (blockDefId === 'motion-04-front-curved-2x2' || blockDefId === 'motion-05-boiler-curved-2x2' || blockDefId === 'motion-07-rounded-roof-2x2') {
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        if (blockDefId !== 'motion-07-rounded-roof-2x2') {
          topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
        }
      }
    }
  } else if (blockDefId === 'motion-06-train-cab-2x2') {
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 2; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 2));
      }
    }
  } else if (blockDefId === 'motion-08-chimney-1x1' || blockDefId === 'motion-09-steam-dome-1x1') {
    bottomSockets.push(createCustomPoint('socket_0_0', 'socket', 0, 0, 0));
  } else if (blockDefId === 'motion-12-open-wagon-2x4') {
    for (let x = 0; x < 2; x++) {
      for (let y = 0; y < 4; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, 1));
      }
    }

  // 4. NATURE FAMILY
  } else if (blockDefId === 'NATURE-01') {
    bottomSockets.push(createCustomPoint('socket_0_0', 'socket', 0, 0, 0));
    topStuds.push(createCustomPoint('stud_0_0', 'stud', 0, 0, 1));
  } else if (blockDefId === 'NATURE-02') {
    bottomSockets.push({
      id: 'socket_center',
      role: 'socket',
      localGridPosition: { column: 0.5, row: 0.5, level: 0 },
      localOffset: [1.0, 1.0, 0],
      facing: [0, 0, -1],
      connectorType: 'standard_stud',
      diameter: 0.35,
      depthOrHeight: 0.15,
      compatibleWith: ['standard_stud']
    });
  // Fallback for general unmapped pieces
  } else {
    const dims = getBlock3DDimensions(blockDefId);
    for (let x = 0; x < dims.w; x++) {
      for (let y = 0; y < dims.d; y++) {
        bottomSockets.push(createCustomPoint(`socket_${x}_${y}`, 'socket', x, y, 0));
        topStuds.push(createCustomPoint(`stud_${x}_${y}`, 'stud', x, y, dims.h));
      }
    }
    if (blockDefId === CANOPY_ID) {
      // En el medio encaja un tronco de 1x1, y arriba lo que se ponga sobre el árbol
      const middle = { column: 0.5, row: 0.5 };
      bottomSockets.push({ ...bottomSockets[0], id: 'socket_center', localGridPosition: { ...middle, level: 0 }, localOffset: [1, 1, 0] });
      topStuds.push({ ...topStuds[0], id: 'stud_center', localGridPosition: { ...middle, level: dims.h }, localOffset: [1, 1, dims.h] });
    }
  }

  return {
    topStuds,
    bottomSockets,
    sideConnectors,
    axleMounts,
    supportSurfaces: bottomSockets.map(s => ({
      id: `surf_${s.id}`,
      localGridPosition: s.localGridPosition,
      localOffset: s.localOffset,
      facing: [0, 0, -1] as [number, number, number],
      width: 1,
      depth: 1
    }))
  };
}

/**
 * Centro horizontal de una pieza, medido igual que en el renderer. A 90° el ancho y el
 * fondo se intercambian, así que usar las medidas sin girar desplaza todos sus conectores.
 * Las piezas inclinadas conservan el cálculo histórico.
 */
function getCenterOffset(
  w: number, d: number, h: number, rotation = 0, rotationX = 0, rotationY = 0
): { cx: number; cy: number } {
  if (rotationX % 360 !== 0 || rotationY % 360 !== 0) return { cx: w / 2, cy: d / 2 };
  const { rw, rd } = getRotated3DDimensions(w, d, h, rotation);
  return { cx: rw / 2, cy: rd / 2 };
}

/**
 * Helper to check if two blocks touch/overlap horizontally (along X or Y) and their Z boundaries overlap.
 */
export function checkHorizontalTouch(
  blockA: BlockInstance,
  blockB: BlockInstance
): boolean {
  const dimsA = getBlock3DDimensions(blockA.blockDefinitionId);
  const dimsB = getBlock3DDimensions(blockB.blockDefinitionId);

  // Rotate dimensions
  const rotA = blockA.rotation || 0;
  const rwA = rotA === 90 || rotA === 270 ? dimsA.d : dimsA.w;
  const rdA = rotA === 90 || rotA === 270 ? dimsA.w : dimsA.d;

  const rotB = blockB.rotation || 0;
  const rwB = rotB === 90 || rotB === 270 ? dimsB.d : dimsB.w;
  const rdB = rotB === 90 || rotB === 270 ? dimsB.w : dimsB.d;

  const minZA = blockA.z || 0;
  const maxZA = minZA + dimsA.h;
  const minZB = blockB.z || 0;
  const maxZB = minZB + dimsB.h;

  // Z overlap
  const zOverlap = Math.max(minZA, minZB) < Math.min(maxZA, maxZB);
  if (!zOverlap) return false;

  const minXA = blockA.x;
  const maxXA = minXA + rwA;
  const minXB = blockB.x;
  const maxXB = minXB + rwB;

  const minYA = blockA.y;
  const maxYA = minYA + rdA;
  const minYB = blockB.y;
  const maxYB = minYB + rdB;

  // Touch along X (A on left, B on right OR B on left, A on right)
  const xTouch = (maxXA === minXB || maxXB === minXA) && (Math.max(minYA, minYB) < Math.min(maxYA, maxYB));

  // Touch along Y (A in front, B in back OR B in front, A in back)
  const yTouch = (maxYA === minYB || maxYB === minYA) && (Math.max(minXA, minXB) < Math.min(maxXA, maxXB));

  return xTouch || yTouch;
}

/**
 * Validates whether a specific block is physically supported by either the table baseplate,
 * a matching physical connection from supporting blocks underneath, or a horizontal touch/adjacency.
 */
export function validatePhysicalConnection(
  targetBlock: BlockInstance,
  allBlocks: BlockInstance[]
): ConnectionValidationResult {
  // 1. Connected to ground table baseplate directly (level 0)
  if ((targetBlock.z || 0) === 0) {
    return { success: true, message: 'Connected to baseplate' };
  }

  const targetDef = getBlockDefinitionById(targetBlock.blockDefinitionId);
  if (!targetDef) {
    return { success: false, message: `Block definition not found for ${targetBlock.blockDefinitionId}` };
  }

  const targetMap = getOrbiConnectorMapForBlock(targetBlock.blockDefinitionId);
  if (!targetMap || targetMap.bottomSockets.length === 0) {
    return { success: false, message: 'Block has no bottom sockets to connect with' };
  }

  const targetDims = getBlock3DDimensions(targetBlock.blockDefinitionId);
  const tw = targetDims.w;
  const td = targetDims.d;
  const th = targetDims.h;

  // 2. Identify blocks directly underneath (at z = targetBlock.z - underneath.h)
  const blocksUnderneath = allBlocks.filter(b => {
    if (b.instanceId === targetBlock.instanceId) return false;
    const bDims = getBlock3DDimensions(b.blockDefinitionId);
    return (b.z || 0) + bDims.h === (targetBlock.z || 0);
  });

  // If there are no blocks at all underneath, check if we have side horizontal connection support (wings, stabilizers, propellers)
  const specialAviationOrMechanisms =
    targetDef.category === 'aviation' ||
    targetDef.category === 'mechanisms' ||
    targetDef.category === 'vehicles' ||
    targetDef.tags?.includes('aviation') ||
    ['avi-04-wing-straight', 'avi-05-wing-curved', 'avi-06-vertical-tail', 'avi-07-propeller-front', 'block_1x2', 'block_1x1', 'block_2x2'].includes(targetBlock.blockDefinitionId);

  if (blocksUnderneath.length === 0) {
    if (specialAviationOrMechanisms) {
      // Check horizontal adjacent support
      const adjacentSupport = allBlocks.some(b => b.instanceId !== targetBlock.instanceId && checkHorizontalTouch(targetBlock, b));
      if (adjacentSupport) {
        // Log in registry if in diagnostic/active mode
        const isDiag = (window as any).connectorDrivenPlacementEnabled !== 'false';
        if (isDiag) {
          const touchingBlock = allBlocks.find(b => b.instanceId !== targetBlock.instanceId && checkHorizontalTouch(targetBlock, b));
          if (touchingBlock) {
            horizontalBypassRegistry.push({
              targetBlockId: targetBlock.instanceId,
              supportingBlockId: touchingBlock.instanceId,
              timestamp: Date.now()
            });
            // Mark block as legacy-unverified
            (targetBlock as any).legacyUnverified = true;
          }
        }

        // If in active mode, simple proximity lateral connection is rejected; must have a real connector match!
        if ((window as any).connectorDrivenPlacementEnabled === 'true') {
          const solverRes = resolveConnectorDrivenPlacement({
            movingPieceDefinition: targetDef,
            movingTransform: {
              x: targetBlock.x,
              y: targetBlock.y,
              z: targetBlock.z || 0,
              rotation: targetBlock.rotation,
              rotationX: targetBlock.rotationX || 0,
              rotationY: targetBlock.rotationY || 0,
              mirrored: targetBlock.mirrored
            } as any,
            nearbyPlacedPieces: allBlocks.filter(b => b.instanceId !== targetBlock.instanceId)
          });
          if (solverRes.valid && solverRes.reason === "PIECE_CONNECTION") {
            return { success: true, message: 'Physically supported via lateral connector connection', connectedPoints: [] };
          }
          return { success: false, message: 'Floating piece: Lateral connection requires compatible connectors' };
        }

        return { success: true, message: 'Physically supported via horizontal side connection' };
      }
    }
    return { success: false, message: 'Floating piece: No supporting block found directly underneath' };
  }

  // 3. Compute absolute 3D position of all target's bottom sockets
  const targetCenter = getCenterOffset(tw, td, th, targetBlock.rotation, targetBlock.rotationX, targetBlock.rotationY);
  const absSockets = targetMap.bottomSockets.map(socket => {
    const rx = targetBlock.rotationX || 0;
    const ry = targetBlock.rotationY || 0;
    const rz = targetBlock.rotation || 0;
    const mirrored = targetBlock.mirrored || false;

    let lx = (socket.localOffset ? socket.localOffset[0] : (socket.localGridPosition.column + 0.5)) - tw / 2;
    let ly = (socket.localOffset ? socket.localOffset[1] : (socket.localGridPosition.row + 0.5)) - td / 2;
    let lz = (socket.localOffset ? socket.localOffset[2] : socket.localGridPosition.level);

    if (mirrored) lx = -lx;

    const radZ = (rz * Math.PI) / 180;
    const cosZ = Math.cos(radZ);
    const sinZ = Math.sin(radZ);

    const rotX = lx * cosZ - ly * sinZ;
    const rotY = lx * sinZ + ly * cosZ;

    return {
      socket,
      absX: (targetBlock.x + targetCenter.cx) + rotX,
      absY: (targetBlock.y + targetCenter.cy) + rotY,
      absZ: (targetBlock.z || 0) + lz
    };
  });

  const connectedPoints: { socketId: string; studId: string }[] = [];

  // 4. Match bottom sockets with top studs of underlying blocks
  for (const socketInfo of absSockets) {
    for (const b of blocksUnderneath) {
      const bMap = getOrbiConnectorMapForBlock(b.blockDefinitionId);
      if (!bMap) continue;

      const bDims = getBlock3DDimensions(b.blockDefinitionId);
      const bw = bDims.w;
      const bd = bDims.d;
      const bCenter = getCenterOffset(bw, bd, bDims.h, b.rotation, b.rotationX, b.rotationY);

      const absStuds = bMap.topStuds.map(stud => {
        const rx = b.rotationX || 0;
        const ry = b.rotationY || 0;
        const rz = b.rotation || 0;
        const mirrored = b.mirrored || false;

        let lx = (stud.localOffset ? stud.localOffset[0] : (stud.localGridPosition.column + 0.5)) - bw / 2;
        let ly = (stud.localOffset ? stud.localOffset[1] : (stud.localGridPosition.row + 0.5)) - bd / 2;
        let lz = (stud.localOffset ? stud.localOffset[2] : stud.localGridPosition.level);

        if (mirrored) lx = -lx;

        const radZ = (rz * Math.PI) / 180;
        const cosZ = Math.cos(radZ);
        const sinZ = Math.sin(radZ);

        const rotX = lx * cosZ - ly * sinZ;
        const rotY = lx * sinZ + ly * cosZ;

        return {
          stud,
          absX: (b.x + bCenter.cx) + rotX,
          absY: (b.y + bCenter.cy) + rotY,
          absZ: (b.z || 0) + lz
        };
      });

      for (const studInfo of absStuds) {
        const xDiff = Math.abs(socketInfo.absX - studInfo.absX);
        const yDiff = Math.abs(socketInfo.absY - studInfo.absY);
        const zDiff = Math.abs(socketInfo.absZ - studInfo.absZ);

        if (xDiff < 0.1 && yDiff < 0.1 && zDiff < 0.1) {
          const isCompatible =
            socketInfo.socket.connectorType === studInfo.stud.connectorType ||
            socketInfo.socket.compatibleWith.includes(studInfo.stud.connectorType) ||
            studInfo.stud.compatibleWith.includes(socketInfo.socket.connectorType);

          if (isCompatible) {
            connectedPoints.push({
              socketId: socketInfo.socket.id,
              studId: studInfo.stud.id
            });
          }
        }
      }
    }
  }

  if (connectedPoints.length > 0) {
    return {
      success: true,
      message: `Physically supported via ${connectedPoints.length} certified connector(s)`,
      connectedPoints
    };
  }

  // As a secondary fallback for special side-mounted pieces
  if (specialAviationOrMechanisms) {
    const adjacentSupport = allBlocks.some(b => b.instanceId !== targetBlock.instanceId && checkHorizontalTouch(targetBlock, b));
    if (adjacentSupport) {
      // Log horizontal bypass in diagnostic mode
      const isDiag = (window as any).connectorDrivenPlacementEnabled !== 'false';
      if (isDiag) {
        const touchingBlock = allBlocks.find(b => b.instanceId !== targetBlock.instanceId && checkHorizontalTouch(targetBlock, b));
        if (touchingBlock) {
          horizontalBypassRegistry.push({
            targetBlockId: targetBlock.instanceId,
            supportingBlockId: touchingBlock.instanceId,
            timestamp: Date.now()
          });
          (targetBlock as any).legacyUnverified = true;
        }
      }

      // If active mode, require real connector!
      if ((window as any).connectorDrivenPlacementEnabled === 'true') {
        const solverRes = resolveConnectorDrivenPlacement({
          movingPieceDefinition: targetDef,
          movingTransform: {
            x: targetBlock.x,
            y: targetBlock.y,
            z: targetBlock.z || 0,
            rotation: targetBlock.rotation,
            rotationX: targetBlock.rotationX || 0,
            rotationY: targetBlock.rotationY || 0,
            mirrored: targetBlock.mirrored
          } as any,
          nearbyPlacedPieces: allBlocks.filter(b => b.instanceId !== targetBlock.instanceId)
        });
        if (solverRes.valid && solverRes.reason === "PIECE_CONNECTION") {
          return { success: true, message: 'Physically supported via lateral connector connection', connectedPoints: [] };
        }
        return { success: false, message: 'Floating piece: Lateral connection requires compatible connectors' };
      }

      return { success: true, message: 'Physically supported via horizontal side connection' };
    }
  }

  return {
    success: false,
    message: 'Floating piece: Connector mismatch or physical alignment is invalid (studs do not align)'
  };
}

export interface PieceTransform {
  x: number;
  y: number;
  z: number;
  rotation: number;
  rotationX?: number;
  rotationY?: number;
}

export type ConnectorDrivenPlacementReason =
  | "BOARD_CONNECTION"
  | "PIECE_CONNECTION"
  | "NO_COMPATIBLE_CONNECTOR"
  | "POSITION_MISMATCH"
  | "ORIENTATION_MISMATCH"
  | "SOLID_COLLISION"
  | "UNSUPPORTED";

export interface ConnectorDrivenPlacementResult {
  valid: boolean;
  snappedTransform: PieceTransform;
  parentPieceInstanceId?: string;
  parentConnectorId?: string;
  childConnectorId?: string;
  supportHeight: number;
  reason: ConnectorDrivenPlacementReason;
}

export function rotateVector3D(v: [number, number, number], rx: number, ry: number, rz: number): [number, number, number] {
  let [x, y, z] = v;
  const normRx = ((rx % 360) + 360) % 360;
  const normRy = ((ry % 360) + 360) % 360;
  const normRz = ((rz % 360) + 360) % 360;

  // Rotate around X (y, z)
  if (normRx === 90) {
    const temp = y;
    y = -z;
    z = temp;
  } else if (normRx === 180) {
    y = -y;
    z = -z;
  } else if (normRx === 270) {
    const temp = y;
    y = z;
    z = -temp;
  }

  // Rotate around Y (x, z)
  if (normRy === 90) {
    const temp = x;
    x = z;
    z = -temp;
  } else if (normRy === 180) {
    x = -x;
    z = -z;
  } else if (normRy === 270) {
    const temp = x;
    x = -z;
    z = temp;
  }

  // Rotate around Z (x, y)
  if (normRz === 90) {
    const temp = x;
    x = -y;
    y = temp;
  } else if (normRz === 180) {
    x = -x;
    y = -y;
  } else if (normRz === 270) {
    const temp = x;
    x = y;
    y = -temp;
  }

  return [x, y, z];
}

export function areConnectorsCompatible(c1: OrbiConnectorPoint, c2: OrbiConnectorPoint): boolean {
  const type1 = c1.connectorType;
  const type2 = c2.connectorType;
  if (type1 !== type2 && !c1.compatibleWith?.includes(type2) && !c2.compatibleWith?.includes(type1)) {
    return false;
  }
  
  if (c1.role === 'stud' && c2.role === 'socket') return true;
  if (c1.role === 'socket' && c2.role === 'stud') return true;
  
  if (c1.role === 'axle' && c2.role === 'socket') return true;
  if (c1.role === 'socket' && c2.role === 'axle') return true;
  if (c1.role === 'axle' && c2.role === 'stud') return true;
  if (c1.role === 'stud' && c2.role === 'axle') return true;

  // Generic roles (symmetric coupling / wing mounts)
  if (type1 === 'wing_mount' && type2 === 'wing_mount') {
    return (c1.role === 'stud' && c2.role === 'socket') || (c1.role === 'socket' && c2.role === 'stud');
  }

  if (c1.role === c2.role && c1.role === 'coupling') return true;

  return false;
}

export function computeCanonicalPieceOrigin({
  blockDefinitionId,
  x,
  y,
  z,
  rotation = 0,
  rotationX = 0,
  rotationY = 0,
  mirrored = false
}: {
  blockDefinitionId: string;
  x: number;
  y: number;
  z: number;
  rotation?: number;
  rotationX?: number;
  rotationY?: number;
  mirrored?: boolean;
}): { x: number; y: number; z: number } {
  const def = getBlockDefinitionById(blockDefinitionId);
  if (!def) return { x, y, z };

  const w = def.dimensions.width;
  const d = def.dimensions.depth;

  const profile = getPlacementProfile(blockDefinitionId, rotation, rotationX, rotationY);
  const rw = profile.boundingExtents.max.x;
  const rd = profile.boundingExtents.max.y;

  const map = getOrbiConnectorMapForBlock(blockDefinitionId);
  if (!map || map.bottomSockets.length === 0) {
    return { x: Math.round(x), y: Math.round(y), z };
  }

  const anchorSocket = map.bottomSockets[0];
  let lx = (anchorSocket.localOffset ? anchorSocket.localOffset[0] : (anchorSocket.localGridPosition.column + 0.5)) - w / 2;
  let ly = (anchorSocket.localOffset ? anchorSocket.localOffset[1] : (anchorSocket.localGridPosition.row + 0.5)) - d / 2;

  if (mirrored) lx = -lx;

  const radZ = (rotation * Math.PI) / 180;
  const cosZ = Math.cos(radZ);
  const sinZ = Math.sin(radZ);

  const rotX = lx * cosZ - ly * sinZ;
  const rotY = lx * sinZ + ly * cosZ;

  const candidateCenterX = x + rw / 2;
  const candidateCenterY = y + rd / 2;

  const candidateSocketX = candidateCenterX + rotX;
  const candidateSocketY = candidateCenterY + rotY;

  const snappedSocketX = Math.round(candidateSocketX - 0.5) + 0.5;
  const snappedSocketY = Math.round(candidateSocketY - 0.5) + 0.5;

  const snappedCenterX = snappedSocketX - rotX;
  const snappedCenterY = snappedSocketY - rotY;

  const snappedX = snappedCenterX - rw / 2;
  const snappedY = snappedCenterY - rd / 2;

  const cleanEps = (v: number) => (Math.abs(v) < 1e-9 ? 0 : (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v));

  return {
    x: cleanEps(snappedX),
    y: cleanEps(snappedY),
    z
  };
}

export function getSnappedPiecePosition(
  mc: OrbiConnectorPoint,
  pc_world: { cx: number; cy: number; cz: number; worldFacing: [number, number, number] },
  w_m: number, d_m: number, h_m: number,
  rx_m: number, ry_m: number, rz_m: number,
  mirrored_m: boolean
): { x: number; y: number; z: number } {
  let worldFacing_m = rotateVector3D(mc.facing, rx_m, ry_m, rz_m);
  if (mirrored_m) {
    worldFacing_m[0] = -worldFacing_m[0];
  }

  const isPlug = (mc.role === 'stud' && pc_world.worldFacing[2] === -1) || (mc.role === 'socket' && pc_world.worldFacing[2] === 1);

  if (mc.localOffset) {
    const lx = (mirrored_m ? (w_m - mc.localOffset[0]) : mc.localOffset[0]) - w_m / 2;
    const ly = mc.localOffset[1] - d_m / 2;
    const lz = mc.localOffset[2];

    const radZ = (rz_m * Math.PI) / 180;
    const cosZ = Math.cos(radZ);
    const sinZ = Math.sin(radZ);

    const rotX = lx * cosZ - ly * sinZ;
    const rotY = lx * sinZ + ly * cosZ;

    const targetCX = isPlug ? pc_world.cx : pc_world.cx - Math.round(worldFacing_m[0]);
    const targetCY = isPlug ? pc_world.cy : pc_world.cy - Math.round(worldFacing_m[1]);
    const targetCZ = isPlug ? pc_world.cz : pc_world.cz - Math.round(worldFacing_m[2]);

    const movingCenterX = targetCX - rotX;
    const movingCenterY = targetCY - rotY;
    const movingCenterZ = targetCZ - lz;

    const { cx, cy } = getCenterOffset(w_m, d_m, h_m, rz_m, rx_m, ry_m);
    return {
      x: movingCenterX - cx,
      y: movingCenterY - cy,
      z: movingCenterZ
    };
  }

  const col = mirrored_m ? (w_m - 1 - mc.localGridPosition.column) : mc.localGridPosition.column;
  const rotatedCell = rotateCell3D(col, mc.localGridPosition.row, mc.localGridPosition.level, w_m, d_m, h_m, rx_m, ry_m, rz_m);
  
  if (isPlug) {
    return {
      x: pc_world.cx - rotatedCell.x,
      y: pc_world.cy - rotatedCell.y,
      z: pc_world.cz - rotatedCell.z
    };
  } else {
    return {
      x: pc_world.cx - Math.round(worldFacing_m[0]) - rotatedCell.x,
      y: pc_world.cy - Math.round(worldFacing_m[1]) - rotatedCell.y,
      z: pc_world.cz - Math.round(worldFacing_m[2]) - rotatedCell.z
    };
  }
}

export function getAllConnectorsForBlock(blockDefId: string): OrbiConnectorPoint[] {
  const map = getOrbiConnectorMapForBlock(blockDefId);
  const list: OrbiConnectorPoint[] = [];
  if (map.topStuds) list.push(...map.topStuds);
  if (map.bottomSockets) list.push(...map.bottomSockets);
  if (map.sideConnectors) list.push(...map.sideConnectors);
  if (map.axleMounts) list.push(...map.axleMounts);
  if (map.hingeMounts) list.push(...map.hingeMounts);
  if (map.couplingPoints) list.push(...map.couplingPoints);
  return list;
}

export function resolveConnectorDrivenPlacement({
  movingPieceDefinition,
  movingTransform,
  nearbyPlacedPieces,
  boardConnectorMap,
  connectorSpec,
  gridWidth = 24,
  gridDepth = 16,
  maxHorizontalSnap = Infinity
}: {
  movingPieceDefinition: any;
  movingTransform: PieceTransform;
  nearbyPlacedPieces: BlockInstance[];
  boardConnectorMap?: any;
  connectorSpec?: any;
  /** Tamaño real de la mesa activa. */
  gridWidth?: number;
  gridDepth?: number;
  /** Distancia horizontal máxima a la que un conector puede atraer la pieza. */
  maxHorizontalSnap?: number;
}): ConnectorDrivenPlacementResult {
  const movingDefId = movingPieceDefinition.id;
  const w_m = movingPieceDefinition.dimensions.width;
  const d_m = movingPieceDefinition.dimensions.depth;
  const h_m = movingPieceDefinition.dimensions.height;
  const rx_m = movingTransform.rotationX || 0;
  const ry_m = movingTransform.rotationY || 0;
  const rz_m = movingTransform.rotation || 0;
  const mirrored_m = (movingTransform as any).mirrored || false;

  const drag_x = movingTransform.x;
  const drag_y = movingTransform.y;
  const drag_z = movingTransform.z;

  const movingConnectors = getAllConnectorsForBlock(movingDefId);

  if (movingConnectors.length === 0) {
    return {
      valid: true,
      snappedTransform: movingTransform,
      supportHeight: drag_z,
      reason: "BOARD_CONNECTION"
    };
  }

  // Generate virtual board connectors
  const boardConnectors: { cx: number; cy: number; cz: number; worldFacing: [number, number, number]; id: string; role: 'stud' | 'socket'; connectorType: string }[] = [];
  const windowSize = 10;
  const startX = Math.max(0, Math.floor(drag_x) - windowSize);
  const endX = Math.min(gridWidth, Math.ceil(drag_x) + windowSize);
  const startY = Math.max(0, Math.floor(drag_y) - windowSize);
  const endY = Math.min(gridDepth, Math.ceil(drag_y) + windowSize);

  for (let bx = startX; bx < endX; bx++) {
    for (let by = startY; by < endY; by++) {
      boardConnectors.push({
        cx: bx + 0.5,
        cy: by + 0.5,
        cz: 0,
        worldFacing: [0, 0, 1],
        id: `board_stud_${bx}_${by}`,
        role: 'stud',
        connectorType: 'standard_stud'
      });
    }
  }

  // Gather placed piece connectors in world coordinates
  const placedWorldConnectors: {
    pieceInstanceId: string;
    connector: OrbiConnectorPoint;
    cx: number;
    cy: number;
    cz: number;
    worldFacing: [number, number, number];
  }[] = [];

  for (const p of nearbyPlacedPieces) {
    const pMap = getOrbiConnectorMapForBlock(p.blockDefinitionId);
    const pDef = getBlockDefinitionById(p.blockDefinitionId);
    if (!pMap || !pDef) continue;
    
    const pw = pDef.dimensions.width;
    const pd = pDef.dimensions.depth;
    const ph = pDef.dimensions.height;
    
    const pConnectors = [
      ...pMap.topStuds,
      ...pMap.bottomSockets,
      ...(pMap.sideConnectors || []),
      ...(pMap.axleMounts || []),
      ...(pMap.hingeMounts || []),
      ...(pMap.couplingPoints || [])
    ];

    for (const pc of pConnectors) {
      const rx = p.rotationX || 0;
      const ry = p.rotationY || 0;
      const rz = p.rotation || 0;
      const mirrored = p.mirrored || false;

      let localX = (pc.localOffset ? pc.localOffset[0] : (pc.localGridPosition.column + 0.5)) - pw / 2;
      let localY = (pc.localOffset ? pc.localOffset[1] : (pc.localGridPosition.row + 0.5)) - pd / 2;
      let localZ = (pc.localOffset ? pc.localOffset[2] : pc.localGridPosition.level);

      if (mirrored) localX = -localX;

      const radZ = (rz * Math.PI) / 180;
      const cosZ = Math.cos(radZ);
      const sinZ = Math.sin(radZ);

      const rotX = localX * cosZ - localY * sinZ;
      const rotY = localX * sinZ + localY * cosZ;

      const pCenter = getCenterOffset(pw, pd, ph, rz, rx, ry);
      const pcWorldCX = (p.x + pCenter.cx) + rotX;
      const pcWorldCY = (p.y + pCenter.cy) + rotY;
      const pcWorldCZ = (p.z || 0) + localZ;

      let worldFacing = rotateVector3D(pc.facing, rx, ry, rz);
      if (mirrored) worldFacing[0] = -worldFacing[0];

      placedWorldConnectors.push({
        pieceInstanceId: p.instanceId,
        connector: pc,
        cx: pcWorldCX,
        cy: pcWorldCY,
        cz: pcWorldCZ,
        worldFacing
      });
    }
  }

  // Find all possible snaps
  const candidates: {
    snappedTransform: PieceTransform;
    parentPieceInstanceId?: string;
    parentConnectorId?: string;
    childConnectorId?: string;
    distance: number;
    horizontal: number;
    reason: ConnectorDrivenPlacementReason;
  }[] = [];

  // 1. Try snapping to board/table studs first
  for (const mc of movingConnectors) {
    if (mc.role !== 'socket') continue;

    for (const bc of boardConnectors) {
      if (!areConnectorsCompatible(mc, bc as any)) continue;

      let worldFacing_m = rotateVector3D(mc.facing, rx_m, ry_m, rz_m);
      if (mirrored_m) {
        worldFacing_m[0] = -worldFacing_m[0];
      }
      const dot = worldFacing_m[0] * bc.worldFacing[0] + worldFacing_m[1] * bc.worldFacing[1] + worldFacing_m[2] * bc.worldFacing[2];
      if (dot > -0.9) continue;

      const snapPos = getSnappedPiecePosition(
        mc,
        bc as any,
        w_m, d_m, h_m,
        rx_m, ry_m, rz_m,
        mirrored_m
      );

      const dx = snapPos.x - drag_x;
      const dy = snapPos.y - drag_y;
      const dz = snapPos.z - drag_z;
      const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
      const horizontal = Math.hypot(dx, dy);
      if (horizontal > maxHorizontalSnap) continue;

      candidates.push({
        snappedTransform: {
          x: snapPos.x,
          y: snapPos.y,
          z: snapPos.z,
          rotation: rz_m,
          rotationX: rx_m,
          rotationY: ry_m
        },
        parentPieceInstanceId: 'board',
        parentConnectorId: bc.id,
        childConnectorId: mc.id,
        distance: dist,
        horizontal,
        reason: "BOARD_CONNECTION"
      });
    }
  }

  // 2. Try snapping to other placed piece connectors
  for (const mc of movingConnectors) {
    for (const pcw of placedWorldConnectors) {
      if (!areConnectorsCompatible(mc, pcw.connector)) continue;

      let worldFacing_m = rotateVector3D(mc.facing, rx_m, ry_m, rz_m);
      if (mirrored_m) {
        worldFacing_m[0] = -worldFacing_m[0];
      }
      const dot = worldFacing_m[0] * pcw.worldFacing[0] + worldFacing_m[1] * pcw.worldFacing[1] + worldFacing_m[2] * pcw.worldFacing[2];
      if (dot > -0.9) continue;

      const snapPos = getSnappedPiecePosition(
        mc,
        pcw,
        w_m, d_m, h_m,
        rx_m, ry_m, rz_m,
        mirrored_m
      );

      const dx = snapPos.x - drag_x;
      const dy = snapPos.y - drag_y;
      const dz = snapPos.z - drag_z;
      const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
      const horizontal = Math.hypot(dx, dy);
      if (horizontal > maxHorizontalSnap) continue;

      candidates.push({
        snappedTransform: {
          x: snapPos.x,
          y: snapPos.y,
          z: snapPos.z,
          rotation: rz_m,
          rotationX: rx_m,
          rotationY: ry_m
        },
        parentPieceInstanceId: pcw.pieceInstanceId,
        parentConnectorId: pcw.connector.id,
        childConnectorId: mc.id,
        distance: dist,
        horizontal,
        reason: "PIECE_CONNECTION"
      });
    }
  }

  // Comprobar si un encaje cabe es lo más costoso: se ordena primero y se valida en ese
  // orden, deteniéndose en el primero que sirve. El resultado es el mismo que validarlos todos.
  const fits = (c: { snappedTransform: PieceTransform }) => isPlacementValid3D(
    '', movingDefId,
    c.snappedTransform.x, c.snappedTransform.y, c.snappedTransform.z,
    rz_m, nearbyPlacedPieces,
    rx_m, ry_m,
    gridWidth, gridDepth
  );

  // Un conector de otra pieza gana a la mesa solo si está prácticamente donde el niño
  // apunta. Las piezas que no encajan en la mesa (ruedas) conservan el imán largo.
  const nearestBoard = candidates
    .filter(c => c.reason === "BOARD_CONNECTION")
    .sort((a, b) => a.horizontal - b.horizontal)
    .find(fits)?.horizontal ?? Infinity;
  const isPreferred = (c: { reason: string; horizontal: number }) =>
    c.reason === "PIECE_CONNECTION" && c.horizontal <= nearestBoard + 1;
  candidates.sort((a, b) =>
    Number(isPreferred(b)) - Number(isPreferred(a)) || a.distance - b.distance
  );
  const best = candidates.find(fits);

  if (best) {
    if (best.distance < 8.0) {
      return {
        valid: true,
        snappedTransform: best.snappedTransform,
        parentPieceInstanceId: best.parentPieceInstanceId,
        parentConnectorId: best.parentConnectorId,
        childConnectorId: best.childConnectorId,
        supportHeight: best.snappedTransform.z,
        reason: best.reason
      };
    }
  }

  if (drag_z === 0) {
    const isBaseValid = isPlacementValid3D('', movingDefId, drag_x, drag_y, 0, rz_m, nearbyPlacedPieces, rx_m, ry_m, gridWidth, gridDepth);
    if (isBaseValid) {
      return {
        valid: true,
        snappedTransform: movingTransform,
        supportHeight: 0,
        reason: "BOARD_CONNECTION"
      };
    }
  }

  return {
    valid: false,
    snappedTransform: movingTransform,
    supportHeight: drag_z,
    reason: "NO_COMPATIBLE_CONNECTOR"
  };
}

/**
 * Validates the physical realizability of an entire assembly or list of blocks using propagation (reachability).
 * Returns true if all blocks are connected to the baseplate directly or indirectly through valid connections.
 */
export function validatePhysicalAssemblyIntegrity(blocks: BlockInstance[]): {
  success: boolean;
  invalidBlocks: { instanceId: string; message: string }[];
} {
  const invalidBlocks: { instanceId: string; message: string }[] = [];

  // Implement propagation reachability check
  const supportedIds = new Set<string>();

  // Initialize with blocks directly on baseplate
  blocks.forEach(b => {
    if ((b.z || 0) === 0) {
      supportedIds.add(b.instanceId);
    }
  });

  // Iteratively propagate support
  let added = true;
  while (added) {
    added = false;
    for (const b of blocks) {
      if (supportedIds.has(b.instanceId)) continue;

      // Check vertical support from already supported blocks
      const res = validatePhysicalConnection(b, blocks);
      if (res.success) {
        // If it was vertical support, check if the underlying supports are in supportedIds
        const bDims = getBlock3DDimensions(b.blockDefinitionId);
        const underlying = blocks.filter(und => (und.z || 0) + getBlock3DDimensions(und.blockDefinitionId).h === (b.z || 0));
        
        // It is supported if it is on the baseplate (already handled) or if any touching underlying block or adjacent touch is supported
        const hasSupportedUnderlying = underlying.some(u => supportedIds.has(u.instanceId));
        const hasSupportedAdjacent = blocks.some(adj => adj.instanceId !== b.instanceId && checkHorizontalTouch(b, adj) && supportedIds.has(adj.instanceId));

        if (hasSupportedUnderlying || hasSupportedAdjacent) {
          supportedIds.add(b.instanceId);
          added = true;
        }
      }
    }
  }

  // Any block not reachable is marked as invalid
  blocks.forEach(b => {
    if (!supportedIds.has(b.instanceId)) {
      const res = validatePhysicalConnection(b, blocks);
      invalidBlocks.push({
        instanceId: b.instanceId,
        message: res.success ? 'Floating piece: Supporting structures are themselves floating or unsupported' : res.message
      });
    }
  });

  return {
    success: invalidBlocks.length === 0,
    invalidBlocks
  };
}

/**
 * Helper to generate a connector point.
 */
function createPoint(
  id: string,
  role: 'stud' | 'socket',
  col: number,
  row: number,
  level: number
): OrbiConnectorPoint {
  return {
    id,
    role,
    localGridPosition: { column: col, row: row, level },
    localOffset: [col + 0.5, row + 0.5, level],
    facing: role === 'stud' ? [0, 0, 1] : [0, 0, -1],
    connectorType: 'standard_stud',
    diameter: 0.35,
    depthOrHeight: 0.15,
    compatibleWith: ['standard_stud']
  };
}
