/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  EnergyWorldDefinition,
  EnergyWorldSubzone,
  HYDRO_PILOT_WORLD_DEFINITION,
  isHydroPilotCellActive,
} from './hydroPilotWorld';
import { AERO_WORLD_DEFINITION } from './aeroWorld';

export type { EnergyWorldDefinition, EnergyWorldSubzone };

export type EnergyWorldId =
  | "mesa-foton"
  | "mesa-hydro-world"
  | "mesa-aero"
  | "mesa-termo"
  | "mesa-magne"
  | "mesa-aton"
  | "mesa-kinetrix-world"
  | "mesa-h2nova"
  | "mesa-quantum-world"
  | "mesa-gaia";

const ALL_ENERGY_WORLD_IDS: Set<string> = new Set([
  "mesa-foton",
  "mesa-hydro-world",
  "mesa-aero",
  "mesa-termo",
  "mesa-magne",
  "mesa-aton",
  "mesa-kinetrix-world",
  "mesa-h2nova",
  "mesa-quantum-world",
  "mesa-gaia",
]);

/**
 * Registry of energy worlds (all standardized to 48x32 logical canvas size).
 * HYDRO is the fully resolved pilot world.
 */
export const ENERGY_WORLD_REGISTRY: Record<string, EnergyWorldDefinition> = {
  "mesa-hydro-world": HYDRO_PILOT_WORLD_DEFINITION,
  "mesa-aero": AERO_WORLD_DEFINITION,
  "mesa-foton": createDefaultEnergyWorldDef(
    "mesa-foton",
    "foton",
    "Mundo de Energía FOTÓN",
    "Energía Solar y Luminosa",
    "#fef08a",
    "#facc15"
  ),
  "mesa-termo": createDefaultEnergyWorldDef(
    "mesa-termo",
    "termo",
    "Mundo de Energía TERMO",
    "Energía Térmica y Geotérmica",
    "#fef2f2",
    "#fca5a5"
  ),
  "mesa-magne": createDefaultEnergyWorldDef(
    "mesa-magne",
    "magne",
    "Mundo de Energía MAGNE",
    "Energía Magnética y Electrones",
    "#faf5ff",
    "#e9d5ff"
  ),
  "mesa-aton": createDefaultEnergyWorldDef(
    "mesa-aton",
    "aton",
    "Mundo de Energía ATON",
    "Energía Atómica y Molecular",
    "#f0fdfa",
    "#99f6e4"
  ),
  "mesa-kinetrix-world": createDefaultEnergyWorldDef(
    "mesa-kinetrix-world",
    "kinetrix",
    "Mundo de Energía KINETRIX",
    "Energía Cinética y Movimiento",
    "#fff7ed",
    "#fed7aa"
  ),
  "mesa-h2nova": createDefaultEnergyWorldDef(
    "mesa-h2nova",
    "h2nova",
    "Mundo de Energía H2NOVA",
    "Energía de Hidrógeno Verde",
    "#ecfeff",
    "#a5f3fc"
  ),
  "mesa-quantum-world": createDefaultEnergyWorldDef(
    "mesa-quantum-world",
    "quantum",
    "Mundo de Energía QUANTUM",
    "Energía Cuántica",
    "#f8fafc",
    "#cbd5e1"
  ),
  "mesa-gaia": createDefaultEnergyWorldDef(
    "mesa-gaia",
    "gaia",
    "Mundo de Energía GAIA",
    "Energía Biomásica y Orgánica",
    "#f0fdf4",
    "#bbf7d0"
  ),
};

