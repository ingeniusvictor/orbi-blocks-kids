/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockDefinition, BlockInstance, TableFootprintDefinition, TableFootprintKind, TableCell } from '../../../types';
import { getBlockDefinitionById } from '../../../data/blockCatalog';
import { isBlockCityCellActiveViaChunk } from '../worlds/blockCity/blockCityRegistry';
import { isEnergyWorld, isEnergyWorldCellActive } from '../worlds/energyWorlds/energyWorldRegistry';
import { isWholeWorld, WORLD_COLUMNS, WORLD_ROWS } from '../../wholeWorld/wholeWorld';
import { isHydroPilotCellActive } from '../worlds/energyWorlds/hydroPilotWorld';
import { PieceTransform, resolveConnectorDrivenPlacement, computeCanonicalPieceOrigin } from './physicalValidator';
import { fitOnTrunk, isCenteredCanopy, isOnTrunk, stepOnGrid } from './trunkFit';
import { stepRotationAngle } from './rotationPolicy';
import {
  convexPolygonsOverlap,
  getRotatedExtents,
  getYawedRect,
  isFreeYaw,
  isRightAngle,
  Point2D,
  rotateUnitCell
} from './pieceTransform';

export const GRID_SIZE_3D = 12; // 12x12 square building board

export interface Block3DDimensions {
  w: number; // width along X
  d: number; // depth along Y (originally heightUnits in 2D)
  h: number; // vertical height along Z
}

export interface PlacementProfile {
  footprintBase: { x: number; y: number }[];
  occupiedCells: { x: number; y: number; z: number }[]; // relative to block's (x, y, z)
  supportCells: { x: number; y: number; z: number }[]; // relative to block's (x, y, z)
  topAttachCells: { x: number; y: number; z: number }[]; // relative to block's (x, y, z)
  snapOrigin: { x: number; y: number; z: number };
  visualOffset: { x: number; y: number; z: number };
  collisionShape: 'box' | 'wedge' | 'arch' | 'cylinder' | 'custom';
  dimensions: { w: number; d: number; h: number };
  boundingExtents: {
    min: { x: number; y: number; z: number };
    max: { x: number; y: number; z: number };
  };
  allowedRotations: number[];
  /** Giro plano no múltiplo de 90°: la huella real es `footprintRects` girada este ángulo. */
  freeYaw?: number;
  footprintRects: { x: number; y: number; w: number; d: number }[];
}

/**
 * Returns the intrinsic 3D size of a block definition.
 */
export function getBlock3DDimensions(defId: string): Block3DDimensions {
  const def = getBlockDefinitionById(defId);
  if (def && def.dimensions) {
    return {
      w: def.dimensions.width,
      d: def.dimensions.depth,
      h: def.dimensions.height,
    };
  }
  switch (defId) {
    case 'block_1x1': return { w: 1, d: 1, h: 1 };
    case 'block_1x2': return { w: 2, d: 1, h: 1 };
    case 'block_1x3': return { w: 3, d: 1, h: 1 };
    case 'block_2x2': return { w: 2, d: 2, h: 1 };
    case 'block_alto_1x1': return { w: 1, d: 1, h: 2 };
    case 'block_inclinado_1x2': return { w: 2, d: 1, h: 1 };
    case 'block_arco_2x1': return { w: 2, d: 1, h: 1 };
    case 'block_ventana_2x2': return { w: 2, d: 1, h: 2 };
    case 'block_rueda_1x1': return { w: 1, d: 1, h: 1 };
    case 'block_base_1x4': return { w: 4, d: 1, h: 1 };
    default: return { w: 1, d: 1, h: 1 };
  }
}

/**
 * Calculates rotated horizontal width and depth.
 * At 90/270, width and depth are swapped.
 */
/**
 * Calculates rotated horizontal width and depth, now supporting full 3D rotation.
 */
export function getRotated3DDimensions(
  w: number,
  d: number,
  h: number,
  rotation: number, // Z
  rotationX = 0,
  rotationY = 0
): { rw: number; rd: number; rh: number } {
  if (isRightAngle(rotation) && isRightAngle(rotationX) && isRightAngle(rotationY)) {
    const size = getRotatedExtents(w, d, h, rotation, rotationX, rotationY);
    return { rw: size.w, rd: size.d, rh: size.h };
  }
  // Con 45° la pieza conserva el origen de su caja sin girar: es el contrato de los
  // proyectos guardados. La huella real se resuelve en check3DCellOverlap.
  const result = rotateCell3D(0, 0, 0, w, d, h, rotationX, rotationY, rotation);
  return { rw: result.rw, rd: result.rd, rh: result.rh };
}

/**
 * Rotates a local grid cell offset by 3D rotation angles.
 * Returns the exact rotated integer coordinates of a cell,
 * and the rotated dimensions of the block.
 */
