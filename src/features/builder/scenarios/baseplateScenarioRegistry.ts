/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ScenarioZone = {
  id: string;
  name: string;
  type: "sand" | "water" | "grass" | "tech" | "path" | "terrain" | "modular";
  color: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  heightOffset?: number; // Soft platform relief
};

export type ScenarioPathLayout = {
  paths: {
    id: string;
    type: "straight" | "curve";
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    width: number;
    color: string;
  }[];
};

export type ScenarioDecoration = {
  id: string;
  type: "tree" | "flower" | "quantum-pad" | "water-ripple" | "kinetic-arrow" | "star-marker" | "bridge-wide" | "bridge-pedestrian" | "lighthouse" | "house-small" | "central-building" | "terminal-station" | "entrance-arch" | "fountain" | "wind-turbine" | "water-tower" | "orbi-monument";
  x: number;
  z: number;
  scale: number;
  color?: string;
};

export type BaseplateScenarioDefinition = {
  id: string;
  name: string;
  nombre: string; // Dynamic Spanish name
  theme: string;
  description: string;
  boardType: "classic" | "path" | "terrain" | "modular";
  gridWidth: number;
  gridDepth: number;
  baseHeight: number;
  studStyle: "orbi-maxi";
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
  zones: ScenarioZone[];
  pathLayout?: ScenarioPathLayout;
  decorations?: ScenarioDecoration[];
  supportsCustomBuilding: boolean;

  // Master 3A Registry Properties
  energyId?: string;
  category: "basic" | "physical" | "energy-world";
  boardShape: "square" | "rectangle" | "circle" | "oval" | "hexagon" | "organic";
  width: number;
  depth: number;
  borderThickness: number;
  paths?: ScenarioPathLayout['paths'];
  studColorStrategy: "uniform" | "zone-matched" | "path-matched" | "energy-matched" | "hybrid";
  lightingTheme: string;
  fogTheme?: {
    color: string;
    density: number;
  };
  worldDescription: string;
};

// Base Data Model for User Custom Baseplate Construction (Open-world foundation)
export type BaseTileInstance = {
  id: string;
  x: number;
  z: number;
  type: "grass" | "sand" | "water" | "tech" | "modular";
  color: string;
};

export type PathInstance = {
  id: string;
  type: "straight" | "curve";
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
};

export type ZoneInstance = {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  type: "sand" | "water" | "grass" | "tech";
};

export type DecorationInstance = {
  id: string;
  type: "tree" | "flower" | "quantum-pad" | "water-ripple" | "kinetic-arrow";
  x: number;
  z: number;
};

export type CustomBaseplateProject = {
  id: string;
  name: string;
  width: number;
  depth: number;
  tiles: BaseTileInstance[];
  paths: PathInstance[];
  zones: ZoneInstance[];
  decorations: DecorationInstance[];
};