function createDefaultEnergyWorldDef(
  worldId: string,
  energyId: string,
  displayName: string,
  theme: string,
  baseColor: string,
  accentColor: string
): EnergyWorldDefinition {
  return {
    worldId,
    energyId,
    displayName: `${displayName} (32x24)`,
    nombre: displayName,
    theme,
    description: `Mundo temático de energía para la exploración de ${theme}.`,
    worldDescription: `Escenario temático con identidad visual de ${displayName}.`,
    logicalSize: { width: 32, depth: 24 },
    implementationStatus: "concept",
    rendererMode: "legacy-preserved",
    boardShape: "rectangle",
    palette: {
      base: baseColor,
      accent: accentColor,
      line: "#64748b",
      decoration: accentColor,
      border: "#334155",
    },
    lightingTheme: "solar",
    cameraPreset: {
      offsetRatioX: -0.28,
      offsetRatioY: 0.52,
      offsetRatioZ: 0.72,
      fov: 45,
    },
    activeCellMask: (col: number, row: number) => {
      // Standard 32x24 rounded-corner table boundary default for non-pilot energy worlds
      if (col < 0 || col >= 32 || row < 0 || row >= 24) return false;
      const isCorner =
        (row === 0 && col === 0) ||
        (row === 0 && col === 31) ||
        (row === 23 && col === 0) ||
        (row === 23 && col === 31);
      return !isCorner;
    },
    districts: [],
    decorations: [],
    supportsCustomBuilding: false,
    metadata: {
      version: "v0.3.6a1.1-energy-pilot-isolation-world-profile-sync-lock",
      isPilotWorld: false,
    },
  };
}

export interface WorldCameraPreset {
  offsetRatioX: number;
  offsetRatioY: number;
  offsetRatioZ: number;
  fov: number;
}

export interface ResolvedWorldProfile {
  worldId: string;
  implementationStatus: "concept" | "pilot" | "complete";
  rendererMode: "legacy-preserved" | "energy-framework" | "block-city";
  logicalColumns: number;
  logicalRows: number;
  visualColumns: number;
  visualRows: number;
  worldOrigin: { x: number; z: number };
  activeCellMask: boolean[][];
  footprintBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  cameraPreset: WorldCameraPreset;
  hudLabel: string;
}

