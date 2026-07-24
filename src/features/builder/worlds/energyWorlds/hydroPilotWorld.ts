/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ScenarioDecoration, ScenarioPathLayout } from '../../scenarios/baseplateScenarioRegistry';

export interface EnergyWorldSubzone {
  id: string;
  name: string;
  type: "sand" | "water" | "grass" | "tech" | "path" | "terrain" | "modular";
  color: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  heightOffset?: number;
  buildable?: boolean;
  isSmoothSurface?: boolean;
}

export type EnergyWorldImplementationStatus = "concept" | "pilot" | "complete";
export type EnergyWorldRendererMode = "legacy-preserved" | "energy-framework";

export interface EnergyWorldDefinition {
  worldId: string;
  energyId: string;
  displayName: string;
  nombre: string;
  theme: string;
  description: string;
  worldDescription: string;
  logicalSize: { width: number; depth: number };
  implementationStatus: EnergyWorldImplementationStatus;
  rendererMode: EnergyWorldRendererMode;
  boardShape: "organic" | "circle" | "oval" | "hexagon" | "polygon" | "ring" | "rectangle" | "custom";
  palette: {
    base: string;
    accent: string;
    line: string;
    decoration: string;
    border: string;
    water?: string;
    foam?: string;
    bank?: string;
  };
  lightingTheme: string;
  fogTheme?: {
    color: string;
    density: number;
  };
  cameraPreset?: {
    offsetRatioX?: number;
    offsetRatioY?: number;
    offsetRatioZ?: number;
    fov?: number;
  };
  activeCellMask: (col: number, row: number) => boolean;
  districts: EnergyWorldSubzone[];
  decorations: ScenarioDecoration[];
  paths?: ScenarioPathLayout['paths'];
  supportsCustomBuilding: boolean;
  metadata?: {
    version: string;
    isPilotWorld?: boolean;
    tierCount?: number;
  };
}

/**
 * Checks if a cell (col, row) is active in the 48x32 Hydro Pilot Energy World.
 * Smooth water canals, smooth bridges, and outer water edges return false (non-buildable).
 * Islands, platforms, docks, and buildable plazas return true (buildable stud cells).
 */
export function isHydroPilotCellActive(col: number, row: number, maxCols = 48, maxRows = 32): boolean {
  if (col < 0 || col >= maxCols || row < 0 || row >= maxRows) {
    return false;
  }

  // 1. Organic outer border trimming (corner drop-offs)
  const isFarCorner =
    (col <= 2 && row <= 2) ||
    (col >= maxCols - 3 && row <= 2) ||
    (col <= 2 && row >= maxRows - 3) ||
    (col >= maxCols - 3 && row >= maxRows - 3);
  if (isFarCorner) return false;

  // 2. Main North-South Water Canal (cols 21 to 24)
  const isMainNSCanal = col >= 21 && col <= 24;

  // 3. Main East-West Water Canal (rows 12 to 15)
  const isMainEWCanal = row >= 12 && row <= 15;

  // 4. Smooth Bridges across canals (non-buildable smooth surfaces)
  const isSmoothBridgeNS = col >= 21 && col <= 24 && row >= 10 && row <= 11;
  const isSmoothBridgeEW = row >= 12 && row <= 15 && col >= 21 && col <= 24;
  const isSmoothDamZone = col >= 21 && col <= 24 && row >= 20 && row <= 22;

  // Water surfaces, smooth bridges, and dam zones are non-buildable (no studs)
  if (isMainNSCanal || isMainEWCanal || isSmoothBridgeNS || isSmoothBridgeEW || isSmoothDamZone) {
    // Only exception: Central Plaza Hub (c: 21..24, r: 8..9 elevated island connection)
    if (col >= 21 && col <= 24 && row >= 8 && row <= 9) {
      return true;
    }
    return false;
  }

  // 5. Active Buildable Stud Islands & Platforms:
  // - Isla Norte (c: 3..20, r: 2..11)
  // - Isla Sur (c: 3..20, r: 16..29)
  // - Muelle Puerto (c: 25..44, r: 2..11)
  // - Isla Este (c: 25..44, r: 16..29)
  const isIslaNorte = col >= 3 && col <= 20 && row >= 2 && row <= 11;
  const isIslaSur = col >= 3 && col <= 20 && row >= 16 && row <= 29;
  const isPuertoMuelle = col >= 25 && col <= 44 && row >= 2 && row <= 11;
  const isIslaEste = col >= 25 && col <= 44 && row >= 16 && row <= 29;

  return isIslaNorte || isIslaSur || isPuertoMuelle || isIslaEste;
}

