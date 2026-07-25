/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ScenarioZone, ScenarioDecoration } from '../../scenarios/baseplateScenarioRegistry';

export type CityDistrictId =
  | "central"
  | "north"
  | "south"
  | "east"
  | "west"
  | "park"
  | "harbor"
  | "hills"
  | "free-build";

export type CityChunkId = string;

export type CityChunkCoordinate = {
  chunkX: number;
  chunkZ: number;
};

export type CityChunkBounds = {
  minGlobalColumn: number;
  maxGlobalColumn: number;
  minGlobalRow: number;
  maxGlobalRow: number;
};

export type CityChunkDefinition = {
  id: CityChunkId;
  districtId: CityDistrictId;
  coordinate: CityChunkCoordinate;
  bounds: CityChunkBounds;
  columns: number;
  rows: number;
  elevationBase: number;
  activeCellMask: boolean[][];
  buildZones: ScenarioZone[];
  landmarks: ScenarioDecoration[];
  visualPriority: "core" | "near" | "far";
  loadPolicy: "always" | "proximity" | "onDemand";
};

export type CityWorldDefinition = {
  id: "mesa-block-city";
  version: number;
  globalColumns: number;
  globalRows: number;
  chunkColumns: number; // chunk size X in cells
  chunkRows: number;    // chunk size Z in cells
  chunks: CityChunkDefinition[];
};

export interface CityDistrictDefinition {
  id: CityDistrictId;
  name: string;
  nombre: string;
  cameraFocus: { x: number; z: number };
  bounds: CityChunkBounds;
}

export const CITY_DISTRICTS: CityDistrictDefinition[] = [
  {
    id: "central",
    name: "Central District",
    nombre: "Centro",
    cameraFocus: { x: 24, z: 14.5 },
    bounds: { minGlobalColumn: 16, maxGlobalColumn: 31, minGlobalRow: 8, maxGlobalRow: 23 }
  },
  {
    id: "park",
    name: "Park District",
    nombre: "Parque",
    cameraFocus: { x: 24, z: 2 },
    bounds: { minGlobalColumn: 16, maxGlobalColumn: 31, minGlobalRow: 0, maxGlobalRow: 15 }
  },
  {
    id: "harbor",
    name: "Harbor District",
    nombre: "Puerto",
    cameraFocus: { x: 8, z: 12 },
    bounds: { minGlobalColumn: 0, maxGlobalColumn: 15, minGlobalRow: 0, maxGlobalRow: 15 }
  },
  {
    id: "hills",
    name: "Hills District",
    nombre: "Terrazas",
    cameraFocus: { x: 42, z: 22 },
    bounds: { minGlobalColumn: 32, maxGlobalColumn: 47, minGlobalRow: 16, maxGlobalRow: 31 }
  },
  {
    id: "free-build",
    name: "Free Build Zone",
    nombre: "Zona Libre",
    cameraFocus: { x: 33, z: 22 },
    bounds: { minGlobalColumn: 26, maxGlobalColumn: 41, minGlobalRow: 16, maxGlobalRow: 31 }
  }
];

// FUTURE 96x80 Expansion Profile (Prepared as requested, not rendered yet)
export const BLOCK_CITY_EXPANDED_PROFILE = {
  globalColumns: 96,
  globalRows: 80,
  chunkColumns: 16,
  chunkRows: 16
};

/**
 * Validates whether a specific global cell coordinate belongs inside the composite silhouette of the city,
 * excluding non-buildable smooth features like roads, plazas, and canals.
 */