export function resolveWorldProfile(worldId: string): ResolvedWorldProfile {
  const normalizedId = (worldId || "mesa-classic").trim();
  const def = getEnergyWorldDefinition(normalizedId);

  if (def) {
    if (def.rendererMode === "energy-framework" && def.implementationStatus === "pilot") {
      const cols = def.logicalSize.width;
      const rows = def.logicalSize.depth;
      const mask: boolean[][] = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => def.activeCellMask(c, r))
      );
      return {
        worldId: normalizedId,
        implementationStatus: def.implementationStatus,
        rendererMode: def.rendererMode,
        logicalColumns: cols,
        logicalRows: rows,
        visualColumns: cols,
        visualRows: rows,
        worldOrigin: { x: 0, z: 0 },
        activeCellMask: mask,
        footprintBounds: {
          minX: -cols / 2,
          maxX: cols / 2,
          minZ: -rows / 2,
          maxZ: rows / 2,
        },
        cameraPreset: {
          offsetRatioX: def.cameraPreset?.offsetRatioX ?? -0.28,
          offsetRatioY: def.cameraPreset?.offsetRatioY ?? 0.52,
          offsetRatioZ: def.cameraPreset?.offsetRatioZ ?? 0.72,
          fov: def.cameraPreset?.fov ?? 45,
        },
        hudLabel: `MESA: ${cols}x${rows}`,
      };
    } else {
      // Concept energy worlds must strictly use legacy-preserved 32x24!
      const cols = 32;
      const rows = 24;
      const mask: boolean[][] = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const isCorner =
            (r === 0 && c === 0) ||
            (r === 0 && c === cols - 1) ||
            (r === rows - 1 && c === 0) ||
            (r === rows - 1 && c === cols - 1);
          return !isCorner;
        })
      );
      return {
        worldId: normalizedId,
        implementationStatus: "concept",
        rendererMode: "legacy-preserved",
        logicalColumns: cols,
        logicalRows: rows,
        visualColumns: cols,
        visualRows: rows,
        worldOrigin: { x: 0, z: 0 },
        activeCellMask: mask,
        footprintBounds: {
          minX: -cols / 2,
          maxX: cols / 2,
          minZ: -rows / 2,
          maxZ: rows / 2,
        },
        cameraPreset: {
          offsetRatioX: -0.28,
          offsetRatioY: 0.52,
          offsetRatioZ: 0.72,
          fov: 45,
        },
        hudLabel: `MESA: ${cols}x${rows}`,
      };
    }
  }

  // Handle Block City
  if (normalizedId === "mesa-block-city") {
    const cols = 48;
    const rows = 32;
    const mask: boolean[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, () => true)
    );
    return {
      worldId: normalizedId,
      implementationStatus: "complete",
      rendererMode: "block-city",
      logicalColumns: cols,
      logicalRows: rows,
      visualColumns: cols,
      visualRows: rows,
      worldOrigin: { x: 0, z: 0 },
      activeCellMask: mask,
      footprintBounds: {
        minX: -cols / 2,
        maxX: cols / 2,
        minZ: -rows / 2,
        maxZ: rows / 2,
      },
      cameraPreset: {
        offsetRatioX: -0.28,
        offsetRatioY: 0.52,
        offsetRatioZ: 0.72,
        fov: 45,
      },
      hudLabel: `MESA: ${cols}x${rows}`,
    };
  }

  // Fallback standard / 12x12 scenarios
  const is12x12 = ["prado-creativo", "ruta-kinetrix", "bahia-hydro", "estacion-quantum", "mesa-modular-vacia"].includes(normalizedId);
  const cols = is12x12 ? 12 : 32;
  const rows = is12x12 ? 12 : 24;

  const mask: boolean[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (cols === 32 && rows === 24) {
        const isCorner =
          (r === 0 && c === 0) ||
          (r === 0 && c === cols - 1) ||
          (r === rows - 1 && c === 0) ||
          (r === rows - 1 && c === cols - 1);
        return !isCorner;
      }
      return true;
    })
  );

  return {
    worldId: normalizedId,
    implementationStatus: "complete",
    rendererMode: "legacy-preserved",
    logicalColumns: cols,
    logicalRows: rows,
    visualColumns: cols,
    visualRows: rows,
    worldOrigin: { x: 0, z: 0 },
    activeCellMask: mask,
    footprintBounds: {
      minX: -cols / 2,
      maxX: cols / 2,
      minZ: -rows / 2,
      maxZ: rows / 2,
    },
    cameraPreset: {
      offsetRatioX: -0.28,
      offsetRatioY: 0.52,
      offsetRatioZ: 0.72,
      fov: 45,
    },
    hudLabel: `MESA: ${cols}x${rows}`,
  };
}

export function isEnergyWorld(worldId: string): boolean {
  if (!worldId) return false;
  const normalized = worldId.trim();
  return ALL_ENERGY_WORLD_IDS.has(normalized);
}

export function getEnergyWorldDefinition(worldId: string): EnergyWorldDefinition | undefined {
  if (!worldId) return undefined;
  return ENERGY_WORLD_REGISTRY[worldId.trim()];
}

export function isEnergyWorldCellActive(worldId: string, col: number, row: number): boolean {
  const profile = resolveWorldProfile(worldId);
  const c = Math.floor(col);
  const r = Math.floor(row);
  if (c < 0 || c >= profile.logicalColumns || r < 0 || r >= profile.logicalRows) {
    return false;
  }
  return profile.activeCellMask[r]?.[c] ?? false;
}

export function getEnergyWorldCameraPreset(worldId: string) {
  const def = getEnergyWorldDefinition(worldId);
  return def?.cameraPreset || {
    offsetRatioX: -0.28,
    offsetRatioY: 0.52,
    offsetRatioZ: 0.72,
    fov: 45,
  };
}
