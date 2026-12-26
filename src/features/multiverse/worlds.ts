/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los destinos del multiverso ORBI: las diez energías canónicas y la ciudad de bloques.
 * Todos están abiertos desde el primer día y en el mismo orden que la paleta de colores.
 */

/** En `false`, el juego vuelve a la portada y a los cielos lisos de antes. */
export const MULTIVERSE_ENABLED = true;

export interface PortalWorld {
  /** Paisaje de `LANDMARKS`. */
  id: string;
  /** Mundo del taller al que se llega. */
  worldId: string;
  name: string;
  hex: string;
  textColor: string;
}

export const PORTAL_WORLDS: readonly PortalWorld[] = [
  { id: 'foton', worldId: 'mesa-foton', name: 'FOTON', hex: '#FFD60A', textColor: '#78350F' },
  { id: 'hydro', worldId: 'mesa-hydro-world', name: 'HYDRO', hex: '#168BFF', textColor: '#FFFFFF' },
  { id: 'aero', worldId: 'mesa-aero', name: 'AERO', hex: '#00E5FF', textColor: '#083344' },
  { id: 'termo', worldId: 'mesa-termo', name: 'TERMO', hex: '#FF6A00', textColor: '#FFFFFF' },
  { id: 'magne', worldId: 'mesa-magne', name: 'MAGNE', hex: '#FF2BD6', textColor: '#FFFFFF' },
  { id: 'aton', worldId: 'mesa-aton', name: 'ATON', hex: '#A6FF00', textColor: '#1A2E05' },
  { id: 'kinetrix', worldId: 'mesa-kinetrix-world', name: 'KINETRIX', hex: '#FF315A', textColor: '#FFFFFF' },
  { id: 'h2nova', worldId: 'mesa-h2nova', name: 'H2NOVA', hex: '#00FFC6', textColor: '#022C22' },
  { id: 'quantum', worldId: 'mesa-quantum-world', name: 'QUANTUM', hex: '#8B5CFF', textColor: '#FFFFFF' },
  { id: 'gaia', worldId: 'mesa-gaia', name: 'GAIA', hex: '#4ADE80', textColor: '#052E16' },
  { id: 'city', worldId: 'mesa-block-city', name: 'BLOCK CITY', hex: '#FDBA74', textColor: '#431407' }
];

export const getPortalByWorldId = (worldId: string): PortalWorld | undefined =>
  PORTAL_WORLDS.find(world => world.worldId === worldId);