export function isBlockCityGlobalCellActive(globalColumn: number, globalRow: number): boolean {
  if (globalColumn < 0 || globalColumn >= 48 || globalRow < 0 || globalRow >= 32) {
    return false;
  }
  
  let inSilhouette = false;

  // Main body (slightly recessed on margins for beautiful organic/toy look)
  if (globalColumn >= 4 && globalColumn <= 43 && globalRow >= 3 && globalRow <= 28) {
    inSilhouette = true;
  }
  // Left extension wing
  if (globalColumn >= 2 && globalColumn <= 3 && globalRow >= 8 && globalRow <= 23) {
    inSilhouette = true;
  }
  // Right extension wing
  if (globalColumn >= 44 && globalColumn <= 45 && globalRow >= 8 && globalRow <= 23) {
    inSilhouette = true;
  }
  // Northern / Top harbor/plaza extension
  if (globalColumn >= 14 && globalColumn <= 33 && globalRow >= 29 && globalRow <= 31) {
    inSilhouette = true;
  }
  // Southern / Bottom park extension
  if (globalColumn >= 14 && globalColumn <= 33 && globalRow >= 0 && globalRow <= 2) {
    inSilhouette = true;
  }

  // Exclude non-building smooth features (roads, plaza, canal/river)
  let isRoadOrPlaza = false;

  // Horizontal Main Street: rows 14 to 15, columns 2 to 45
  if (globalRow >= 14 && globalRow <= 15 && globalColumn >= 2 && globalColumn <= 45) {
    isRoadOrPlaza = true;
  }

  // Vertical Main Street: columns 23 to 24, rows 0 to 31
  if (globalColumn >= 23 && globalColumn <= 24 && globalRow >= 0 && globalRow <= 31) {
    isRoadOrPlaza = true;
  }

  // Central Plaza: columns 21 to 26, rows 12 to 17
  if (globalColumn >= 21 && globalColumn <= 26 && globalRow >= 12 && globalRow <= 17) {
    isRoadOrPlaza = true;
  }

  // Water canal / river: columns 10 to 11, rows 4 to 27
  if (globalColumn >= 10 && globalColumn <= 11 && globalRow >= 4 && globalRow <= 27) {
    isRoadOrPlaza = true;
  }

  return inSilhouette && !isRoadOrPlaza;
}

// Global conversions
export function globalCellToChunk(
  globalColumn: number,
  globalRow: number,
  chunkColumns = 16,
  chunkRows = 16
): CityChunkCoordinate {
  return {
    chunkX: Math.floor(globalColumn / chunkColumns),
    chunkZ: Math.floor(globalRow / chunkRows),
  };
}

export function globalCellToLocalCell(
  globalColumn: number,
  globalRow: number,
  chunkColumns = 16,
  chunkRows = 16
): { localColumn: number; localRow: number } {
  const colInt = Math.floor(globalColumn);
  const rowInt = Math.floor(globalRow);
  return {
    localColumn: ((colInt % chunkColumns) + chunkColumns) % chunkColumns,
    localRow: ((rowInt % chunkRows) + chunkRows) % chunkRows,
  };
}

export function localCellToGlobalCell(
  chunkX: number,
  chunkZ: number,
  localColumn: number,
  localRow: number,
  chunkColumns = 16,
  chunkRows = 16
): { globalColumn: number; globalRow: number } {
  return {
    globalColumn: chunkX * chunkColumns + localColumn,
    globalRow: chunkZ * chunkRows + localRow,
  };
}

export function globalGridToWorld(
  globalColumn: number,
  globalRow: number,
  columns = 48,
  rows = 32,
  gridPitch = 1.0
): { x: number; z: number } {
  return {
    x: (globalColumn + 0.5) * gridPitch - columns / 2,
    z: (globalRow + 0.5) * gridPitch - rows / 2,
  };
}

export function worldToGlobalGrid(
  x: number,
  z: number,
  columns = 48,
  rows = 32,
  gridPitch = 1.0
): { globalColumn: number; globalRow: number } {
  return {
    globalColumn: Math.floor((x + columns / 2) / gridPitch),
    globalRow: Math.floor((z + rows / 2) / gridPitch),
  };
}

export function chunkLocalGridToWorld(
  chunkX: number,
  chunkZ: number,
  localColumn: number,
  localRow: number,
  chunkColumns = 16,
  chunkRows = 16,
  columns = 48,
  rows = 32,
  gridPitch = 1.0
): { x: number; z: number } {
  const global = localCellToGlobalCell(chunkX, chunkZ, localColumn, localRow, chunkColumns, chunkRows);
  return globalGridToWorld(global.globalColumn, global.globalRow, columns, rows, gridPitch);
}

