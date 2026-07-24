/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EnergyWorldDefinition, EnergyWorldSubzone } from './hydroPilotWorld';

export const AERO_HAS_BUILDABLE_CELLS_OUTSIDE_LEGACY_32x24 = true;

/**
 * Checks if a cell (col, row) is active in the 48x32 AERO Energy World.
 * Smooth wind corridors, smooth plaza center, and outer wing cutouts return false (non-buildable).
 * Turbine park platforms, sky lookouts, free-build zone, terminal, and buildable bridges return true (buildable stud cells).
 */
export function isAeroCellActive(col: number, row: number, maxCols = 48, maxRows = 32): boolean {
  if (col < 0 || col >= maxCols || row < 0 || row >= maxRows) {
    return false;
  }

  // 1. Organic outer wing cutouts (wing-shaped silhouette trimming)
  const isNWCutout = (col <= 3 && row <= 3) || (col <= 1 && row <= 6);
  const isNECutout = (col >= maxCols - 4 && row <= 3) || (col >= maxCols - 2 && row <= 6);
  const isSWCutout = (col <= 2 && row >= maxRows - 3) || (col <= 1 && row >= maxRows - 5);
  const isSECutout = (col >= maxCols - 3 && row >= maxRows - 3) || (col >= maxCols - 2 && row >= maxRows - 5);
  const isRearNotch = row >= maxRows - 2 && col >= 21 && col <= 26;

  if (isNWCutout || isNECutout || isSWCutout || isSECutout || isRearNotch) {
    return false;
  }

  // 2. Wind Corridors (smooth non-buildable surface paths, no studs)
  // Main North-South Wind Corridor (cols 22..24, rows 2..29)
  const isMainWindCorridor = col >= 22 && col <= 24 && row >= 2 && row <= 29;

  // Transversal East-West Wind Stream (rows 14..15, cols 6..41)
  const isTransversalWindStream = row >= 14 && row <= 15 && col >= 6 && col <= 41;

  // Smooth plaza center surrounding wind tower node (c: 21..25, r: 12..13)
  const isSmoothPlazaCenter = col >= 21 && col <= 25 && row >= 12 && row <= 13;

  if (isMainWindCorridor || isTransversalWindStream || isSmoothPlazaCenter) {
    // Exception: Central elevated bridge crossing over wind corridor (c: 22..24, r: 8..9) is buildable
    const isCentralBridgeStuds = col >= 22 && col <= 24 && row >= 8 && row <= 9;
    if (isCentralBridgeStuds) {
      return true;
    }
    return false;
  }

  // 3. Active Buildable Districts & Wings:
  // - Parque de Turbinas / Ala Oeste (c: 2..21, r: 2..13)
  // - Zona Libre AERO / Ala Sur-Oeste (c: 2..21, r: 16..29)
  // - Terminal AERO / Plataforma Norte (c: 25..45, r: 2..13)
  // - Miradores del Cielo / Ala Este (c: 25..45, r: 16..29)
  const isParqueTurbinas = col >= 2 && col <= 21 && row >= 2 && row <= 13;
  const isZonaLibre = col >= 2 && col <= 21 && row >= 16 && row <= 29;
  const isTerminalAero = col >= 25 && col <= 45 && row >= 2 && row <= 13;
  const isMiradoresCielo = col >= 25 && col <= 45 && row >= 16 && row <= 29;

  return isParqueTurbinas || isZonaLibre || isTerminalAero || isMiradoresCielo;
}