export const HYDRO_PILOT_WORLD_DEFINITION: EnergyWorldDefinition = {
  worldId: "mesa-hydro-world",
  energyId: "hydro",
  displayName: "Mundo de Energía HYDRO (48x32)",
  nombre: "Mundo de Energía HYDRO",
  theme: "Energía Hidráulica, Canales e Islas",
  description: "Archipiélago cristalino 48x32 con canales de agua, compuertas lúdicas e islas de construcción de alto impacto.",
  worldDescription: "Un vibrante mundo acuático estructurado en 48x32 con canales fluidos, islas elevadas, puente central y zona de puerto lúdico.",
  logicalSize: { width: 48, depth: 32 },
  implementationStatus: "pilot",
  rendererMode: "energy-framework",
  boardShape: "organic",
  palette: {
    base: "#0ea5e9",       // Cyan sky water base
    accent: "#38bdf8",     // Clear blue studs
    line: "#0284c7",       // Deep sky grid lines
    decoration: "#67e8f9", // Turquoise highlights
    border: "#1e40af",     // Deep ocean rim
    water: "#0284c7",      // Canal water color
    foam: "#e0f2fe",       // White water foam
    bank: "#38bdf8",       // Island bank color
  },
  lightingTheme: "hydro-deep",
  fogTheme: {
    color: "#0c4a6e",
    density: 0.018,
  },
  cameraPreset: {
    offsetRatioX: -0.28,
    offsetRatioY: 0.52,
    offsetRatioZ: 0.72,
    fov: 45,
  },
  activeCellMask: (col, row) => isHydroPilotCellActive(col, row, 48, 32),
  districts: [
    {
      id: "hydro-canal-principal",
      name: "Canal Principal Hydro",
      type: "water",
      color: "#0284c7",
      x: 21,
      z: 0,
      width: 4,
      depth: 32,
      heightOffset: 0,
      buildable: false,
    },
    {
      id: "hydro-canal-transversal",
      name: "Canal Estuario Este-Oeste",
      type: "water",
      color: "#06b6d4",
      x: 0,
      z: 12,
      width: 48,
      depth: 4,
      heightOffset: 0,
      buildable: false,
    },
    {
      id: "hydro-isla-norte",
      name: "Isla Norte del Reactor",
      type: "tech",
      color: "#0ea5e9",
      x: 3,
      z: 2,
      width: 18,
      depth: 10,
      heightOffset: 0.12,
      buildable: true,
    },
    {
      id: "hydro-isla-sur",
      name: "Isla Sur Villa Marina",
      type: "grass",
      color: "#38bdf8",
      x: 3,
      z: 16,
      width: 18,
      depth: 14,
      heightOffset: 0.08,
      buildable: true,
    },
    {
      id: "hydro-puerto-muelle",
      name: "Puerto Muelle Estación",
      type: "tech",
      color: "#06b6d4",
      x: 25,
      z: 2,
      width: 20,
      depth: 10,
      heightOffset: 0.10,
      buildable: true,
    },
    {
      id: "hydro-isla-este",
      name: "Isla Este de Construcción Libre",
      type: "terrain",
      color: "#0284c7",
      x: 25,
      z: 16,
      width: 20,
      depth: 14,
      heightOffset: 0.16,
      buildable: true,
    },
    {
      id: "hydro-nodo-central",
      name: "Plaza Central Hydro",
      type: "tech",
      color: "#67e8f9",
      x: 21,
      z: 8,
      width: 4,
      depth: 2,
      heightOffset: 0.20,
      buildable: true,
    },
    {
      id: "hydro-puente-smooth",
      name: "Gran Puente Liso Central",
      type: "path",
      color: "#e0f2fe",
      x: 21,
      z: 10,
      width: 4,
      depth: 2,
      heightOffset: 0.18,
      buildable: false,
      isSmoothSurface: true,
    },
    {
      id: "hydro-represa-smooth",
      name: "Compuerta Represa Hydro",
      type: "path",
      color: "#0284c7",
      x: 21,
      z: 20,
      width: 4,
      depth: 3,
      heightOffset: 0.22,
      buildable: false,
      isSmoothSurface: true,
    },
  ],
  decorations: [
    { id: "hydro-water-tower", type: "water-tower", x: 40, z: 5, scale: 1.4 },
    { id: "hydro-dam", type: "entrance-arch", x: 23, z: 21, scale: 1.3, color: "#0284c7" },
    { id: "hydro-bridge", type: "bridge-wide", x: 23, z: 11, scale: 1.5, color: "#38bdf8" },
    { id: "hydro-station", type: "terminal-station", x: 8, z: 5, scale: 1.4, color: "#0ea5e9" },
    { id: "hydro-fountain", type: "fountain", x: 23, z: 17, scale: 1.2, color: "#67e8f9" },
    { id: "hydro-ripple-1", type: "water-ripple", x: 12, z: 13.5, scale: 1.2, color: "#ffffff" },
    { id: "hydro-ripple-2", type: "water-ripple", x: 35, z: 13.5, scale: 1.2, color: "#ffffff" },
  ],
  paths: [
    { id: "canal-flow-1", type: "straight", startX: 23, startZ: 1, endX: 23, endZ: 31, width: 2.0, color: "#00f2ff" },
  ],
  supportsCustomBuilding: false,
  metadata: {
    version: "v0.3.6a1.1-energy-pilot-isolation-world-profile-sync-lock",
    isPilotWorld: true,
    tierCount: 4,
  },
};

export function getHydroSubzoneAtCell(col: number, row: number): EnergyWorldSubzone | undefined {
  const districts = HYDRO_PILOT_WORLD_DEFINITION.districts;
  for (let i = districts.length - 1; i >= 0; i--) {
    const s = districts[i];
    if (col >= s.x && col < s.x + s.width && row >= s.z && row < s.z + s.depth) {
      return s;
    }
  }
  return undefined;
}