// Initial build zones from scenario
const GLOBAL_ZONES: ScenarioZone[] = [
  { id: "city-plaza", name: "Plaza Mayor", type: "tech", color: "#64748b", x: 21, z: 12, width: 6, depth: 6, heightOffset: 0.08 },
  { id: "city-park", name: "Parque Orbi", type: "grass", color: "#22c55e", x: 16, z: 0, width: 16, depth: 4, heightOffset: 0.05 },
  { id: "city-hill-l1", name: "Colina Baja", type: "terrain", color: "#86efac", x: 6, z: 18, width: 8, depth: 8, heightOffset: 0.15 },
  { id: "city-hill-l2", name: "Colina Alta", type: "terrain", color: "#4ade80", x: 8, z: 20, width: 4, depth: 4, heightOffset: 0.3 },
  { id: "city-hill-east-l1", name: "Terrazas de Levante", type: "terrain", color: "#fbbf24", x: 40, z: 20, width: 6, depth: 8, heightOffset: 0.15 },
  { id: "city-hill-east-l2", name: "Mirador de Levante", type: "terrain", color: "#f59e0b", x: 42, z: 22, width: 3, depth: 4, heightOffset: 0.30 },
  { id: "city-wharf-dock", name: "Muelle del Puerto", type: "modular", color: "#d97706", x: 7, z: 4, width: 3, depth: 5, heightOffset: 0.10 },
  { id: "city-creative-zone", name: "Área Creativa Libre", type: "grass", color: "#10b981", x: 26, z: 18, width: 15, depth: 9 },
  { id: "city-neighborhood-north", name: "Barrio Norte", type: "modular", color: "#fef08a", x: 12, z: 18, width: 6, depth: 8, heightOffset: 0.06 },
  { id: "city-neighborhood-south", name: "Barrio Sur", type: "modular", color: "#fed7aa", x: 6, z: 6, width: 12, depth: 7, heightOffset: 0.06 },
  { id: "city-neighborhood-east", name: "Barrio Este", type: "sand", color: "#fde047", x: 34, z: 6, width: 8, depth: 8, heightOffset: 0.06 },
  { id: "city-canal", name: "Canal de Agua", type: "water", color: "#0ea5e9", x: 10, z: 4, width: 2, depth: 24 }
];