export const AERO_WORLD_DEFINITION: EnergyWorldDefinition = {
  worldId: "mesa-aero",
  energyId: "aero",
  displayName: "Mundo de Energía AERO (48x32)",
  nombre: "Mundo de Energía AERO",
  theme: "Energía Eólica Flotante y Corrientes Aéreas",
  description: "Santuario eólico 48x32 con plataformas de alas, aerogeneradores, miradores del cielo y corredores de viento.",
  worldDescription: "Un majestuoso mundo aéreo estructurado en 48x32 con distritos del viento, aerogeneradores rotatorios y plataformas elevadas.",
  logicalSize: { width: 48, depth: 32 },
  implementationStatus: "pilot",
  rendererMode: "energy-framework",
  boardShape: "organic",
  palette: {
    base: "#f0fdf4",       // Cloud white/light greenish surface
    accent: "#00e5ff",     // AERO Cian del Viento studs
    line: "#22d3ee",       // Sky blue grid lines
    decoration: "#a7f3d0", // Mint emerald highlights
    border: "#0d9488",     // Teal rim
    water: "#e0f2fe",      // Wind stream surface
    foam: "#f0fdfa",       // Cloud foam
    bank: "#38bdf8",       // Wing edge color
  },
  lightingTheme: "aero-breeze",
  fogTheme: {
    color: "#f0fdfa",
    density: 0.012,
  },
  cameraPreset: {
    offsetRatioX: -0.32,
    offsetRatioY: 0.58,
    offsetRatioZ: 0.76,
    fov: 44,
  },
  activeCellMask: (col, row) => isAeroCellActive(col, row, 48, 32),
  districts: [
    {
      id: "aero-corredor-viento-principal",
      name: "Corredor de Viento Norte-Sur",
      type: "water",
      color: "#e0f2fe",
      x: 22,
      z: 2,
      width: 3,
      depth: 28,
      heightOffset: 0,
      buildable: false,
      isSmoothSurface: true,
    },
    {
      id: "aero-corredor-viento-transversal",
      name: "Corredor de Viento Este-Oeste",
      type: "water",
      color: "#bae6fd",
      x: 6,
      z: 14,
      width: 36,
      depth: 2,
      heightOffset: 0,
      buildable: false,
      isSmoothSurface: true,
    },
    {
      id: "aero-plaza-viento",
      name: "Plaza del Viento Central",
      type: "tech",
      color: "#00e5ff",
      x: 21,
      z: 12,
      width: 5,
      depth: 2,
      heightOffset: 0.16,
      buildable: false,
      isSmoothSurface: true,
    },
    {
      id: "aero-puente-central",
      name: "Puente Aéreo Central",
      type: "path",
      color: "#a7f3d0",
      x: 22,
      z: 8,
      width: 3,
      depth: 2,
      heightOffset: 0.22,
      buildable: true,
    },
    {
      id: "aero-parque-turbinas",
      name: "Parque de Turbinas Eólicas",
      type: "tech",
      color: "#f0fdf4",
      x: 2,
      z: 2,
      width: 20,
      depth: 12,
      heightOffset: 0.20,
      buildable: true,
    },
    {
      id: "aero-terminal",
      name: "Terminal AERO de Vuelo",
      type: "tech",
      color: "#e0f2fe",
      x: 25,
      z: 2,
      width: 21,
      depth: 12,
      heightOffset: 0.25,
      buildable: true,
    },
    {
      id: "aero-miradores-cielo",
      name: "Miradores del Cielo Escalonados",
      type: "terrain",
      color: "#a7f3d0",
      x: 25,
      z: 16,
      width: 21,
      depth: 14,
      heightOffset: 0.40,
      buildable: true,
    },
    {
      id: "aero-zona-libre",
      name: "Zona Libre AERO de Construcción",
      type: "grass",
      color: "#38bdf8",
      x: 2,
      z: 16,
      width: 20,
      depth: 14,
      heightOffset: 0.10,
      buildable: true,
    },
  ],
  decorations: [
    { id: "aero-wind-tower", type: "orbi-monument", x: 23, z: 13, scale: 1.5, color: "#00e5ff" },
    { id: "aero-turbine-1", type: "wind-turbine", x: 6, z: 5, scale: 1.4, color: "#00e5ff" },
    { id: "aero-turbine-2", type: "wind-turbine", x: 12, z: 4, scale: 1.3, color: "#38bdf8" },
    { id: "aero-turbine-3", type: "wind-turbine", x: 17, z: 7, scale: 1.2, color: "#34d399" },
    { id: "aero-weather-tower", type: "terminal-station", x: 30, z: 5, scale: 1.4, color: "#00e5ff" },
    { id: "aero-arch", type: "entrance-arch", x: 23, z: 28, scale: 1.4, color: "#0d9488" },
    { id: "aero-lookout-totem", type: "star-marker", x: 38, z: 20, scale: 1.4, color: "#22d3ee" },
  ],
  paths: [
    { id: "wind-stream-1", type: "straight", startX: 23, startZ: 2, endX: 23, endZ: 29, width: 2.0, color: "#00e5ff" },
    { id: "wind-stream-2", type: "straight", startX: 6, startZ: 15, endX: 41, endZ: 15, width: 1.8, color: "#38bdf8" },
  ],
  supportsCustomBuilding: false,
  metadata: {
    version: "v0.3.6a2-aero-thematic-world-48x32-wind-districts-lock",
    isPilotWorld: true,
    tierCount: 5,
  },
};

export function getAeroSubzoneAtCell(col: number, row: number): EnergyWorldSubzone | undefined {
  const districts = AERO_WORLD_DEFINITION.districts;
  for (let i = districts.length - 1; i >= 0; i--) {
    const s = districts[i];
    if (col >= s.x && col < s.x + s.width && row >= s.z && row < s.z + s.depth) {
      return s;
    }
  }
  return undefined;
}
