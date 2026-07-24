/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface representing a conceptual playground or baseplate theme
 * to prepare ORBI Blocks Kids for future scenario expansions.
 */
export interface BaseplateScenarioDefinition {
  id: string;
  nameKey: string;
  theme: 'nature' | 'aquatic' | 'cosmic' | 'urban';
  colors: {
    baseplateColor: string;
    rimColor: string;
    studColor: string;
    accentColor: string;
  };
  layout: {
    width: number;
    depth: number;
    height: number;
  };
  zones: {
    id: string;
    name: string;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    color: string;
    energyType?: string;
  }[];
  relief: {
    type: 'flat' | 'hills' | 'craters' | 'waves';
    maxAmplitude: number;
    resolution: number;
  };
  boardConnectors: {
    enabled: boolean;
    diameter: number;
    height: number;
    pattern: 'full' | 'border' | 'checkered';
  };
  visualElements: {
    type: 'tree' | 'cloud' | 'flag' | 'satellite' | 'corals';
    x: number;
    y: number;
    scale: number;
  }[];
}

/**
 * Initial registry of thematic scenarios ready to be loaded by the builder.
 */
export const SCENARIO_REGISTRY: BaseplateScenarioDefinition[] = [
  {
    id: 'valle_viento',
    nameKey: 'Valle del Viento',
    theme: 'nature',
    colors: {
      baseplateColor: '#0f9f72', // fresh green
      rimColor: '#d97706',       // warm wooden rim
      studColor: '#10b981',      // bright emerald
      accentColor: '#34d399'     // soft pastel green
    },
    layout: {
      width: 12,
      depth: 12,
      height: 0.5
    },
    zones: [
      { id: 'wind_farm_zone', name: 'Zona Eólica', minX: 1, minY: 1, maxX: 5, maxY: 11, color: '#e0f2fe', energyType: 'aero' },
      { id: 'forest_zone', name: 'Bosque Sagrado', minX: 7, minY: 2, maxX: 11, maxY: 10, color: '#dcfce7', energyType: 'gaia' }
    ],
    relief: {
      type: 'hills',
      maxAmplitude: 0.2,
      resolution: 32
    },
    boardConnectors: {
      enabled: true,
      diameter: 0.24,
      height: 0.06,
      pattern: 'full'
    },
    visualElements: [
      { type: 'tree', x: 8, y: 3, scale: 1.2 },
      { type: 'tree', x: 10, y: 8, scale: 0.9 },
      { type: 'cloud', x: 3, y: 10, scale: 1.5 }
    ]
  },
  {
    id: 'bahia_coral',
    nameKey: 'Bahía de Coral',
    theme: 'aquatic',
    colors: {
      baseplateColor: '#0284c7', // ocean blue
      rimColor: '#0f172a',       // obsidian deep blue/black
      studColor: '#0ea5e9',      // electric cyan
      accentColor: '#38bdf8'     // sky blue
    },
    layout: {
      width: 12,
      depth: 12,
      height: 0.4
    },
    zones: [
      { id: 'reef_zone', name: 'Arrecife de Coral', minX: 0, minY: 0, maxX: 6, maxY: 12, color: '#fbcfe8', energyType: 'hydro' },
      { id: 'shallow_zone', name: 'Aguas Someras', minX: 7, minY: 0, maxX: 12, maxY: 12, color: '#e0f2fe', energyType: 'foton' }
    ],
    relief: {
      type: 'waves',
      maxAmplitude: 0.15,
      resolution: 32
    },
    boardConnectors: {
      enabled: true,
      diameter: 0.24,
      height: 0.06,
      pattern: 'checkered'
    },
    visualElements: [
      { type: 'corals', x: 2, y: 2, scale: 1.0 },
      { type: 'corals', x: 4, y: 9, scale: 1.3 }
    ]
  },
  {
    id: 'estacion_cosmica',
    nameKey: 'Estación Cósmica',
    theme: 'cosmic',
    colors: {
      baseplateColor: '#1e1b4b', // deep cosmic indigo
      rimColor: '#4f46e5',       // neon cosmic purple/indigo
      studColor: '#4338ca',      // dark purple
      accentColor: '#818cf8'     // lavender glow
    },
    layout: {
      width: 12,
      depth: 12,
      height: 0.6
    },
    zones: [
      { id: 'launch_pad', name: 'Plataforma de Despegue', minX: 2, minY: 2, maxX: 10, maxY: 6, color: '#e0e7ff', energyType: 'aton' },
      { id: 'crater_exploration', name: 'Cráter de Helio-3', minX: 1, minY: 7, maxX: 11, maxY: 11, color: '#faf5ff', energyType: 'quantum' }
    ],
    relief: {
      type: 'craters',
      maxAmplitude: 0.3,
      resolution: 48
    },
    boardConnectors: {
      enabled: true,
      diameter: 0.24,
      height: 0.06,
      pattern: 'border'
    },
    visualElements: [
      { type: 'satellite', x: 5, y: 5, scale: 1.5 },
      { type: 'flag', x: 8, y: 8, scale: 1.0 }
    ]
  }
];