export function rotateCell3D(
  lx: number,
  ly: number,
  lz: number,
  w: number,
  d: number,
  h: number,
  rx: number,
  ry: number,
  rz: number
): { x: number; y: number; z: number; rw: number; rd: number; rh: number } {
  const normRx = ((rx % 360) + 360) % 360;
  const normRy = ((ry % 360) + 360) % 360;
  const normRz = ((rz % 360) + 360) % 360;

  // 1. Start with dimensions and coordinate
  let w1 = w, d1 = d, h1 = h;
  let x1 = lx, y1 = ly, z1 = lz;

  // 2. Rotate around X (affects y and z)
  let w2 = w1, d2 = d1, h2 = h1;
  let x2 = x1, y2 = y1, z2 = z1;
  if (normRx === 90) {
    d2 = h1;
    h2 = d1;
    y2 = z1;
    z2 = d1 - 1 - y1;
  } else if (normRx === 180) {
    d2 = d1;
    h2 = h1;
    y2 = d1 - 1 - y1;
    z2 = h1 - 1 - z1;
  } else if (normRx === 270) {
    d2 = h1;
    h2 = d1;
    y2 = h1 - 1 - z1;
    z2 = y1;
  }

  // 3. Rotate around Y (affects x and z)
  let w3 = w2, d3 = d2, h3 = h2;
  let x3 = x2, y3 = y2, z3 = z2;
  if (normRy === 90) {
    w3 = h2;
    h3 = w2;
    x3 = z2;
    z3 = w2 - 1 - x2;
  } else if (normRy === 180) {
    w3 = w2;
    h3 = h2;
    x3 = w2 - 1 - x2;
    z3 = h2 - 1 - z2;
  } else if (normRy === 270) {
    w3 = h2;
    h3 = w2;
    x3 = h2 - 1 - z2;
    z3 = x2;
  }

  // 4. Rotate around Z (affects x and y)
  let w4 = w3, d4 = d3, h4 = h3;
  let x4 = x3, y4 = y3, z4 = z3;
  if (normRz === 90) {
    w4 = d3;
    d4 = w3;
    x4 = y3;
    y4 = w3 - 1 - x3;
  } else if (normRz === 180) {
    w4 = w3;
    d4 = d3;
    x4 = w3 - 1 - x3;
    y4 = d3 - 1 - y3;
  } else if (normRz === 270) {
    w4 = d3;
    d4 = w3;
    x4 = d3 - 1 - y3;
    y4 = x3;
  }

  return { x: x4, y: y4, z: z4, rw: w4, rd: d4, rh: h4 };
}

/**
 * Rotates a local grid cell offset by a given rotation angle clockwise. (Backwards compatibility helper)
 */
export function rotateCell(
  lx: number,
  ly: number,
  w: number,
  d: number,
  rotation: number
): { rx: number; ry: number } {
  const res = rotateCell3D(lx, ly, 0, w, d, 1, 0, 0, rotation);
  return { rx: res.x, ry: res.y };
}

/**
 * Generates the full PlacementProfile for a block type under a given rotation.
 */
const placementProfiles = new Map<string, PlacementProfile>();

/** El perfil depende solo de la pieza y su giro: se calcula una vez y se comparte (no modificar). */
export function getPlacementProfile(
  defId: string,
  rotation: number,
  rotationX = 0,
  rotationY = 0
): PlacementProfile {
  const key = `${defId}|${rotation}|${rotationX}|${rotationY}`;
  let profile = placementProfiles.get(key);
  if (!profile) {
    profile = buildPlacementProfile(defId, rotation, rotationX, rotationY);
    placementProfiles.set(key, profile);
  }
  return profile;
}

function buildPlacementProfile(
  defId: string,
  rotation: number,
  rotationX: number,
  rotationY: number
): PlacementProfile {
  const dims = getBlock3DDimensions(defId);
  const w = dims.w;
  const d = dims.d;
  const h = dims.h;

  const def = getBlockDefinitionById(defId);
  const template = def?.geometryTemplate || '';

  let collisionShape: 'box' | 'wedge' | 'arch' | 'cylinder' | 'custom' = 'box';
  if (template === 'StraightSlopeTemplate' || template === 'CornerSlopeTemplate' || defId === 'block_inclinado_1x2') {
    collisionShape = 'wedge';
  } else if (template === 'ArchTemplate' || defId === 'block_arco_2x1') {
    collisionShape = 'arch';
  } else if (template === 'WindowFrameTemplate' || template === 'DoorFrameTemplate' || defId === 'block_ventana_2x2') {
    collisionShape = 'custom';
  } else if (template === 'WheelTemplate' || defId === 'block_rueda_1x1') {
    collisionShape = 'cylinder';
  }

  const baseOccupied: { x: number; y: number; z: number }[] = [];
  const baseSupport: { x: number; y: number; z: number }[] = [];
  const baseTopAttach: { x: number; y: number; z: number }[] = [];

  const cannotStackOn =
    template === 'StraightSlopeTemplate' ||
    template === 'CornerSlopeTemplate' ||
    template === 'WheelTemplate' ||
    template === 'RotorTemplate' ||
    defId === 'block_inclinado_1x2';

  const ed = def?.educational;
  if (ed && ed.occupiedCells) {
    // Educational custom-shaped block
    ed.occupiedCells.forEach((c: any) => {
      for (let lz = 0; lz < h; lz++) {
        baseOccupied.push({ x: c.x, y: c.z, z: lz });
      }
    });

    const sockets = ed.bottomSocketCells || ed.occupiedCells;
    sockets.forEach((c: any) => {
      baseSupport.push({ x: c.x, y: c.z, z: 0 });
    });

    if (!cannotStackOn) {
      const studs = ed.topConnectorCells || ed.occupiedCells;
      studs.forEach((c: any) => {
        baseTopAttach.push({ x: c.x, y: c.z, z: h });
      });
    }
  } else {
    // Standard block
    for (let lx = 0; lx < w; lx++) {
      for (let ly = 0; ly < d; ly++) {
        baseSupport.push({ x: lx, y: ly, z: 0 });

        for (let lz = 0; lz < h; lz++) {
          baseOccupied.push({ x: lx, y: ly, z: lz });
        }

        if (!cannotStackOn) {
          baseTopAttach.push({ x: lx, y: ly, z: h });
        }
      }
    }
  }

  // Rotate cell coordinates
  const rightAngled = isRightAngle(rotation) && isRightAngle(rotationX) && isRightAngle(rotationY);
  const rotateCellToProfile = (c: { x: number; y: number; z: number }) => {
    if (rightAngled) return rotateUnitCell(c, w, d, h, rotation, rotationX, rotationY);
    const r = rotateCell3D(c.x, c.y, c.z, w, d, h, rotationX, rotationY, rotation);
    return { x: r.x, y: r.y, z: r.z };
  };
  const occupiedCells = baseOccupied.map(rotateCellToProfile);

  const { rw, rd, rh } = getRotated3DDimensions(w, d, h, rotation, rotationX, rotationY);

  const supportCells: { x: number; y: number; z: number }[] = [];
  const topAttachCells: { x: number; y: number; z: number }[] = [];

  if (ed) {
    supportCells.push(...baseSupport.map(rotateCellToProfile));
    if (!cannotStackOn) {
      topAttachCells.push(...baseTopAttach.map(rotateCellToProfile));
    }
  } else {
    for (let x = 0; x < rw; x++) {
      for (let y = 0; y < rd; y++) {
        supportCells.push({ x, y, z: 0 });
      }
    }
    if (!cannotStackOn) {
      for (let x = 0; x < rw; x++) {
        for (let y = 0; y < rd; y++) {
          topAttachCells.push({ x, y, z: rh });
        }
      }
    }
  }

  return {
    footprintBase: supportCells.map(c => ({ x: c.x, y: c.y })),
    occupiedCells,
    supportCells,
    topAttachCells,
    snapOrigin: { x: 0, y: 0, z: 0 },
    visualOffset: { x: 0, y: 0, z: 0 },
    collisionShape,
    dimensions: { w: rw, d: rd, h: rh },
    boundingExtents: {
      min: { x: 0, y: 0, z: 0 },
      max: { x: rw, y: rd, z: rh }
    },
    allowedRotations: [0, 90, 180, 270],
    freeYaw: isFreeYaw(rotation, rotationX, rotationY) ? rotation : undefined,
    footprintRects: ed?.occupiedCells
      ? occupiedCells.filter(c => c.z < 1).map(c => ({ x: c.x, y: c.y, w: 1, d: 1 }))
      : [{ x: 0, y: 0, w: rw, d: rd }]
  };
}

