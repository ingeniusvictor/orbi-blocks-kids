/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * De qué color es cada casilla de un mundo entero y dónde el suelo es liso: calles, agua, lava.
 * Lo liso es solo un dibujo; ahí también se construye. Es una función pura y siempre da lo mismo.
 */

import { getScenarioById } from '../builder/scenarios/baseplateScenarioRegistry';
import { getHeart, WORLD_COLUMNS, WORLD_ROWS, WorldHeart } from './wholeWorld';

export interface Cell { color: string; smooth?: boolean }

export interface WorldFloor {
  columns: number;
  rows: number;
  /** Por fila y luego columna. */
  cells: Cell[];
}

/** `x`, `y` son la casilla; `cx`, `cy`, su distancia al centro del mundo. */
type Terrain = (x: number, y: number, cx: number, cy: number) => Cell;

const hash = (x: number, y: number, seed: number) => {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(seed + 13, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Ruido suave de 0 a 1: manchas de unas `size` casillas. */
const noise = (x: number, y: number, size: number, seed: number) => {
  const [px, py] = [x / size, y / size];
  const [ix, iy] = [Math.floor(px), Math.floor(py)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [tx, ty] = [ease(px - ix), ease(py - iy)];
  const top = hash(ix, iy, seed) * (1 - tx) + hash(ix + 1, iy, seed) * tx;
  const low = hash(ix, iy + 1, seed) * (1 - tx) + hash(ix + 1, iy + 1, seed) * tx;
  return top * (1 - ty) + low * ty;
};

/** Manchas grandes de dos o tres tonos vecinos, como un prado visto desde arriba. */
const patches = (tones: string[], seed: number) => (x: number, y: number): string => {
  const level = noise(x, y, 9, seed) * 1.35 - 0.17;
  return tones[Math.max(0, Math.min(tones.length - 1, Math.floor(level * tones.length)))];
};

const WATER = '#38a8f5';
const ROAD = '#52607a';

const gaia = patches(['#4fbf5b', '#66cc66', '#7fd86f'], 3);
const sun = patches(['#f7c948', '#fbd768', '#fde38a'], 5);
const rock = patches(['#6b4440', '#7b4f47', '#8a5a4e'], 7);
const magnet = patches(['#a05fd0', '#b071dc', '#bf86e6'], 9);
const atom = patches(['#8fd046', '#a2dc55', '#b6e86c'], 11);
const grass = patches(['#6cbf55', '#7fcb62', '#92d673'], 13);
const mist = patches(['#5fd3c2', '#79dfcf', '#95eadc'], 15);
const deep = patches(['#4b2f9c', '#5738ad', '#6443bd'], 17);
const sea = patches(['#2196ee', '#34a5f5', '#4bb4fa'], 19);
const air = patches(['#cfeefc', '#e0f5fe', '#f2fbff'], 21);

/** Distancia a la pista de carreras: cero en el centro del asfalto. */
const toTrack = (cx: number, cy: number) => {
  const [half, reach, corner] = [38, 30, 18];
  const [dx, dy] = [Math.max(0, Math.abs(cx) - (half - corner)), Math.max(0, Math.abs(cy) - (reach - corner))];
  const inside = Math.max(Math.abs(cx) - half, Math.abs(cy) - reach);
  return dx > 0 && dy > 0 ? Math.hypot(dx, dy) - corner : inside;
};

const ENERGY_TERRAIN: Record<string, Terrain> = {
  'mesa-foton': (x, y, cx, cy) => {
    const away = Math.hypot(cx, cy);
    const ray = Math.abs(Math.sin(Math.atan2(cy, cx) * 4)) * away;
    if (Math.abs(away - 14) < 1) return { color: '#ffffff' };
    return { color: away > 14 && ray < 5 ? '#fff6c4' : sun(x, y) };
  },
  'mesa-termo': (x, y, cx, cy) => {
    const lava = Math.abs(noise(x, y, 15, 31) - 0.5);
    const calm = Math.hypot(cx, cy) < 13;
    if (!calm && lava < 0.035) return { color: '#ff7a1a', smooth: true };
    if (!calm && lava < 0.065) return { color: '#4a2d2d' };
    return { color: rock(x, y) };
  },
  'mesa-magne': (x, y, cx, cy) => {
    // Líneas de campo alrededor de dos polos
    const [plus, minus] = [Math.hypot(cx + 17, cy), Math.hypot(cx - 17, cy)];
    if (plus < 4) return { color: '#ff315a' };
    if (minus < 4) return { color: '#2f7bff' };
    return { color: Math.min(plus, minus) % 9 > 7.6 ? '#ff9be8' : magnet(x, y) };
  },
  'mesa-aton': (x, y, cx, cy) => {
    if (Math.hypot(cx, cy) < 5) return { color: '#fff27a' };
    const onOrbit = [0, Math.PI / 3, -Math.PI / 3].some(turn => {
      const [u, v] = [cx * Math.cos(turn) + cy * Math.sin(turn), cy * Math.cos(turn) - cx * Math.sin(turn)];
      return Math.abs(Math.hypot(u / 36, v / 13) - 1) < 0.045;
    });
    return { color: onOrbit ? '#f4ffd6' : atom(x, y) };
  },
  'mesa-kinetrix-world': (x, y, cx, cy) => {
    const track = toTrack(cx, cy);
    const start = cy > 0 && Math.abs(cx) < 2;
    if (Math.abs(track) < 3) return { color: start ? ((x + y) % 2 ? '#ffffff' : '#1e293b') : ROAD, smooth: true };
    if (Math.abs(track) < 4.2) return { color: Math.floor((x + y) / 2) % 2 ? '#ffffff' : '#ff315a' };
    return { color: grass(x, y) };
  },
  'mesa-h2nova': (x, y, cx, cy) => {
    const pool = noise(x, y, 13, 37);
    const calm = Math.hypot(cx, cy) < 12;
    if (!calm && pool > 0.74) return { color: '#21c7dd', smooth: true };
    if (!calm && pool > 0.69) return { color: '#f0fffc' };
    return { color: mist(x, y) };
  },
  'mesa-quantum-world': (x, y) => {
    if (x % 12 === 6 || y % 10 === 5) return { color: '#8d6bf0' };
    return { color: hash(x, y, 41) > 0.985 ? '#7ee8ff' : deep(x, y) };
  },
  'mesa-gaia': (x, y, cx, cy) => {
    const river = Math.abs(cy + 21 - Math.sin(cx / 11) * 5);
    const trail = Math.abs(cx - 3 - Math.sin(cy / 9) * 6);
    if (river < 2.4) return trail < 1.6 ? { color: '#c98a4b' } : { color: WATER, smooth: true };
    if (river < 3.4) return { color: '#f3dc9c' };
    if (trail < 1.3 && Math.abs(cy) > 11) return { color: '#ecd9a0' };
    return { color: gaia(x, y) };
  }
};

/** Los mundos que ya tenían un plano: su centro se respeta y sus calles y canales siguen hasta el final. */
const PLANNED: Record<string, (x: number, y: number, heart: WorldHeart) => Cell | null> = {
  'mesa-hydro-world': (x, y, heart) => {
    const [column, row] = [x - heart.x, y - heart.y];
    const canal = (column >= 21 && column <= 24) || (row >= 12 && row <= 15);
    if (canal) return { color: column === 22 || column === 23 ? '#22d3ee' : '#0b7fd6', smooth: true };
    return null;
  },
  'mesa-aero': (x, y, heart) => {
    const [column, row] = [x - heart.x, y - heart.y];
    if (column >= 22 && column <= 24) return { color: '#7fe3f7', smooth: true };
    return row === 14 || row === 15 ? { color: '#9fdcfb', smooth: true } : null;
  },
  'mesa-block-city': (x, y, heart) => {
    const [column, row] = [x - heart.x, y - heart.y];
    if (column >= 21 && column <= 26 && row >= 12 && row <= 17) return { color: '#8493ab', smooth: true };
    // Una calle cada 22 columnas y cada 16 filas: las manzanas miden 20 × 14
    const [across, along] = [(((column - 23) % 22) + 22) % 22, (((row - 14) % 16) + 16) % 16];
    if (across < 2 || along < 2) return { color: ROAD, smooth: true };
    if (column === 10 || column === 11) return { color: WATER, smooth: true };
    if (across === 2 || across === 21 || along === 2 || along === 15) return { color: '#d5dbe6' };
    return null;
  }
};

const AROUND: Record<string, Terrain> = {
  'mesa-hydro-world': (x, y) => ({ color: noise(x, y, 11, 43) > 0.7 ? '#f6e0a4' : sea(x, y) }),
  'mesa-aero': (x, y) => ({ color: air(x, y) }),
  'mesa-block-city': (x, y, cx, cy) => {
    const kind = Math.floor(hash(Math.floor((cx + 1) / 22), Math.floor((cy + 2) / 16), 47) * 4);
    return { color: [grass(x, y), '#fcd9ae', '#fbe79a', grass(x, y)][kind] };
  }
};

function drawCell(worldId: string, x: number, y: number, heart: WorldHeart): Cell {
  const [cx, cy] = [x + 0.5 - WORLD_COLUMNS / 2, y + 0.5 - WORLD_ROWS / 2];
  const terrain = ENERGY_TERRAIN[worldId];
  if (terrain) return terrain(x, y, cx, cy);
  const planned = PLANNED[worldId]?.(x, y, heart);
  if (planned) return planned;
  const [column, row] = [x - heart.x, y - heart.y];
  // Solo la ciudad tiene barrios con color propio; en los demás se verían como mesas sueltas
  const zone = worldId !== 'mesa-block-city' ? undefined : getScenarioById(worldId).zones
    .filter(({ type, x: left, z: top, width, depth }) => type !== 'water' && type !== 'path'
      && column >= left && column < left + width && row >= top && row < top + depth).at(-1);
  return zone ? { color: zone.color } : AROUND[worldId]?.(x, y, cx, cy) ?? { color: grass(x, y) };
}

const floors = new Map<string, WorldFloor>();

export function getWorldFloor(worldId: string): WorldFloor {
  let floor = floors.get(worldId);
  if (!floor) {
    const heart = getHeart(worldId);
    const cells = Array.from({ length: WORLD_COLUMNS * WORLD_ROWS }, (_, i) =>
      drawCell(worldId, i % WORLD_COLUMNS, Math.floor(i / WORLD_COLUMNS), heart));
    floors.set(worldId, floor = { columns: WORLD_COLUMNS, rows: WORLD_ROWS, cells });
  }
  return floor;
}

export const isSmoothCell = (worldId: string, x: number, y: number): boolean =>
  !!getWorldFloor(worldId).cells[Math.floor(y) * WORLD_COLUMNS + Math.floor(x)]?.smooth;