const GLOBAL_DECORATIONS: ScenarioDecoration[] = [
  // 6 Trees in the park (Parque Orbi is x=16..31, z=0..3)
  { id: "city-tree-park-1", type: "tree", x: 17.5, z: 1.5, scale: 1.3, color: "#15803d" },
  { id: "city-tree-park-2", type: "tree", x: 20.0, z: 2.0, scale: 1.4, color: "#166534" },
  { id: "city-tree-park-3", type: "tree", x: 22.5, z: 1.2, scale: 1.1, color: "#15803d" },
  { id: "city-tree-park-4", type: "tree", x: 25.5, z: 2.2, scale: 1.5, color: "#166534" },
  { id: "city-tree-park-5", type: "tree", x: 28.5, z: 1.5, scale: 1.3, color: "#14532d" },
  { id: "city-tree-park-6", type: "tree", x: 31.0, z: 2.0, scale: 1.2, color: "#15803d" },

  // Flowers in the park
  { id: "city-flower-park-1", type: "flower", x: 18.5, z: 0.8, scale: 1.1, color: "#f43f5e" },
  { id: "city-flower-park-2", type: "flower", x: 29.5, z: 2.2, scale: 1.2, color: "#ec4899" },
  { id: "city-flower-park-3", type: "flower", x: 24.0, z: 1.5, scale: 1.3, color: "#eab308" },

  // Additional trees in neighborhoods and hills
  { id: "city-tree-neighborhood-north", type: "tree", x: 15.0, z: 25.0, scale: 1.3, color: "#16a34a" },
  { id: "city-tree-neighborhood-south", type: "tree", x: 7.0, z: 11.0, scale: 1.2, color: "#15803d" },
  { id: "city-tree-hill-l1", type: "tree", x: 7.0, z: 19.0, scale: 1.4, color: "#14532d" },

  // NEW wind turbines on the east hill
  { id: "city-wind-turbine-east-1", type: "wind-turbine", x: 43.5, z: 24.0, scale: 1.6, color: "#10b981" },
  { id: "city-wind-turbine-east-2", type: "wind-turbine", x: 41.0, z: 21.0, scale: 1.2, color: "#3b82f6" },

  // NEW Water Tower next to the station
  { id: "city-water-tower-east", type: "water-tower", x: 39.0, z: 6.0, scale: 1.5, color: "#0ea5e9" },

  // NEW Orbi Monument in the Plaza Central
  { id: "city-orbi-monument-plaza", type: "orbi-monument", x: 22.0, z: 15.0, scale: 1.5, color: "#facc15" },

  // Environmental Buildings (at least 5 required, now beautifully scaled up)
  { id: "city-lighthouse-top", type: "lighthouse", x: 10.0, z: 22.0, scale: 2.2, color: "#ef4444" },
  { id: "city-house-north", type: "house-small", x: 15.0, z: 21.0, scale: 1.8, color: "#ec4899" },
  { id: "city-house-south", type: "house-small", x: 8.0, z: 9.0, scale: 1.8, color: "#06b6d4" },
  { id: "city-building-east", type: "central-building", x: 35.0, z: 10.0, scale: 2.2, color: "#eab308" },
  { id: "city-station-south", type: "terminal-station", x: 16.0, z: 9.0, scale: 2.0, color: "#f97316" },
  { id: "city-arch-entrance", type: "entrance-arch", x: 3.5, z: 14.5, scale: 1.8, color: "#3b82f6" },

  // Plaza central element (monument/fountain, beautifully scaled)
  { id: "city-plaza-fountain", type: "fountain", x: 25.0, z: 13.0, scale: 1.8, color: "#94a3b8" },

  // Canal water ripples
  { id: "city-ripple-canal-1", type: "water-ripple", x: 10.5, z: 8.0, scale: 1.5, color: "#ffffff" },
  { id: "city-ripple-canal-2", type: "water-ripple", x: 10.5, z: 26.0, scale: 1.5, color: "#ffffff" },
  { id: "city-ripple-canal-3", type: "water-ripple", x: 10.5, z: 18.0, scale: 1.2, color: "#ffffff" },

  // Bridges (at least 2 required, scaled up for better road integration)
  { id: "city-bridge-principal", type: "bridge-wide", x: 10.5, z: 14.5, scale: 1.4, color: "#f97316" },
  { id: "city-bridge-peatonal", type: "bridge-pedestrian", x: 10.5, z: 22.0, scale: 1.4, color: "#eab308" }
];

/**
 * Creates a unique activeCellMask of 16x16 elements for a given chunk offset.
 */
function createChunkActiveCellMask(minCol: number, minRow: number): boolean[][] {
  const mask: boolean[][] = [];
  for (let r = 0; r < 16; r++) {
    const rowMask: boolean[] = [];
    for (let c = 0; c < 16; c++) {
      rowMask.push(isBlockCityGlobalCellActive(c + minCol, r + minRow));
    }
    mask.push(rowMask);
  }
  return mask;
}

/**
 * The unified Single Source of Truth for Block City District & Chunk Registry
 */
