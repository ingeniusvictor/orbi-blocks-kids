import { getBlockDefinitionById } from '../../../data/blockCatalog';

export type PlacementStrategy = 'grid' | 'connector' | 'hybrid';

/**
 * Normalizes floating point numbers to clean fractional increments (default 0.5)
 * to avoid floating-point drift like 4.4999997 or 4.5000003.
 */
export function normalizeCoordinate(val: number, precision: number = 0.5): number {
  const rounded = Math.round(val / precision) * precision;
  return Object.is(rounded, -0) ? 0 : Number(rounded.toFixed(4));
}

/**
 * Extract fractional offset of a coordinate from its integer grid base.
 * e.g., 4.5 -> 0.5, 4.0 -> 0
 */
export function getFractionalAnchor(coord: number): number {
  const base = Math.floor(coord);
  return normalizeCoordinate(coord - base);
}

/**
 * Gets placement strategy for a given block definition ID.
 */
export function getPlacementStrategyForBlock(blockDefinitionId: string): PlacementStrategy {
  const def = getBlockDefinitionById(blockDefinitionId);
  return (def as any)?.placementStrategy || 'grid';
}

/**
 * Centralized coordinate policy:
 * - 'grid': snaps coordinate to integer grid (Math.round).
 * - 'connector' / 'hybrid': preserves fractional anchor (e.g. 0.5) relative to nearest integer grid cell.
 */
export function quantizePlacementCoordinate(
  rawVal: number,
  strategy: PlacementStrategy = 'grid',
  anchor: number = 0
): number {
  if (strategy === 'grid') {
    return Math.round(rawVal);
  }

  // Target integer grid cell index
  const intCell = Math.floor(rawVal);
  const rawFrac = rawVal - intCell;

  // Determine effective anchor: use passed anchor or round rawFrac to nearest 0.5
  let effectiveAnchor = anchor;
  if (effectiveAnchor === 0 && Math.abs(rawFrac - 0.5) < 0.25) {
    effectiveAnchor = 0.5;
  }

  const result = intCell + effectiveAnchor;
  return normalizeCoordinate(result, 0.5);
}