/** Huella real en el mundo: uno o más polígonos convexos. */
function getWorldFootprint(profile: PlacementProfile, x: number, y: number): Point2D[][] {
  return profile.footprintRects.map(rect =>
    getYawedRect(rect, profile.dimensions.w, profile.dimensions.d, profile.freeYaw ?? 0, x, y)
  );
}

/** Contorno horizontal real de una pieza colocada, en coordenadas de la grilla. */
export function getPieceFootprint(block: BlockInstance): Point2D[][] {
  return getWorldFootprint(
    getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0),
    block.x, block.y
  );
}

function footprintsOverlap(
  profileA: PlacementProfile, ax: number, ay: number,
  profileB: PlacementProfile, bx: number, by: number,
  tolerance?: number
): boolean {
  // Descarte rápido por radio envolvente antes de calcular polígonos
  const a = profileA.dimensions;
  const b = profileB.dimensions;
  const reach = (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2;
  if (Math.hypot(ax + a.w / 2 - bx - b.w / 2, ay + a.d / 2 - by - b.d / 2) >= reach) return false;

  const polysB = getWorldFootprint(profileB, bx, by);
  return getWorldFootprint(profileA, ax, ay).some(pa =>
    polysB.some(pb => convexPolygonsOverlap(pa, pb, tolerance))
  );
}

/**
 * Checks if two intervals [a1, a2] and [b1, b2] overlap.
 */
function intervalsOverlap(a1: number, a2: number, b1: number, b2: number): boolean {
  return a1 < b2 && b1 < a2;
}

/**
 * Checks horizontal overlap between two blocks on the grid.
 */
export function checkHorizontalOverlap(
  x1: number,
  y1: number,
  w1: number,
  d1: number,
  x2: number,
  y2: number,
  w2: number,
  d2: number
): boolean {
  return intervalsOverlap(x1, x1 + w1, x2, x2 + w2) &&
         intervalsOverlap(y1, y1 + d1, y2, y2 + d2);
}

/**
 * Checks 3D overlap (AABB) between two blocks.
 */
export function check3DOverlap(
  x1: number, y1: number, z1: number, w1: number, d1: number, h1: number,
  x2: number, y2: number, z2: number, w2: number, d2: number, h2: number
): boolean {
  return intervalsOverlap(x1, x1 + w1, x2, x2 + w2) &&
         intervalsOverlap(y1, y1 + d1, y2, y2 + d2) &&
         intervalsOverlap(z1, z1 + h1, z2, z2 + h2);
}

/**
 * Checks if two blocks have overlapping cells in 3D.
 */
export function check3DCellOverlap(
  profileA: PlacementProfile, ax: number, ay: number, az: number,
  profileB: PlacementProfile, bx: number, by: number, bz: number
): boolean {
  const ha = profileA.dimensions.h;
  const hb = profileB.dimensions.h;

  if (!intervalsOverlap(az, az + ha, bz, bz + hb)) return false;

  // Alguna de las piezas está a 45°: las celdas no la describen, se compara la huella real.
  if (profileA.freeYaw !== undefined || profileB.freeYaw !== undefined) {
    return footprintsOverlap(profileA, ax, ay, profileB, bx, by);
  }

  for (const ca of profileA.occupiedCells) {
    const axMin = ax + ca.x;
    const axMax = ax + ca.x + 1.0;
    const ayMin = ay + ca.y;
    const ayMax = ay + ca.y + 1.0;
    const azMin = az + ca.z;
    const azMax = az + ca.z + Math.min(1.0, ha - ca.z);

    for (const cb of profileB.occupiedCells) {
      const bxMin = bx + cb.x;
      const bxMax = bx + cb.x + 1.0;
      const byMin = by + cb.y;
      const byMax = by + cb.y + 1.0;
      const bzMin = bz + cb.z;
      const bzMax = bz + cb.z + Math.min(1.0, hb - cb.z);

      if (
        intervalsOverlap(axMin, axMax, bxMin, bxMax) &&
        intervalsOverlap(ayMin, ayMax, byMin, byMax) &&
        intervalsOverlap(azMin, azMax, bzMin, bzMax)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Verifies if a block is vertically supported by the table ground or top of another block.
 */
export function isSupported3D(
  targetId: string,
  targetDefId: string,
  x: number,
  y: number,
  z: number,
  rotation: number,
  blocks: BlockInstance[],
  rotationX = 0,
  rotationY = 0
): boolean {
  if (z === 0) return true; // Ground level is always supported
  if (isOnTrunk(targetDefId, x, y, z, blocks, targetId)) return true;

  const profile = getPlacementProfile(targetDefId, rotation, rotationX, rotationY);

  // Support horizontal/adjacency connection for propeller, wings or special aviation pieces
  if (targetDefId === 'avi-07-propeller-front' || targetDefId === 'avi-04-wing-straight' || targetDefId === 'avi-05-wing-curved' || targetDefId === 'avi-06-vertical-tail' || targetDefId === 'block_2x2' || targetDefId === 'block_1x2') {
    const tw = profile.dimensions.w;
    const td = profile.dimensions.d;
    const th = profile.dimensions.h;
    for (const b of blocks) {
      if (b.instanceId === targetId) continue;
      const bProfile = getPlacementProfile(b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0);
      const bw = bProfile.dimensions.w;
      const bd = bProfile.dimensions.d;
      const bh = bProfile.dimensions.h;
      const bz = b.z || 0;

      // Check if Z intervals overlap
      if (Math.max(z, bz) < Math.min(z + th, bz + bh)) {
        const xOverlap = Math.max(x, b.x) < Math.min(x + tw, b.x + bw);
        const yOverlap = Math.max(y, b.y) < Math.min(y + td, b.y + bd);

        const xTouch = (x + tw === b.x || b.x + bw === x) && yOverlap;
        const yTouch = (y + td === b.y || b.y + bd === y) && xOverlap;

        if (xTouch || yTouch) {
          return true;
        }
      }
    }
  }

  const absSupportCells = profile.supportCells.map(c => ({
    x: x + c.x,
    y: y + c.y,
    z: z + c.z
  }));

  const allTopAttachCells = new Set<string>();
  for (const block of blocks) {
    if (block.instanceId === targetId) continue;
    const oProfile = getPlacementProfile(
      block.blockDefinitionId,
      block.rotation,
      block.rotationX || 0,
      block.rotationY || 0
    );
    const oz = block.z || 0;
    if (profile.freeYaw !== undefined || oProfile.freeYaw !== undefined) {
      // A 45° las celdas no coinciden: la pieza apoya si su huella real pisa la cara superior.
      if (
        oProfile.topAttachCells.length > 0 &&
        Math.abs(oz + oProfile.dimensions.h - z) < 1e-6 &&
        footprintsOverlap(profile, x, y, oProfile, block.x, block.y, 0.1)
      ) {
        return true;
      }
      continue;
    }
    oProfile.topAttachCells.forEach(c => {
      const absX = block.x + c.x;
      const absY = block.y + c.y;
      const absZ = oz + c.z;
      allTopAttachCells.add(`${absX},${absY},${absZ}`);
    });
    // Una copa centrada en su tronco sostiene lo de arriba en la misma casilla que el tronco
    if (isCenteredCanopy(block)) allTopAttachCells.add(`${block.x + 0.5},${block.y + 0.5},${oz + oProfile.dimensions.h}`);
  }

  for (const cell of absSupportCells) {
    if (allTopAttachCells.has(`${cell.x},${cell.y},${cell.z}`)) {
      return true;
    }
  }

  return false;
}

/**
 * Calculates the highest support Z coordinate (stack height) 
 * for a block of given dimensions at a horizontal (x, y) location.
 */
export function calculateSupportHeight(
  targetId: string,
  targetDefId: string,
  x: number,
  y: number,
  rotation: number,
  blocks: BlockInstance[],
  rotationX = 0,
  rotationY = 0,
  gridWidth = 24,
  gridDepth = 16
): number {
  // Find all possible support heights from existing blocks
  const candidateZs: number[] = [0];
  for (const block of blocks) {
    if (block.instanceId === targetId) continue;
    const oProfile = getPlacementProfile(
      block.blockDefinitionId,
      block.rotation,
      block.rotationX || 0,
      block.rotationY || 0
    );
    const oz = block.z || 0;
    candidateZs.push(oz + oProfile.dimensions.h);
  }

  // Muchas piezas comparten altura: cada una se comprueba una sola vez
  const distinctZs = [...new Set(candidateZs)].sort((a, b) => a - b);

  let bestZ = 0;
  for (const z of distinctZs) {
    if (isPlacementValid3D(targetId, targetDefId, x, y, z, rotation, blocks, rotationX, rotationY, gridWidth, gridDepth)) {
      if (isSupported3D(targetId, targetDefId, x, y, z, rotation, blocks, rotationX, rotationY)) {
        bestZ = z;
      }
    }
  }

  return bestZ;
}

/**
 * Checks if a specific 3D coordinate is fully unoccupied and in bounds.
 */
export function isPlacementValid3D(
  targetId: string,
  targetDefId: string,
  x: number,
  y: number,
  z: number,
  rotation: number,
  blocks: BlockInstance[],
  rotationX = 0,
  rotationY = 0,
  gridWidth = 24,
  gridDepth = 16,
  worldId?: string
): boolean {
  const profile = getPlacementProfile(targetDefId, rotation, rotationX, rotationY);
  const rw = profile.boundingExtents.max.x;
  const rd = profile.boundingExtents.max.y;

  // 1. Check table bounds
  if (x < 0 || y < 0 || x + rw > gridWidth || y + rd > gridDepth || z < 0) {
    return false;
  }

  // 1b. Check active cell mask if worldId is specified
  if (worldId) {
    const horizontalCells = new Set<string>();
    profile.occupiedCells.forEach(cell => {
      horizontalCells.add(`${cell.x},${cell.y}`);
    });

    const footprint = getTableFootprint(worldId, gridWidth, gridDepth);
    const hasInvalidCell = Array.from(horizontalCells).some(key => {
      const [cx, cy] = key.split(',').map(Number);
      const absX = Math.floor(x + cx);
      const absY = Math.floor(y + cy);
      if (absX < 0 || absX >= gridWidth || absY < 0 || absY >= gridDepth) {
        return true;
      }
      return !(footprint.activeCellMask[absY]?.[absX] ?? false);
    });

    if (hasInvalidCell) {
      return false;
    }
  }

  // 2. Check 3D overlaps with other blocks
  for (const block of blocks) {
    if (block.instanceId === targetId) continue;

    const oProfile = getPlacementProfile(
      block.blockDefinitionId,
      block.rotation,
      block.rotationX || 0,
      block.rotationY || 0
    );
    const oz = block.z || 0;

    if (check3DCellOverlap(profile, x, y, z, oProfile, block.x, block.y, oz)) {
      return false; // Collision detected
    }
  }

  return true;
}

/**
 * Moves a block in 3D (X, Y, Z coordinates) with proper clamping, snapping, and vertical support calculation.
 */
export function moveBlock3D(
  block: BlockInstance,
  dx: number,
  dy: number,
  dz: number,
  blocks: BlockInstance[],
  manualVerticalOverride = false,
  gridWidth = 24,
  gridDepth = 16,
  worldId?: string
): BlockInstance {
  const rx = block.rotationX || 0;
  const ry = block.rotationY || 0;
  const rz = block.rotation || 0;
  const profile = getPlacementProfile(block.blockDefinitionId, rz, rx, ry);
  const rw = profile.boundingExtents.max.x;
  const rd = profile.boundingExtents.max.y;

  // New candidate horizontal coordinates
  const isMoving = dx !== 0 || dy !== 0;
  let nx = Math.max(0, Math.min(stepOnGrid(block.blockDefinitionId, block.x, dx, isMoving), gridWidth - rw));
  let ny = Math.max(0, Math.min(stepOnGrid(block.blockDefinitionId, block.y, dy, isMoving), gridDepth - rd));

  // Check if candidate position is valid under active cell mask
  if (worldId) {
    const isValid = isPlacementValid3D(
      block.instanceId,
      block.blockDefinitionId,
      nx,
      ny,
      block.z || 0,
      rz,
      blocks,
      rx,
      ry,
      gridWidth,
      gridDepth,
      worldId
    );
    // Una pieza que ya estaba superpuesta (proyectos antiguos) debe poder salir de ahí.
    const isStuck = !isValid && blocks.some(b => b.instanceId !== block.instanceId && blocksOverlap(block, b));
    const canEscape = isStuck && isPlacementValid3D(
      block.instanceId, block.blockDefinitionId, nx, ny, block.z || 0, rz, [], rx, ry, gridWidth, gridDepth, worldId
    );
    if (!isValid && !canEscape) {
      nx = block.x;
      ny = block.y;
    }
  }

  let nz = block.z || 0;
  if (manualVerticalOverride) {
    nz = Math.max(0, nz + dz);
  }

  // Canonical connector-driven placement solver during movement
  const def = getBlockDefinitionById(block.blockDefinitionId);
  const otherBlocks = blocks.filter(b => b.instanceId !== block.instanceId);

  // Solo las piezas de conector (ruedas, hélices, árboles…) buscan un imán al moverse, y
  // únicamente en la celda de destino: un paso nunca debe llevarlas a otro lugar de la mesa.
  if (def && def.placementStrategy === 'connector') {
    const candidateTransform: PieceTransform = {
      x: nx,
      y: ny,
      z: manualVerticalOverride ? nz : (block.z || 0),
      rotation: rz,
      rotationX: rx,
      rotationY: ry
    };

    const solverRes = resolveConnectorDrivenPlacement({
      movingPieceDefinition: def,
      movingTransform: candidateTransform,
      nearbyPlacedPieces: otherBlocks,
      gridWidth,
      gridDepth,
      maxHorizontalSnap: 0.75
    });

    if (solverRes.valid && solverRes.snappedTransform) {
      return {
        ...block,
        x: solverRes.snappedTransform.x,
        y: solverRes.snappedTransform.y,
        z: solverRes.snappedTransform.z,
        parentPieceInstanceId: solverRes.parentPieceInstanceId,
        parentConnectorId: solverRes.parentConnectorId,
        childConnectorId: solverRes.childConnectorId,
        updatedAt: Date.now()
      };
    }
  }

  // Canonical connector anchor re-alignment during movement for connector pieces (e.g. HABITAT-03)
  if (def && (def.placementStrategy === 'connector' || def.id === 'HABITAT-03')) {
    const canonical = computeCanonicalPieceOrigin({
      blockDefinitionId: block.blockDefinitionId,
      x: nx,
      y: ny,
      z: manualVerticalOverride ? nz : (block.z || 0),
      rotation: rz,
      rotationX: rx,
      rotationY: ry,
      mirrored: block.mirrored
    });
    nx = canonical.x;
    ny = canonical.y;
    nz = canonical.z;
  }

  if (!manualVerticalOverride) {
    const trunk = fitOnTrunk({
      definitionId: block.blockDefinitionId, instanceId: block.instanceId, x: nx, y: ny, rotation: rz, rotationX: rx, rotationY: ry,
      blocks, columns: gridWidth, rows: gridDepth, worldId
    });
    if (trunk) return { ...block, ...trunk, updatedAt: Date.now() };
    // Auto stack on top of whatever is underneath the new horizontal spot
    nz = calculateSupportHeight(block.instanceId, block.blockDefinitionId, nx, ny, rz, blocks, rx, ry, gridWidth, gridDepth);
  }

  return {
    ...block,
    x: nx,
    y: ny,
    z: nz,
    updatedAt: Date.now()
  };
}

function blocksOverlap(a: BlockInstance, b: BlockInstance): boolean {
  return check3DCellOverlap(
    getPlacementProfile(a.blockDefinitionId, a.rotation, a.rotationX || 0, a.rotationY || 0), a.x, a.y, a.z || 0,
    getPlacementProfile(b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0), b.x, b.y, b.z || 0
  );
}

/**
 * Gira una pieza ya colocada al siguiente ángulo de 45° en el que realmente cabe,
 * sin atravesar vecinas ni perder su apoyo. Devuelve null si no cabe en ninguno.
 */
export function rotateBlock3D(
  block: BlockInstance,
  axis: 'X' | 'Y' | 'Z',
  blocks: BlockInstance[],
  gridWidth = 24,
  gridDepth = 16,
  worldId?: string,
  stepAngle: 45 | 90 = 45
): BlockInstance | null {
  const z = block.z || 0;
  const def = getBlockDefinitionById(block.blockDefinitionId);
  const isValidAt = (b: BlockInstance) => isPlacementValid3D(
    b.instanceId, b.blockDefinitionId, b.x, b.y, z, b.rotation, blocks,
    b.rotationX || 0, b.rotationY || 0, gridWidth, gridDepth, worldId
  );
  const isSupportedAt = (b: BlockInstance) => isSupported3D(
    b.instanceId, b.blockDefinitionId, b.x, b.y, z, b.rotation, blocks, b.rotationX || 0, b.rotationY || 0
  );

  // Si la pieza ya incumplía una regla (proyectos antiguos), no se le exige al girar.
  const mustBeValid = isValidAt(block);
  const mustBeSupported = !block.parentPieceInstanceId && isSupportedAt(block);

  for (let step = 1; step < 360 / stepAngle; step++) {
    const next: BlockInstance = {
      ...block,
      rotation: axis === 'Z' ? stepRotationAngle(block.rotation, 1, stepAngle * step) : block.rotation,
      rotationX: axis === 'X' ? stepRotationAngle(block.rotationX || 0, 1, stepAngle * step) : block.rotationX || 0,
      rotationY: axis === 'Y' ? stepRotationAngle(block.rotationY || 0, 1, stepAngle * step) : block.rotationY || 0,
      updatedAt: Date.now()
    };
    const size = getPlacementProfile(next.blockDefinitionId, next.rotation, next.rotationX, next.rotationY).dimensions;
    next.x = Math.max(0, Math.min(block.x, gridWidth - size.w));
    next.y = Math.max(0, Math.min(block.y, gridDepth - size.d));

    if (def?.placementStrategy === 'connector' || block.blockDefinitionId === 'HABITAT-03') {
      const origin = computeCanonicalPieceOrigin({
        blockDefinitionId: next.blockDefinitionId, x: next.x, y: next.y, z,
        rotation: next.rotation, rotationX: next.rotationX, rotationY: next.rotationY, mirrored: next.mirrored
      });
      next.x = origin.x;
      next.y = origin.y;
    }

    if (mustBeValid && !isValidAt(next)) continue;
    if (mustBeSupported && !isSupportedAt(next)) continue;
    return next;
  }
  return null;
}

/**
 * Gira un conjunto entero un cuarto de vuelta en torno a su centro, sin separar sus piezas.
 * Cada pieza se guarda por la esquina de su caja, así que lo que gira es la caja, no la esquina.
 */
export function rotateAssemblyQuarterTurn(
  assembly: BlockInstance[],
  gridWidth: number,
  gridDepth: number
): BlockInstance[] {
  if (assembly.length === 0) return [];
  const boxes = assembly.map((block) => {
    const { w, d } = getPlacementProfile(
      block.blockDefinitionId, block.rotation || 0, block.rotationX || 0, block.rotationY || 0
    ).dimensions;
    return { block, w, d };
  });
  const minX = Math.min(...boxes.map(({ block }) => block.x));
  const minY = Math.min(...boxes.map(({ block }) => block.y));
  const width = Math.max(...boxes.map(({ block, w }) => block.x + w)) - minX;
  const depth = Math.max(...boxes.map(({ block, d }) => block.y + d)) - minY;

  // El conjunto girado mide depth x width; todas las piezas comparten el mismo desplazamiento
  const newMinX = Math.max(0, Math.min(gridWidth - depth, minX + Math.trunc((width - depth) / 2)));
  const newMinY = Math.max(0, Math.min(gridDepth - width, minY + Math.trunc((depth - width) / 2)));

  return boxes.map(({ block, d }) => ({
    ...block,
    x: newMinX + depth - (block.y - minY + d),
    y: newMinY + (block.x - minX),
    rotation: stepRotationAngle(block.rotation || 0, 1, 90)
  }));
}

/**
 * Creates a brand new 3D block instance.
 */
export function createBlockInstance3D(
  blockDefinitionId: string,
  x: number,
  y: number,
  colorId: string,
  zIndex: number,
  rotation: number = 0,
  blocks: BlockInstance[],
  rotationX = 0,
  rotationY = 0
): BlockInstance {
  const timestamp = Date.now();
  const z = calculateSupportHeight('', blockDefinitionId, x, y, rotation, blocks, rotationX, rotationY);
  return {
    instanceId: `instance_${Math.random().toString(36).substring(2, 11)}_${timestamp}`,
    blockDefinitionId,
    x,
    y,
    z,
    rotation,
    rotationX,
    rotationY,
    colorId,
    zIndex,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/** El suelo de un mundo entero es el mismo para todos y se consulta en cada movimiento. */
let wholeFootprint: TableFootprintDefinition | null = null;

/**
 * Retrieves the canonical Table Footprint Definition for a world/scenario.
 */
export function getTableFootprint(
  worldId: string,
  columns: number,
  rows: number
): TableFootprintDefinition {
  if (isWholeWorld(worldId) && columns === WORLD_COLUMNS && rows === WORLD_ROWS) {
    wholeFootprint ??= createFootprint('whole-world', columns, rows);
    return { ...wholeFootprint, id: worldId };
  }
  return createFootprint(worldId, columns, rows);
}

function createFootprint(worldId: string, columns: number, rows: number): TableFootprintDefinition {
  const activeCellMask: boolean[][] = Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => false)
  );

  let footprintKind: TableFootprintKind = "rectangle";
  let allowInternalHoles = false;

  const normalizedWorldId = worldId || "mesa-classic";

  if (normalizedWorldId === "mesa-classic" || normalizedWorldId === "prado-creativo" || normalizedWorldId === "bahia-hydro" || normalizedWorldId === "mesa-modular-vacia") {
    footprintKind = "roundedRectangle";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        // Round off only the extreme four corners
        const isCorner =
          (r === 0 && c === 0) ||
          (r === 0 && c === columns - 1) ||
          (r === rows - 1 && c === 0) ||
          (r === rows - 1 && c === columns - 1);
        activeCellMask[r][c] = !isCorner;
      }
    }
  } else if (normalizedWorldId === "mesa-fisica-orbi") {
    footprintKind = "rectangle";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = true;
      }
    }
  } else if (isEnergyWorld(normalizedWorldId)) {
    footprintKind = "customMask";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = isEnergyWorldCellActive(normalizedWorldId, c, r);
      }
    }
  } else if (normalizedWorldId === "mesa-block-city") {
    footprintKind = "composite";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = isBlockCityCellActiveViaChunk(c, r);
      }
    }
  } else if (normalizedWorldId === "mesa-foton") {
    footprintKind = "composite";
    const cx = (columns - 1) / 2;
    const cy = (rows - 1) / 2;
    const radius = Math.min(columns, rows) * 0.35;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const dist = Math.sqrt((c - cx) ** 2 + (r - cy) ** 2);
        let active = dist <= radius;
        const dx = c - cx;
        const dy = r - cy;
        const distToXAxis = Math.abs(dy);
        const distToYAxis = Math.abs(dx);
        const distToDiag1 = Math.abs(dx - dy) / Math.sqrt(2);
        const distToDiag2 = Math.abs(dx + dy) / Math.sqrt(2);
        
        const rayLength = Math.min(columns, rows) * 0.48;
        const rayThickness = 1.25;

        if (Math.abs(dx) <= rayLength && distToXAxis <= rayThickness) active = true;
        if (Math.abs(dy) <= rayLength && distToYAxis <= rayThickness) active = true;
        if (dist <= rayLength && distToDiag1 <= rayThickness) active = true;
        if (dist <= rayLength && distToDiag2 <= rayThickness) active = true;

        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-hydro-world" || normalizedWorldId === "bahia-hydro-legacy") {
    footprintKind = "customMask";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = isHydroPilotCellActive(c, r, columns, rows);
      }
    }
  } else if (isEnergyWorld(normalizedWorldId)) {
    footprintKind = "customMask";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = isEnergyWorldCellActive(normalizedWorldId, c, r);
      }
    }
  } else if (normalizedWorldId === "mesa-termo") {
    footprintKind = "polygon";
    const cx = (columns - 1) / 2;
    const cy = (rows - 1) / 2;
    const hx = columns * 0.42;
    const hy = rows * 0.42;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const nx = Math.abs(c - cx) / hx;
        const ny = Math.abs(r - cy) / hy;
        let active = nx <= 1 && ny <= 1 && (nx * 0.5 + ny * 0.866 <= 1);

        const distLobe1 = Math.sqrt((c - (cx - hx * 0.5)) ** 2 + (r - (cy - hy * 0.7)) ** 2);
        const distLobe2 = Math.sqrt((c - (cx + hx * 0.5)) ** 2 + (r - (cy + hy * 0.7)) ** 2);
        if (distLobe1 <= Math.min(columns, rows) * 0.16 || distLobe2 <= Math.min(columns, rows) * 0.16) {
          active = true;
        }

        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-magne") {
    footprintKind = "ring";
    allowInternalHoles = true;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        let active = false;
        const colPercent = c / (columns - 1);
        const rowPercent = r / (rows - 1);

        const isLeftArm = colPercent >= 0.12 && colPercent <= 0.38 && rowPercent <= 0.75;
        const isRightArm = colPercent >= 0.62 && colPercent <= 0.88 && rowPercent <= 0.75;
        const isBottomBase = colPercent >= 0.12 && colPercent <= 0.88 && rowPercent >= 0.6 && rowPercent <= 0.88;

        if (isLeftArm || isRightArm || isBottomBase) {
          active = true;
        }
        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-aton") {
    footprintKind = "composite";
    const cx = (columns - 1) / 2;
    const cy = (rows - 1) / 2;
    const coreRad = Math.min(columns, rows) * 0.25;
    const lobeRad = Math.min(columns, rows) * 0.18;
    const distToLobe = Math.min(columns, rows) * 0.35;

    const lobes = [
      { x: cx, z: cy - distToLobe },
      { x: cx - distToLobe * Math.cos(Math.PI / 6), z: cy + distToLobe * Math.sin(Math.PI / 6) },
      { x: cx + distToLobe * Math.cos(Math.PI / 6), z: cy + distToLobe * Math.sin(Math.PI / 6) },
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        let active = Math.sqrt((c - cx) ** 2 + (r - cy) ** 2) <= coreRad;
        for (const lobe of lobes) {
          if (Math.sqrt((c - lobe.x) ** 2 + (r - lobe.z) ** 2) <= lobeRad) {
            active = true;
          }
        }
        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-kinetrix-world" || normalizedWorldId === "ruta-kinetrix") {
    footprintKind = "polygon";
    const cx = (columns - 1) / 2;
    const cy = (rows - 1) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const dx = c - cx;
        const dy = r - cy;
        const absDY = Math.abs(dy);
        const colPercent = c / (columns - 1);

        let active = false;
        if (colPercent >= 0.22 && colPercent <= 0.78 && absDY <= rows * 0.22) {
          active = true;
        }
        if (colPercent < 0.22) {
          const t = c / (columns * 0.22);
          if (absDY <= rows * 0.35 * t) {
            active = true;
          }
        }
        if (colPercent > 0.78) {
          const t = (columns - 1 - c) / (columns * 0.22);
          if (absDY <= rows * 0.35 * t) {
            active = true;
          }
        }

        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-h2nova") {
    footprintKind = "composite";
    const cy = (rows - 1) / 2;
    const cxLeft = columns * 0.28;
    const cxRight = columns * 0.72;
    const radius = Math.min(columns, rows) * 0.36;
    const neckThickness = rows * 0.28;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const distLeft = Math.sqrt((c - cxLeft) ** 2 + (r - cy) ** 2);
        const distRight = Math.sqrt((c - cxRight) ** 2 + (r - cy) ** 2);
        let active = distLeft <= radius || distRight <= radius;

        if (c >= cxLeft && c <= cxRight && Math.abs(r - cy) <= neckThickness) {
          active = true;
        }

        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-quantum-world" || normalizedWorldId === "estacion-quantum-legacy") {
    footprintKind = "ring";
    allowInternalHoles = true;
    const cx = (columns - 1) / 2;
    const cy = (rows - 1) / 2;
    const outRadiusX = columns * 0.44;
    const outRadiusY = rows * 0.44;
    const inRadiusX = columns * 0.18;
    const inRadiusY = rows * 0.18;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const outerNorm = ((c - cx) / outRadiusX) ** 2 + ((r - cy) / outRadiusY) ** 2;
        const innerNorm = ((c - cx) / inRadiusX) ** 2 + ((r - cy) / inRadiusY) ** 2;

        let active = outerNorm <= 1.0 && innerNorm > 1.0;

        const satDist = Math.sqrt((c - (cx + outRadiusX * 0.7)) ** 2 + (r - (cy - outRadiusY * 0.7)) ** 2);
        if (satDist <= Math.min(columns, rows) * 0.14) {
          active = true;
        }

        activeCellMask[r][c] = active;
      }
    }
  } else if (normalizedWorldId === "mesa-gaia") {
    footprintKind = "polygon";
    const cx = (columns - 1) / 2;
    const cy = (rows - 1) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const dx = c - cx;
        const dy = r - cy;
        const rx = dx * Math.cos(-Math.PI / 4) - dy * Math.sin(-Math.PI / 4);
        const ry = dx * Math.sin(-Math.PI / 4) + dy * Math.cos(-Math.PI / 4);

        const leafLength = Math.min(columns, rows) * 0.62;
        const leafWidth = Math.min(columns, rows) * 0.36;

        let active = false;
        if (rx >= -leafLength && rx <= leafLength) {
          const normX = rx / leafLength;
          const allowedY = leafWidth * (1.0 - normX ** 2) * (1.0 + normX * 0.25);
          if (Math.abs(ry) <= allowedY) {
            active = true;
          }
        } else if (rx < -leafLength && rx >= -leafLength * 1.25) {
          if (Math.abs(ry) <= 1.0) {
            active = true;
          }
        }

        activeCellMask[r][c] = active;
      }
    }
  } else {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = true;
      }
    }
  }

  const activeCells: TableCell[] = [];
  let minCol = columns;
  let maxCol = -1;
  let minRow = rows;
  let maxRow = -1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      if (activeCellMask[r][c]) {
        activeCells.push({ column: c, row: r });
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
      }
    }
  }

  if (activeCells.length === 0) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        activeCellMask[r][c] = true;
        activeCells.push({ column: c, row: r });
      }
    }
    minCol = 0;
    maxCol = columns - 1;
    minRow = 0;
    maxRow = rows - 1;
  }

  const gridPitch = 1.0;
  const widthWorld = columns * gridPitch;
  const depthWorld = rows * gridPitch;

  const minX = (minCol) * gridPitch - widthWorld / 2;
  const maxX = (maxCol + 1) * gridPitch - widthWorld / 2;
  const minDepth = (minRow) * gridPitch - depthWorld / 2;
  const maxDepth = (maxRow + 1) * gridPitch - depthWorld / 2;

  return {
    id: worldId,
    columns,
    rows,
    footprintKind,
    activeCellMask,
    activeCells,
    worldBounds: {
      minX,
      maxX,
      minDepth,
      maxDepth,
    },
    center: {
      x: (minX + maxX) / 2,
      depth: (minDepth + maxDepth) / 2,
    },
    allowInternalHoles,
  };
}