// Official Scenarios Registry
export const BASEPLATE_SCENARIOS: BaseplateScenarioDefinition[] = [
  {
    id: "mesa-classic",
    name: "Mesa Orbi Clásica",
    nombre: "Mesa Orbi Clásica",
    theme: "Construcción Libre",
    description: "Tablero verde tradicional ORBI con anillos concéntricos multitemáticos en degradé, vivo, dinámico y lleno de contraste que cubre el footprint 32x24 completo.",
    boardType: "classic",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#10b981",       // vibrant green
      accent: "#047857",     // emerald line helper
      line: "#059669",
      decoration: "#10b981",
      border: "#d97706",     // wood border
    },
    zones: [
      { id: "zone-classic-ring1", name: "Anillo Exterior (Magne)", type: "tech", color: "#a855f7", x: 0, z: 0, width: 32, depth: 24 },
      { id: "zone-classic-ring2", name: "Anillo Exterior-Medio (Hydro)", type: "water", color: "#0284c7", x: 3, z: 2, width: 26, depth: 20 },
      { id: "zone-classic-ring3", name: "Anillo Medio (Aton)", type: "grass", color: "#22c55e", x: 6, z: 5, width: 20, depth: 14 },
      { id: "zone-classic-ring4", name: "Anillo Interior (Termo)", type: "sand", color: "#f97316", x: 10, z: 8, width: 12, depth: 8 },
      { id: "zone-classic-core", name: "Núcleo Orbi (Foton)", type: "grass", color: "#facc15", x: 13, z: 10, width: 6, depth: 4 }
    ],
    supportsCustomBuilding: false,
    category: "basic",
    boardShape: "rectangle",
    width: 32,
    depth: 24,
    borderThickness: 0.3,
    paths: [],
    studColorStrategy: "zone-matched",
    lightingTheme: "classic",
    worldDescription: "Tablero básico tradicional ORBI rediseñado con 4 anillos concéntricos multitemáticos sobre el footprint activo 32x24 completo."
  },
  {
    id: "mesa-block-city",
    name: "ORBI BLOCK CITY",
    nombre: "ORBI BLOCK CITY",
    theme: "Ciudad de Bloques Infantil",
    description: "Una pequeña ciudad de bloques con calles, parques, colinas de terraza y zonas libres de construcción.",
    boardType: "terrain",
    gridWidth: 48,
    gridDepth: 32,
    baseHeight: 0.5,
    studStyle: "orbi-maxi",
    palette: {
      base: "#10b981",       // vibrant green
      accent: "#facc15",     // yellow studs for roads / accents
      line: "#047857",       // dark green line helper
      decoration: "#22c55e",
      border: "#b45309",     // brown border
    },
    zones: [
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
    ],
    pathLayout: {
      paths: [
        { id: "city-road-h", type: "straight", startX: 2, startZ: 14.5, endX: 46, endZ: 14.5, width: 2.0, color: "#475569" },
        { id: "city-road-v", type: "straight", startX: 23.5, startZ: 0, endX: 23.5, endZ: 32, width: 2.0, color: "#475569" }
      ]
    },
    decorations: [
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

      // Canal water ripples (2 required)
      { id: "city-ripple-canal-1", type: "water-ripple", x: 10.5, z: 8.0, scale: 1.5, color: "#ffffff" },
      { id: "city-ripple-canal-2", type: "water-ripple", x: 10.5, z: 26.0, scale: 1.5, color: "#ffffff" },
      { id: "city-ripple-canal-3", type: "water-ripple", x: 10.5, z: 18.0, scale: 1.2, color: "#ffffff" },

      // Bridges (at least 2 required, scaled up for better road integration)
      { id: "city-bridge-principal", type: "bridge-wide", x: 10.5, z: 14.5, scale: 1.4, color: "#f97316" },
      { id: "city-bridge-peatonal", type: "bridge-pedestrian", x: 10.5, z: 22.0, scale: 1.4, color: "#eab308" }
    ],
    supportsCustomBuilding: false,
    category: "physical",
    boardShape: "organic",
    width: 48,
    depth: 32,
    borderThickness: 0.4,
    paths: [
      { id: "city-road-h", type: "straight", startX: 2, startZ: 14.5, endX: 46, endZ: 14.5, width: 2.0, color: "#475569" },
      { id: "city-road-v", type: "straight", startX: 23.5, startZ: 0, endX: 23.5, endZ: 32, width: 2.0, color: "#475569" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "classic",
    worldDescription: "Una pequeña ciudad de bloques con calles, parques, colinas de terraza y zonas libres de construcción."
  },
  {
    id: "mesa-fisica-orbi",
    name: "Mesa ORBI",
    nombre: "Mesa ORBI",
    theme: "Mesa Insignia ORBI",
    description: "Mesa insignia del universo ORBI compuesta por 9 recuadros energéticos en matriz 3x3 que cubren la mesa completa 32x24 y un circuito integrador de 2 carriles.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.45,
    studStyle: "orbi-maxi",
    palette: {
      base: "#a855f7",
      accent: "#7e22ce",
      line: "#c084fc",
      decoration: "#fbbf24",
      border: "#6b21a8",
    },
    zones: [
      { id: "orbi-q1-foton", name: "Cuadrante Foton", type: "tech", color: "#facc15", x: 0, z: 0, width: 11, depth: 8 },
      { id: "orbi-q2-hydro", name: "Cuadrante Hydro", type: "water", color: "#0284c7", x: 11, z: 0, width: 10, depth: 8 },
      { id: "orbi-q3-aero", name: "Cuadrante Aero", type: "grass", color: "#38bdf8", x: 21, z: 0, width: 11, depth: 8 },
      { id: "orbi-q4-termo", name: "Cuadrante Termo", type: "sand", color: "#f97316", x: 0, z: 8, width: 11, depth: 8 },
      { id: "orbi-q5-magne", name: "Cuadrante Magne (Centro)", type: "tech", color: "#a855f7", x: 11, z: 8, width: 10, depth: 8 },
      { id: "orbi-q6-aton", name: "Cuadrante Aton", type: "grass", color: "#22c55e", x: 21, z: 8, width: 11, depth: 8 },
      { id: "orbi-q7-kinetrix", name: "Cuadrante Kinetrix", type: "sand", color: "#ef4444", x: 0, z: 16, width: 11, depth: 8 },
      { id: "orbi-q8-h2nova", name: "Cuadrante H2Nova", type: "water", color: "#10b981", x: 11, z: 16, width: 10, depth: 8 },
      { id: "orbi-q9-quantum", name: "Cuadrante Quantum", type: "tech", color: "#6366f1", x: 21, z: 16, width: 11, depth: 8 }
    ],
    pathLayout: {
      paths: [
        { id: "orbi-circuit-lane1-h", type: "straight", startX: 0, startZ: 8, endX: 32, endZ: 8, width: 1.2, color: "#ffffff" },
        { id: "orbi-circuit-lane2-h", type: "straight", startX: 0, startZ: 16, endX: 32, endZ: 16, width: 1.2, color: "#e2e8f0" },
        { id: "orbi-circuit-lane1-v", type: "straight", startX: 11, startZ: 0, endX: 11, endZ: 24, width: 1.2, color: "#ffffff" },
        { id: "orbi-circuit-lane2-v", type: "straight", startX: 21, startZ: 0, endX: 21, endZ: 24, width: 1.2, color: "#e2e8f0" }
      ]
    },
    decorations: [
      { id: "orbi-monument-center", type: "orbi-monument", x: 16, z: 12, scale: 1.8, color: "#a855f7" },
      { id: "orbi-star-q1", type: "star-marker", x: 5, z: 4, scale: 1.1, color: "#facc15" },
      { id: "orbi-star-q9", type: "star-marker", x: 26, z: 20, scale: 1.1, color: "#6366f1" }
    ],
    supportsCustomBuilding: false,
    category: "physical",
    boardShape: "rectangle",
    width: 32,
    depth: 24,
    borderThickness: 0.4,
    paths: [
      { id: "orbi-circuit-lane1-h", type: "straight", startX: 0, startZ: 8, endX: 32, endZ: 8, width: 1.2, color: "#ffffff" },
      { id: "orbi-circuit-lane2-h", type: "straight", startX: 0, startZ: 16, endX: 32, endZ: 16, width: 1.2, color: "#e2e8f0" },
      { id: "orbi-circuit-lane1-v", type: "straight", startX: 11, startZ: 0, endX: 11, endZ: 24, width: 1.2, color: "#ffffff" },
      { id: "orbi-circuit-lane2-v", type: "straight", startX: 21, startZ: 0, endX: 21, endZ: 24, width: 1.2, color: "#e2e8f0" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "classic",
    worldDescription: "Mesa insignia del universo ORBI compuesta por 9 recuadros energéticos en matriz 3x3 y un circuito integrador de 2 carriles sobre el footprint 32x24 completo."
  },
  {
    id: "prado-creativo",
    name: "Prado Creativo",
    nombre: "Prado Creativo",
    theme: "Aventura Natural",
    description: "Un valle amigable con colinas suaves de arena, senderos curvos y flores silvestres.",
    boardType: "terrain",
    gridWidth: 12,
    gridDepth: 12,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#22c55e",       // bright green
      accent: "#eab308",     // warm sand accent
      line: "#15803d",
      decoration: "#ec4899", // pink flowers
      border: "#166534",     // forest green border
    },
    zones: [
      { id: "prado-sand-1", name: "Sector Arena de Juego", type: "sand", color: "#fef08a", x: 1, z: 1, width: 4, depth: 4 },
      { id: "prado-hill-1", name: "Plataforma Elevada", type: "grass", color: "#4ade80", x: 8, z: 2, width: 3, depth: 3, heightOffset: 0.08 }
    ],
    pathLayout: {
      paths: [
        { id: "prado-path-1", type: "straight", startX: 0, startZ: 6, endX: 12, endZ: 6, width: 1.5, color: "#f59e0b" },
        { id: "prado-path-2", type: "curve", startX: 6, startZ: 6, endX: 9, endZ: 10, width: 1.2, color: "#eab308" }
      ]
    },
    decorations: [
      { id: "prado-dec-tree-1", type: "tree", x: 9.5, z: 1.5, scale: 1.1, color: "#15803d" },
      { id: "prado-dec-flower-1", type: "flower", x: 2.5, z: 8.5, scale: 0.9, color: "#ec4899" },
      { id: "prado-dec-flower-2", type: "flower", x: 3.5, z: 9.5, scale: 1.0, color: "#a855f7" },
      { id: "prado-dec-tree-2", type: "tree", x: 10.5, z: 9.5, scale: 1.2, color: "#166534" }
    ],
    supportsCustomBuilding: false,
    category: "basic",
    boardShape: "square",
    width: 12,
    depth: 12,
    borderThickness: 0.3,
    paths: [
      { id: "prado-path-1", type: "straight", startX: 0, startZ: 6, endX: 12, endZ: 6, width: 1.5, color: "#f59e0b" },
      { id: "prado-path-2", type: "curve", startX: 6, startZ: 6, endX: 9, endZ: 10, width: 1.2, color: "#eab308" }
    ],
    studColorStrategy: "hybrid",
    lightingTheme: "sunset",
    worldDescription: "Un valle amigable con colinas suaves de arena, senderos curvos y flores silvestres."
  },
  {
    id: "ruta-kinetrix",
    name: "Ruta Kinetrix",
    nombre: "Ruta Kinetrix",
    theme: "Velocidad y Movimiento",
    description: "Calles, pistas de lanzamiento y marcas de flechas diseñadas para conectar ruedas, rampas y móviles.",
    boardType: "path",
    gridWidth: 12,
    gridDepth: 12,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#475569",       // dark slate street
      accent: "#f59e0b",     // warning yellow stripes
      line: "#334155",
      decoration: "#38bdf8", // energetic blue
      border: "#1e293b",     // black rubber border
    },
    zones: [
      { id: "kinetrix-pad-left", name: "Estación de Garaje", type: "tech", color: "#64748b", x: 1, z: 1, width: 3, depth: 3 },
      { id: "kinetrix-pad-right", name: "Zona de Testeo", type: "tech", color: "#64748b", x: 8, z: 8, width: 3, depth: 3 }
    ],
    pathLayout: {
      paths: [
        { id: "kinetrix-main-street", type: "straight", startX: 0, startZ: 4, endX: 12, endZ: 8, width: 2.0, color: "#1e293b" },
        { id: "kinetrix-loop-1", type: "curve", startX: 3, startZ: 4, endX: 8, endZ: 4, width: 1.5, color: "#f59e0b" }
      ]
    },
    decorations: [
      { id: "kinetrix-dec-arrow-1", type: "kinetic-arrow", x: 3.0, z: 6.0, scale: 1.0, color: "#f59e0b" },
      { id: "kinetrix-dec-arrow-2", type: "kinetic-arrow", x: 9.0, z: 6.5, scale: 1.0, color: "#38bdf8" }
    ],
    supportsCustomBuilding: false,
    category: "physical",
    boardShape: "square",
    width: 12,
    depth: 12,
    borderThickness: 0.3,
    paths: [
      { id: "kinetrix-main-street", type: "straight", startX: 0, startZ: 4, endX: 12, endZ: 8, width: 2.0, color: "#1e293b" },
      { id: "kinetrix-loop-1", type: "curve", startX: 3, startZ: 4, endX: 8, endZ: 4, width: 1.5, color: "#f59e0b" }
    ],
    studColorStrategy: "hybrid",
    lightingTheme: "neon",
    worldDescription: "Calles, pistas de lanzamiento y marcas de flechas diseñadas para conectar ruedas, rampas y móviles."
  },
  {
    id: "bahia-hydro",
    name: "Bahía Hydro",
    nombre: "Bahía Hydro",
    theme: "Exploración Marina",
    description: "Un archipiélago divertido con zonas de agua profunda azul, muelles de madera y orillas arenosas.",
    boardType: "terrain",
    gridWidth: 12,
    gridDepth: 12,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#0ea5e9",       // turquoise water
      accent: "#fef08a",     // pale yellow sand
      line: "#0284c7",
      decoration: "#38bdf8", // wave sparkles
      border: "#0369a1",     // blue ocean rim
    },
    zones: [
      { id: "hydro-water-center", name: "Canal Central de Agua", type: "water", color: "#0284c7", x: 4, z: 0, width: 4, depth: 12 },
      { id: "hydro-dock-left", name: "Muelle Oeste", type: "modular", color: "#b45309", x: 1, z: 4, width: 3, depth: 4 },
      { id: "hydro-dock-right", name: "Muelle Este", type: "modular", color: "#b45309", x: 8, z: 4, width: 3, depth: 4 }
    ],
    decorations: [
      { id: "hydro-dec-ripple-1", type: "water-ripple", x: 6.0, z: 3.0, scale: 1.2, color: "#ffffff" },
      { id: "hydro-dec-ripple-2", type: "water-ripple", x: 6.0, z: 9.0, scale: 1.0, color: "#ffffff" },
      { id: "hydro-dec-flower-1", type: "flower", x: 9.5, z: 1.5, scale: 0.8, color: "#fbbf24" }
    ],
    supportsCustomBuilding: false,
    category: "basic",
    boardShape: "square",
    width: 12,
    depth: 12,
    borderThickness: 0.3,
    paths: [],
    studColorStrategy: "zone-matched",
    lightingTheme: "sunset",
    worldDescription: "Un archipiélago divertido con zonas de agua profunda azul, muelles de madera y orillas arenosas."
  },
  {
    id: "estacion-quantum",
    name: "Estación Quantum",
    nombre: "Estación Quantum",
    theme: "Base Espacial y Sci-Fi",
    description: "Una plataforma lunar cibernética con circuitos de energía iluminados, paneles de control y reactores.",
    boardType: "modular",
    gridWidth: 12,
    gridDepth: 12,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#1e1b4b",       // dark deep indigo cosmic
      accent: "#a855f7",     // bright purple
      line: "#6366f1",
      decoration: "#22d3ee", // cyan laser highlights
      border: "#312e81",     // neon indigo border
    },
    zones: [
      { id: "quantum-reactor", name: "Núcleo de Fusión", type: "tech", color: "#312e81", x: 4, z: 4, width: 4, depth: 4, heightOffset: 0.12 },
      { id: "quantum-launch", name: "Plataforma de Despegue", type: "tech", color: "#111827", x: 1, z: 8, width: 3, depth: 3 }
    ],
    decorations: [
      { id: "quantum-dec-pad-1", type: "quantum-pad", x: 6.0, z: 6.0, scale: 1.3, color: "#22d3ee" },
      { id: "quantum-dec-star-1", type: "star-marker", x: 1.5, z: 1.5, scale: 0.8, color: "#ffffff" },
      { id: "quantum-dec-star-2", type: "star-marker", x: 10.5, z: 1.5, scale: 0.8, color: "#ffffff" }
    ],
    supportsCustomBuilding: false,
    category: "physical",
    boardShape: "square",
    width: 12,
    depth: 12,
    borderThickness: 0.3,
    paths: [],
    studColorStrategy: "zone-matched",
    lightingTheme: "neon",
    worldDescription: "Una plataforma lunar cibernética con circuitos de energía iluminados, paneles de control y reactores."
  },
  {
    id: "mesa-modular-vacia",
    name: "Mesa Modular Vacía",
    nombre: "Mesa Modular Vacía",
    theme: "Diseño e Infraestructura",
    description: "Base neutral preparada para el futuro sistema de diseño libre donde podrás pintar tus propios caminos y áreas.",
    boardType: "modular",
    gridWidth: 12,
    gridDepth: 12,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#e2e8f0",       // clean neutral slate
      accent: "#94a3b8",     // soft gray outline
      line: "#cbd5e1",
      decoration: "#64748b",
      border: "#475569",     // industrial dark steel border
    },
    zones: [
      { id: "modular-empty-main", name: "Placa Modular", type: "modular", color: "#f1f5f9", x: 0, z: 0, width: 12, depth: 12 }
    ],
    supportsCustomBuilding: true,
    category: "basic",
    boardShape: "square",
    width: 12,
    depth: 12,
    borderThickness: 0.3,
    paths: [],
    studColorStrategy: "uniform",
    lightingTheme: "classic",
    worldDescription: "Base neutral preparada para el futuro sistema de diseño libre donde podrás pintar tus propios caminos y áreas."
  },

  // ================= 10 THEMATIC ENERGY WORLDS FOUNDATION (v0.3.6a1.1) =================

  {
    id: "mesa-foton",
    name: "Mundo de Energía FOTON",
    nombre: "Mundo de Energía FOTON",
    theme: "Energía Lumínica Solar",
    description: "Un radiante templo de luz solar con un reactor central del cual brotan destellos amarillos brillantes.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#fef08a",       // Soft yellow solar surface
      accent: "#facc15",     // Yellow studs
      line: "#eab308",       // Gold grid
      decoration: "#fbbf24", // Vibrant amber
      border: "#ca8a04",     // Deep gold rim
    },
    zones: [
      { id: "foton-core", name: "Núcleo Solar", type: "tech", color: "#fbbf24", x: 10, z: 6, width: 12, depth: 12, heightOffset: 0.12 }
    ],
    pathLayout: {
      paths: [
        { id: "foton-ray-1", type: "straight", startX: 16, startZ: 2, endX: 16, endZ: 22, width: 2.0, color: "#facc15" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "foton",
    category: "energy-world",
    boardShape: "circle",
    width: 32,
    depth: 24,
    borderThickness: 0.35,
    paths: [
      { id: "foton-ray-1", type: "straight", startX: 16, startZ: 2, endX: 16, endZ: 22, width: 2.0, color: "#facc15" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "solar",
    fogTheme: {
      color: "#fef08a",
      density: 0.015
    },
    worldDescription: "Un radiante templo de luz solar con un reactor central del cual brotan destellos amarillos brillantes."
  },
  {
    id: "mesa-hydro-world",
    name: "Mundo de Energía HYDRO",
    nombre: "Mundo de Energía HYDRO",
    theme: "Energía Hidráulica, Canales e Islas",
    description: "Archipiélago cristalino 48x32 con canales de agua, compuertas lúdicas e islas de construcción de alto impacto.",
    boardType: "terrain",
    gridWidth: 48,
    gridDepth: 32,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#0ea5e9",       // Cyan/Sky water base
      accent: "#38bdf8",     // Clear blue studs
      line: "#0284c7",       // Deep sky grid
      decoration: "#67e8f9", // Bright turquoise
      border: "#1e40af",     // Ocean blue rim
    },
    zones: [
      { id: "hydro-canal-principal", name: "Canal Principal Hydro", type: "water", color: "#0284c7", x: 21, z: 0, width: 4, depth: 32, heightOffset: 0 },
      { id: "hydro-canal-transversal", name: "Canal Estuario Este-Oeste", type: "water", color: "#06b6d4", x: 0, z: 12, width: 48, depth: 4, heightOffset: 0 },
      { id: "hydro-isla-norte", name: "Isla Norte del Reactor", type: "tech", color: "#0ea5e9", x: 3, z: 2, width: 18, depth: 10, heightOffset: 0.12 },
      { id: "hydro-isla-sur", name: "Isla Sur Villa Marina", type: "grass", color: "#38bdf8", x: 3, z: 16, width: 18, depth: 14, heightOffset: 0.08 },
      { id: "hydro-puerto-muelle", name: "Puerto Muelle Estación", type: "tech", color: "#06b6d4", x: 25, z: 2, width: 20, depth: 10, heightOffset: 0.10 },
      { id: "hydro-isla-este", name: "Isla Este de Construcción Libre", type: "terrain", color: "#0284c7", x: 25, z: 16, width: 20, depth: 14, heightOffset: 0.16 },
      { id: "hydro-nodo-central", name: "Plaza Central Hydro", type: "tech", color: "#67e8f9", x: 21, z: 8, width: 4, depth: 2, heightOffset: 0.20 },
      { id: "hydro-puente-smooth", name: "Gran Puente Liso Central", type: "path", color: "#e0f2fe", x: 21, z: 10, width: 4, depth: 2, heightOffset: 0.18 },
      { id: "hydro-represa-smooth", name: "Compuerta Represa Hydro", type: "path", color: "#0284c7", x: 21, z: 20, width: 4, depth: 3, heightOffset: 0.22 }
    ],
    pathLayout: {
      paths: [
        { id: "canal-flow-1", type: "straight", startX: 23, startZ: 1, endX: 23, endZ: 31, width: 2.0, color: "#00f2ff" }
      ]
    },
    decorations: [
      { id: "hydro-water-tower", type: "water-tower", x: 40, z: 5, scale: 1.4 },
      { id: "hydro-dam", type: "entrance-arch", x: 23, z: 21, scale: 1.3, color: "#0284c7" },
      { id: "hydro-bridge", type: "bridge-wide", x: 23, z: 11, scale: 1.5, color: "#38bdf8" },
      { id: "hydro-station", type: "terminal-station", x: 8, z: 5, scale: 1.4, color: "#0ea5e9" },
      { id: "hydro-fountain", type: "fountain", x: 23, z: 17, scale: 1.2, color: "#67e8f9" },
      { id: "hydro-ripple-1", type: "water-ripple", x: 12, z: 13.5, scale: 1.2, color: "#ffffff" },
      { id: "hydro-ripple-2", type: "water-ripple", x: 35, z: 13.5, scale: 1.2, color: "#ffffff" }
    ],
    supportsCustomBuilding: false,
    energyId: "hydro",
    category: "energy-world",
    boardShape: "organic",
    width: 48,
    depth: 32,
    borderThickness: 0.3,
    paths: [
      { id: "canal-flow-1", type: "straight", startX: 23, startZ: 1, endX: 23, endZ: 31, width: 2.0, color: "#00f2ff" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "hydro-deep",
    fogTheme: {
      color: "#0c4a6e",
      density: 0.02
    },
    worldDescription: "Un vibrante mundo acuático estructurado en 48x32 con canales fluidos, islas elevadas, puente central y zona de puerto lúdico."
  },
  {
    id: "mesa-aero",
    name: "Mundo de Energía AERO",
    nombre: "Mundo de Energía AERO",
    theme: "Energía Eólica Flotante y Corrientes Aéreas",
    description: "Santuario eólico 48x32 con plataformas de alas, aerogeneradores, miradores del cielo y corredores de viento.",
    boardType: "terrain",
    gridWidth: 48,
    gridDepth: 32,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#f0fdf4",       // Cloud white/greenish surface
      accent: "#00e5ff",     // AERO Cian del Viento studs
      line: "#22d3ee",       // Sky blue grid lines
      decoration: "#a7f3d0", // Mint emerald highlights
      border: "#0d9488",     // Teal rim
      water: "#e0f2fe",      // Wind stream surface
      bank: "#38bdf8",       // Wing edge color
    },
    zones: [
      { id: "aero-corredor-viento-principal", name: "Corredor de Viento Norte-Sur", type: "water", color: "#e0f2fe", x: 22, z: 2, width: 3, depth: 28 },
      { id: "aero-corredor-viento-transversal", name: "Corredor de Viento Este-Oeste", type: "water", color: "#bae6fd", x: 6, z: 14, width: 36, depth: 2 },
      { id: "aero-plaza-viento", name: "Plaza del Viento Central", type: "tech", color: "#00e5ff", x: 21, z: 12, width: 5, depth: 2 },
      { id: "aero-puente-central", name: "Puente Aéreo Central", type: "path", color: "#a7f3d0", x: 22, z: 8, width: 3, depth: 2 },
      { id: "aero-parque-turbinas", name: "Parque de Turbinas Eólicas", type: "tech", color: "#f0fdf4", x: 2, z: 2, width: 20, depth: 12 },
      { id: "aero-terminal", name: "Terminal AERO de Vuelo", type: "tech", color: "#e0f2fe", x: 25, z: 2, width: 21, depth: 12 },
      { id: "aero-miradores-cielo", name: "Miradores del Cielo Escalonados", type: "terrain", color: "#a7f3d0", x: 25, z: 16, width: 21, depth: 14 },
      { id: "aero-zona-libre", name: "Zona Libre AERO de Construcción", type: "grass", color: "#38bdf8", x: 2, z: 16, width: 20, depth: 14 }
    ],
    pathLayout: {
      paths: [
        { id: "wind-stream-1", type: "straight", startX: 23, startZ: 2, endX: 23, endZ: 29, width: 2.0, color: "#00e5ff" },
        { id: "wind-stream-2", type: "straight", startX: 6, startZ: 15, endX: 41, endZ: 15, width: 1.8, color: "#38bdf8" }
      ]
    },
    decorations: [
      { id: "aero-wind-tower", type: "orbi-monument", x: 23, z: 13, scale: 1.5, color: "#00e5ff" },
      { id: "aero-turbine-1", type: "wind-turbine", x: 6, z: 5, scale: 1.4, color: "#00e5ff" },
      { id: "aero-turbine-2", type: "wind-turbine", x: 12, z: 4, scale: 1.3, color: "#38bdf8" },
      { id: "aero-turbine-3", type: "wind-turbine", x: 17, z: 7, scale: 1.2, color: "#34d399" },
      { id: "aero-weather-tower", type: "terminal-station", x: 30, z: 5, scale: 1.4, color: "#00e5ff" },
      { id: "aero-arch", type: "entrance-arch", x: 23, z: 28, scale: 1.4, color: "#0d9488" },
      { id: "aero-lookout-totem", type: "star-marker", x: 38, z: 20, scale: 1.4, color: "#22d3ee" }
    ],
    supportsCustomBuilding: false,
    energyId: "aero",
    category: "energy-world",
    boardShape: "organic",
    width: 48,
    depth: 32,
    borderThickness: 0.32,
    paths: [
      { id: "wind-stream-1", type: "straight", startX: 23, startZ: 2, endX: 23, endZ: 29, width: 2.0, color: "#00e5ff" },
      { id: "wind-stream-2", type: "straight", startX: 6, startZ: 15, endX: 41, endZ: 15, width: 1.8, color: "#38bdf8" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "aero-breeze",
    fogTheme: {
      color: "#f0fdfa",
      density: 0.012
    },
    worldDescription: "Un majestuoso mundo aéreo estructurado en 48x32 con distritos del viento, aerogeneradores rotatorios y plataformas elevadas."
  },
  {
    id: "mesa-termo",
    name: "Mundo de Energía TERMO",
    nombre: "Mundo de Energía TERMO",
    theme: "Energía Geotérmica y Forja",
    description: "Cráter volcánico ardiente dotado de plataformas de fundición y magma termodinámico brillante.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.45,
    studStyle: "orbi-maxi",
    palette: {
      base: "#ea580c",       // Hot orange
      accent: "#f97316",     // Orange studs
      line: "#dc2626",       // Fire red lines
      decoration: "#fde047", // Sulphur yellow
      border: "#7c2d12",     // Dark volcanic brown rim
    },
    zones: [
      { id: "termo-crater", name: "Cráter Volcánico", type: "water", color: "#dc2626", x: 6, z: 4, width: 20, depth: 16 }
    ],
    pathLayout: {
      paths: [
        { id: "termo-magma-1", type: "straight", startX: 16, startZ: 2, endX: 16, endZ: 22, width: 2.0, color: "#ef4444" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "termo",
    category: "energy-world",
    boardShape: "hexagon",
    width: 32,
    depth: 24,
    borderThickness: 0.4,
    paths: [
      { id: "termo-magma-1", type: "straight", startX: 16, startZ: 2, endX: 16, endZ: 22, width: 2.0, color: "#ef4444" }
    ],
    studColorStrategy: "hybrid",
    lightingTheme: "termo-lava",
    fogTheme: {
      color: "#450a0a",
      density: 0.025
    },
    worldDescription: "Cráter volcánico ardiente dotado de plataformas de fundición y magma termodinámico brillante."
  },
  {
    id: "mesa-magne",
    name: "Mundo de Energía MAGNE",
    nombre: "Mundo de Energía MAGNE",
    theme: "Energía Electromagnética",
    description: "Mesa polarizada con dos imanes gigantes de alta atracción y líneas de campo magnético continuo.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#be185d",       // Deep magenta
      accent: "#f43f5e",     // Rose pink studs
      line: "#db2777",       // Bright pink grid lines
      decoration: "#e879f9", // Light violet
      border: "#4c0519",     // Burgundy magnetic border
    },
    zones: [
      { id: "magne-pole-north", name: "Polo Norte (+)", type: "tech", color: "#e11d48", x: 2, z: 4, width: 12, depth: 16 },
      { id: "magne-pole-south", name: "Polo Sur (-)", type: "tech", color: "#1d4ed8", x: 18, z: 4, width: 12, depth: 16 }
    ],
    pathLayout: {
      paths: [
        { id: "magne-field-1", type: "curve", startX: 8, startZ: 12, endX: 24, endZ: 12, width: 2.0, color: "#d946ef" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "magne",
    category: "energy-world",
    boardShape: "organic",
    width: 32,
    depth: 24,
    borderThickness: 0.35,
    paths: [
      { id: "magne-field-1", type: "curve", startX: 8, startZ: 12, endX: 24, endZ: 12, width: 2.0, color: "#d946ef" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "magne-polar",
    fogTheme: {
      color: "#2e1065",
      density: 0.015
    },
    worldDescription: "Mesa polarizada con dos imanes gigantes de alta atracción y líneas de campo magnético continuo."
  },
  {
    id: "mesa-aton",
    name: "Mundo de Energía ATON",
    nombre: "Mundo de Energía ATON",
    theme: "Energía Atómica y Orbitales",
    description: "Central atómica con un núcleo de protones y senderos orbitales donde los electrones fluyen sin fin.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#15803d",       // Green forest base
      accent: "#22c55e",     // Nuclear green studs
      line: "#166534",       // Deep green grid
      decoration: "#4ade80", // Energetic pale green
      border: "#14532d",     // Dark atom rim
    },
    zones: [
      { id: "aton-nucleus", name: "Núcleo Atómico", type: "tech", color: "#22c55e", x: 10, z: 6, width: 12, depth: 12, heightOffset: 0.1 }
    ],
    pathLayout: {
      paths: [
        { id: "aton-orbit-1", type: "curve", startX: 4, startZ: 12, endX: 28, endZ: 12, width: 1.5, color: "#4ade80" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "aton",
    category: "energy-world",
    boardShape: "circle",
    width: 32,
    depth: 24,
    borderThickness: 0.3,
    paths: [
      { id: "aton-orbit-1", type: "curve", startX: 4, startZ: 12, endX: 28, endZ: 12, width: 1.5, color: "#4ade80" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "aton-green",
    fogTheme: {
      color: "#064e3b",
      density: 0.02
    },
    worldDescription: "Central atómica con un núcleo de protones y senderos orbitales donde los electrones fluyen sin fin."
  },
  {
    id: "mesa-kinetrix-world",
    name: "Mundo de Energía KINETRIX",
    nombre: "Mundo de Energía KINETRIX",
    theme: "Energía Cinética de Fricción",
    description: "Autódromo futurista con zonas de frenado, garaje neumático y pistas de gran aceleración.",
    boardType: "path",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#b91c1c",       // Speed red surface
      accent: "#ef4444",     // Red studs
      line: "#7f1d1d",       // Deep crimson grid
      decoration: "#f59e0b", // Warning amber
      border: "#450a0a",     // Dark charcoal rim
    },
    zones: [
      { id: "kinetrix-start", name: "Parrilla de Salida", type: "tech", color: "#1f2937", x: 2, z: 6, width: 6, depth: 12 },
      { id: "kinetrix-finish", name: "Línea de Meta", type: "tech", color: "#111827", x: 24, z: 6, width: 6, depth: 12 }
    ],
    pathLayout: {
      paths: [
        { id: "kinetrix-drag-1", type: "straight", startX: 8, startZ: 12, endX: 24, endZ: 12, width: 3.0, color: "#1e293b" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "kinetrix",
    category: "energy-world",
    boardShape: "rectangle",
    width: 32,
    depth: 24,
    borderThickness: 0.35,
    paths: [
      { id: "kinetrix-drag-1", type: "straight", startX: 8, startZ: 12, endX: 24, endZ: 12, width: 3.0, color: "#1e293b" }
    ],
    studColorStrategy: "hybrid",
    lightingTheme: "kinetrix-speed",
    fogTheme: {
      color: "#180000",
      density: 0.015
    },
    worldDescription: "Autódromo futurista con zonas de frenado, garaje neumático y pistas de gran aceleración."
  },
  {
    id: "mesa-h2nova",
    name: "Mundo de Energía H2NOVA",
    nombre: "Mundo de Energía H2NOVA",
    theme: "Energía Limpia de Hidrógeno",
    description: "Ecosistema ecológico que extrae energía del agua mediante reactores y flujos limpios de condensación.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#0891b2",       // Clean cyan surface
      accent: "#06b6d4",     // Teal studs
      line: "#0e7490",       // Sea grid lines
      decoration: "#22d3ee", // Vibrant sky highlight
      border: "#164e63",     // Navy steel rim
    },
    zones: [
      { id: "h2nova-capsule-1", name: "Célula de Hidrógeno", type: "water", color: "#22d3ee", x: 4, z: 4, width: 10, depth: 16 },
      { id: "h2nova-capsule-2", name: "Reactor de Vapor", type: "tech", color: "#0e7490", x: 18, z: 4, width: 10, depth: 16 }
    ],
    pathLayout: {
      paths: [
        { id: "h2nova-pipe-1", type: "straight", startX: 14, startZ: 12, endX: 18, endZ: 12, width: 2.0, color: "#ffffff" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "h2nova",
    category: "energy-world",
    boardShape: "organic",
    width: 32,
    depth: 24,
    borderThickness: 0.3,
    paths: [
      { id: "h2nova-pipe-1", type: "straight", startX: 14, startZ: 12, endX: 18, endZ: 12, width: 2.0, color: "#ffffff" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "h2nova-sparkle",
    fogTheme: {
      color: "#ecfeff",
      density: 0.012
    },
    worldDescription: "Ecosistema ecológico que extrae energía del agua mediante reactores y flujos limpios de condensación."
  },
  {
    id: "mesa-quantum-world",
    name: "Mundo de Energía QUANTUM",
    nombre: "Mundo de Energía QUANTUM",
    theme: "Energía Cuántica Virtual",
    description: "Matriz virtual de computación cuántica con hilos de fibra óptica láser de alta transmisión de datos.",
    boardType: "modular",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#581c87",       // Velvet purple base
      accent: "#7e22ce",     // Purple studs
      line: "#3b0764",       // Laser indigo lines
      decoration: "#c084fc", // Glowing lavender
      border: "#2e1065",     // Violet plastic rim
    },
    zones: [
      { id: "quantum-node-1", name: "Computador Cuántico", type: "tech", color: "#3b0764", x: 4, z: 4, width: 24, depth: 16 }
    ],
    pathLayout: {
      paths: [
        { id: "quantum-laser-1", type: "straight", startX: 0, startZ: 12, endX: 32, endZ: 12, width: 2.0, color: "#a855f7" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "quantum",
    category: "energy-world",
    boardShape: "hexagon",
    width: 32,
    depth: 24,
    borderThickness: 0.38,
    paths: [
      { id: "quantum-laser-1", type: "straight", startX: 0, startZ: 12, endX: 32, endZ: 12, width: 2.0, color: "#a855f7" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "quantum-violet",
    fogTheme: {
      color: "#0f0726",
      density: 0.02
    },
    worldDescription: "Matriz virtual de computación cuántica con hilos de fibra óptica láser de alta transmisión de datos."
  },
  {
    id: "mesa-gaia",
    name: "Mundo de Energía GAIA",
    nombre: "Mundo de Energía GAIA",
    theme: "Energía Biosférica Orgánica",
    description: "Un hermoso santuario orgánico que extrae energía de las fuerzas terrestres y corrientes boreales.",
    boardType: "terrain",
    gridWidth: 32,
    gridDepth: 24,
    baseHeight: 0.4,
    studStyle: "orbi-maxi",
    palette: {
      base: "#059669",       // Radiant dark green
      accent: "#10b981",     // Minty studs
      line: "#047857",       // Forest green grid lines
      decoration: "#a7f3d0", // Light pale emerald
      border: "#064e3b",     // Deep jungle wood rim
    },
    zones: [
      { id: "gaia-garden-1", name: "Bioma del Bosque", type: "grass", color: "#10b981", x: 4, z: 4, width: 12, depth: 16 },
      { id: "gaia-lake-1", name: "Estanque de Aurora", type: "water", color: "#34d399", x: 18, z: 4, width: 10, depth: 16 }
    ],
    pathLayout: {
      paths: [
        { id: "gaia-path-1", type: "curve", startX: 10, startZ: 12, endX: 22, endZ: 12, width: 2.0, color: "#a7f3d0" }
      ]
    },
    decorations: [],
    supportsCustomBuilding: false,
    energyId: "gaia",
    category: "energy-world",
    boardShape: "organic",
    width: 32,
    depth: 24,
    borderThickness: 0.3,
    paths: [
      { id: "gaia-path-1", type: "curve", startX: 10, startZ: 12, endX: 22, endZ: 12, width: 2.0, color: "#a7f3d0" }
    ],
    studColorStrategy: "zone-matched",
    lightingTheme: "gaia-aurora",
    fogTheme: {
      color: "#f0fdf4",
      density: 0.015
    },
    worldDescription: "Un hermoso santuario orgánico que extrae energía de las fuerzas terrestres y corrientes boreales."
  }
];

/** Donde empieza una creación nueva. */
export const DEFAULT_WORLD_ID = "mesa-block-city";
/** Mesas que ya no se ofrecen. Siguen existiendo: lo construido en ellas se abre como siempre. */
const RETIRED_IDS = ["mesa-fisica-orbi", "mesa-classic", "prado-creativo", "ruta-kinetrix", "bahia-hydro", "estacion-quantum", "mesa-modular-vacia"];

/** Para elegir: Block City primero y después los mundos de energía. Una mesa retirada solo aparece si se está en ella. */
export function getWorldChoices(currentId?: string): BaseplateScenarioDefinition[] {
  const offered = BASEPLATE_SCENARIOS.filter(s => !RETIRED_IDS.includes(s.id) || s.id === currentId);
  const place = (id: string) => (id === DEFAULT_WORLD_ID ? 0 : 1);
  return offered.sort((a, b) => place(a.id) - place(b.id));
}

/**
 * Helper to retrieve a scenario by its id.
 * Fallbacks to Mesa Orbi Clásica if not found.
 */
export function getScenarioById(id: string): BaseplateScenarioDefinition {
  return BASEPLATE_SCENARIOS.find(s => s.id === id) || BASEPLATE_SCENARIOS[0];
}