export const BLOCK_CITY_WORLD_DEFINITION: CityWorldDefinition = {
  id: "mesa-block-city",
  version: 1,
  globalColumns: 48,
  globalRows: 32,
  chunkColumns: 16,
  chunkRows: 16,
  chunks: [
    {
      id: "chunk_0_0",
      districtId: "harbor",
      coordinate: { chunkX: 0, chunkZ: 0 },
      bounds: { minGlobalColumn: 0, maxGlobalColumn: 15, minGlobalRow: 0, maxGlobalRow: 15 },
      columns: 16,
      rows: 16,
      elevationBase: 0,
      activeCellMask: createChunkActiveCellMask(0, 0),
      buildZones: GLOBAL_ZONES.filter(z => z.x >= 0 && z.x < 16 && z.z >= 0 && z.z < 16),
      landmarks: GLOBAL_DECORATIONS.filter(d => d.x >= 0 && d.x < 16 && d.z >= 0 && d.z < 16),
      visualPriority: "core",
      loadPolicy: "always"
    },
    {
      id: "chunk_1_0",
      districtId: "park",
      coordinate: { chunkX: 1, chunkZ: 0 },
      bounds: { minGlobalColumn: 16, maxGlobalColumn: 31, minGlobalRow: 0, maxGlobalRow: 15 },
      columns: 16,
      rows: 16,
      elevationBase: 0,
      activeCellMask: createChunkActiveCellMask(16, 0),
      buildZones: GLOBAL_ZONES.filter(z => z.x >= 16 && z.x < 32 && z.z >= 0 && z.z < 16),
      landmarks: GLOBAL_DECORATIONS.filter(d => d.x >= 16 && d.x < 32 && d.z >= 0 && d.z < 16),
      visualPriority: "core",
      loadPolicy: "always"
    },
    {
      id: "chunk_2_0",
      districtId: "free-build",
      coordinate: { chunkX: 2, chunkZ: 0 },
      bounds: { minGlobalColumn: 32, maxGlobalColumn: 47, minGlobalRow: 0, maxGlobalRow: 15 },
      columns: 16,
      rows: 16,
      elevationBase: 0,
      activeCellMask: createChunkActiveCellMask(32, 0),
      buildZones: GLOBAL_ZONES.filter(z => z.x >= 32 && z.x < 48 && z.z >= 0 && z.z < 16),
      landmarks: GLOBAL_DECORATIONS.filter(d => d.x >= 32 && d.x < 48 && d.z >= 0 && d.z < 16),
      visualPriority: "core",
      loadPolicy: "always"
    },
    {
      id: "chunk_0_1",
      districtId: "harbor", // can map to harbor, or north, let's keep it clean
      coordinate: { chunkX: 0, chunkZ: 1 },
      bounds: { minGlobalColumn: 0, maxGlobalColumn: 15, minGlobalRow: 16, maxGlobalRow: 31 },
      columns: 16,
      rows: 16,
      elevationBase: 0,
      activeCellMask: createChunkActiveCellMask(0, 16),
      buildZones: GLOBAL_ZONES.filter(z => z.x >= 0 && z.x < 16 && z.z >= 16 && z.z < 32),
      landmarks: GLOBAL_DECORATIONS.filter(d => d.x >= 0 && d.x < 16 && d.z >= 16 && d.z < 32),
      visualPriority: "core",
      loadPolicy: "always"
    },
    {
      id: "chunk_1_1",
      districtId: "central",
      coordinate: { chunkX: 1, chunkZ: 1 },
      bounds: { minGlobalColumn: 16, maxGlobalColumn: 31, minGlobalRow: 16, maxGlobalRow: 31 },
      columns: 16,
      rows: 16,
      elevationBase: 0,
      activeCellMask: createChunkActiveCellMask(16, 16),
      buildZones: GLOBAL_ZONES.filter(z => z.x >= 16 && z.x < 32 && z.z >= 16 && z.z < 32),
      landmarks: GLOBAL_DECORATIONS.filter(d => d.x >= 16 && d.x < 32 && d.z >= 16 && d.z < 32),
      visualPriority: "core",
      loadPolicy: "always"
    },
    {
      id: "chunk_2_1",
      districtId: "hills",
      coordinate: { chunkX: 2, chunkZ: 1 },
      bounds: { minGlobalColumn: 32, maxGlobalColumn: 47, minGlobalRow: 16, maxGlobalRow: 31 },
      columns: 16,
      rows: 16,
      elevationBase: 0,
      activeCellMask: createChunkActiveCellMask(32, 16),
      buildZones: GLOBAL_ZONES.filter(z => z.x >= 32 && z.x < 48 && z.z >= 16 && z.z < 32),
      landmarks: GLOBAL_DECORATIONS.filter(d => d.x >= 32 && d.x < 48 && d.z >= 16 && d.z < 32),
      visualPriority: "core",
      loadPolicy: "always"
    }
  ]
};

export function isBlockCityCellActiveViaChunk(globalColumn: number, globalRow: number): boolean {
  if (globalColumn < 0 || globalColumn >= 48 || globalRow < 0 || globalRow >= 32) {
    return false;
  }
  const coord = globalCellToChunk(globalColumn, globalRow);
  const chunk = BLOCK_CITY_WORLD_DEFINITION.chunks.find(
    c => c.coordinate.chunkX === coord.chunkX && c.coordinate.chunkZ === coord.chunkZ
  );
  if (!chunk) return false;
  const local = globalCellToLocalCell(globalColumn, globalRow);
  return chunk.activeCellMask[local.localRow][local.localColumn];
}

