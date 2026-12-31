/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vuelo determinista y sin choques: la nave sube sola por encima de lo que tenga delante, no se
 * sale del mundo y nunca se cae. No es un simulador, es un juguete que siempre responde.
 *
 * `x`, `y` son casillas y `alt` la altura de la base de la nave.
 */

import { BlockInstance } from '../../types';
import { getPieceFootprint, getPlacementProfile } from '../builder/engine/builderEngine3D';
import { convexPolygonsOverlap, Point2D } from '../builder/engine/pieceTransform';
import { Flyer, FlyerKind } from './flyerAssembly';

/** Todo de -1 a 1. `turn`: 1 es a la derecha. `climb`: 1 sube y -1 baja. */
export interface FlightInput { turn: number; forward: number; climb: number }

export const createFlightInput = (): FlightInput => ({ turn: 0, forward: 0, climb: 0 });

export interface FlightState {
  x: number;
  y: number;
  alt: number;
  heading: number;
  speed: number;
  /** Velocidad de subida. */
  rise: number;
  /** Cuánto está doblando, de -1 a 1. */
  turn: number;
  airborne: boolean;
  /** El avión sigue subiendo solo hasta quedar por encima de las casas. */
  takingOff: boolean;
  /** Lugar que eligió para posarse mientras se pide bajar. */
  landing: Point2D | null;
}

/** Algo con volumen: una pieza, un vehículo estacionado o un adorno del mundo. */
export interface Obstacle { polygon: Point2D[]; top: number }

export interface FlightWorld {
  columns: number;
  rows: number;
  /** Altura de lo que hay en cada casilla, fila por fila. */
  heights: Float32Array;
}

export type FlightEvent = 'takeoff' | 'land';

interface Style {
  climb: number; sink: number; turn: number; cruise: number; max: number;
  /** Velocidad mínima en el aire. Negativa: puede retroceder. */
  min: number;
  ceiling: number;
}

export const STEP = 1 / 60;
const STYLES: Record<FlyerKind, Style> = {
  plane: { climb: 5, sink: 4, turn: 1.15, cruise: 8, min: 5, max: 12, ceiling: 26 },
  helicopter: { climb: 4.5, sink: 4, turn: 1.5, cruise: 0, min: -3, max: 7, ceiling: 26 },
  // El cohete llega hasta las estrellas
  rocket: { climb: 9, sink: 6, turn: 1.4, cruise: 0, min: -3, max: 6, ceiling: 70 }
};
const ACCELERATION = 6;
const LIFT = 14;
/** Con esta velocidad el avión deja el suelo. */
const LIFT_OFF_SPEED = 4;
/** Hasta aquí sube solo al despegar. */
const TAKE_OFF_HEIGHT = 6;
/** Sube más rápido cuando tiene algo delante. */
const ESCAPE_CLIMB = 12;
/** Espacio que deja por encima de lo que esquiva. */
const CLEARANCE = 0.8;
/** Segundos que mira hacia delante. */
const LOOK_AHEAD = 1.1;
/** Cerca del borde, el avión dobla solo hacia adentro. */
const EDGE = 9;
const EDGE_TURN = 1.9;

export const createFlightState = (flyer: Flyer): FlightState => ({
  x: flyer.center.x, y: flyer.center.y, alt: flyer.base, heading: flyer.heading,
  speed: 0, rise: 0, turn: 0, airborne: false, takingOff: false, landing: null
});

export function createFlightWorld(columns: number, rows: number, obstacles: Obstacle[]): FlightWorld {
  const heights = new Float32Array(columns * rows);
  obstacles.forEach(({ polygon, top }) => {
    const xs = polygon.map(p => p.x), ys = polygon.map(p => p.y);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(rows, Math.max(...ys)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(columns, Math.max(...xs)); x++) {
        const cell = [{ x, y }, { x: x + 1, y }, { x: x + 1, y: y + 1 }, { x, y: y + 1 }];
        if (heights[y * columns + x] < top && convexPolygonsOverlap(cell, polygon)) heights[y * columns + x] = top;
      }
    }
  });
  return { columns, rows, heights };
}

/** Los botones de arriba también ocupan. */
const STUD = 0.2;

export const getBlockObstacles = (blocks: BlockInstance[]): Obstacle[] => blocks.flatMap(block => {
  const { h } = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
  return getPieceFootprint(block).map(polygon => ({ polygon, top: (block.z || 0) + h + STUD }));
});

export function getHeightAt({ columns, rows, heights }: FlightWorld, x: number, y: number): number {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  return column < 0 || row < 0 || column >= columns || row >= rows ? 0 : heights[row * columns + column];
}

/** Lo más alto que queda bajo la nave en esa posición. */
export function getFloorUnder(flyer: Flyer, world: FlightWorld, x: number, y: number, heading: number): number {
  const { back, front, left, right } = flyer.bounds;
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const along = Math.ceil((front - back) / 0.7), across = Math.ceil((right - left) / 0.7);
  let floor = 0;
  for (let i = 0; i <= along; i++) {
    // Un pelo hacia adentro: rozar la casilla vecina no es estar encima
    const a = back + 0.02 + (front - back - 0.04) * i / along;
    for (let j = 0; j <= across; j++) {
      const b = left + 0.02 + (right - left - 0.04) * j / across;
      floor = Math.max(floor, getHeightAt(world, x + a * cos - b * sin, y + a * sin + b * cos));
    }
  }
  return floor;
}

/** ¿Queda bien apoyada ahí? No cuenta tocar solo un árbol con la punta de un ala. */
function canLandAt(flyer: Flyer, world: FlightWorld, x: number, y: number, heading: number): boolean {
  const floor = getFloorUnder(flyer, world, x, y, heading);
  if (floor === 0) return true;
  const { back, front, left, right } = flyer.bounds;
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const a = (front - back) * i / 8, b = (right - left) * j / 8;
    if (getHeightAt(world, x + a * cos - b * sin, y + a * sin + b * cos) < floor - 0.3) return false;
  }
  return true;
}

/** Hasta dónde busca un lugar para posarse. */
const LANDING_REACH = 34;

/** El lugar despejado más cercano. El avión lo prefiere un poco más adelante, para llegar planeando. */
function findLandingSpot(flyer: Flyer, { x, y, heading }: FlightState, world: FlightWorld): Point2D | null {
  const lead = flyer.kind === 'plane' ? 6 : 0;
  const [cx, cy] = [x + Math.cos(heading) * lead, y + Math.sin(heading) * lead];
  const { back, front, left, right } = flyer.bounds;
  // Entera dentro del mundo
  const marginX = Math.max(front, -back) * Math.abs(Math.cos(heading)) + Math.max(right, -left) * Math.abs(Math.sin(heading));
  const marginY = Math.max(front, -back) * Math.abs(Math.sin(heading)) + Math.max(right, -left) * Math.abs(Math.cos(heading));
  const fits = (px: number, py: number) => px >= marginX && py >= marginY && px <= world.columns - marginX && py <= world.rows - marginY
    && canLandAt(flyer, world, px, py, heading);
  if (fits(cx, cy)) return { x: cx, y: cy };
  for (let radius = 1; radius <= LANDING_REACH; radius++) {
    const steps = Math.ceil(radius * 6);
    for (let i = 0; i < steps; i++) {
      // Primero lo que está hacia delante, a un lado y al otro
      const side = heading + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / steps * Math.PI * 2;
      const [px, py] = [cx + Math.cos(side) * radius, cy + Math.sin(side) * radius];
      if (fits(px, py)) return { x: px, y: py };
    }
  }
  return null;
}

const GLIDE_SPEED = 7;

/** Pidiendo bajar, la nave se posa sola en el lugar despejado más cercano. */
function stepLanding(flyer: Flyer, state: FlightState, world: FlightWorld): FlightStep {
  const landing = state.landing ?? findLandingSpot(flyer, state, world);
  if (!landing) return { state: { ...state, rise: 0, speed: 0, turn: 0 }, events: [] };
  const [dx, dy] = [landing.x - state.x, landing.y - state.y];
  const away = Math.hypot(dx, dy);
  // Lo que todavía debe pasar por encima
  let highest = getFloorUnder(flyer, world, landing.x, landing.y, state.heading);
  const goal = highest;
  for (let along = 0; along < away; along += 0.7) {
    highest = Math.max(highest, getFloorUnder(flyer, world, state.x + dx * along / away, state.y + dy * along / away, state.heading));
  }
  const near = away < 0.05;
  const low = near ? goal : highest + (highest > goal ? CLEARANCE : 0);
  const speed = approach(Math.abs(state.speed), Math.min(GLIDE_SPEED, 0.6 + away * 1.4), ACCELERATION * 1.6 * STEP);
  const wanted = state.alt < low - 0.01 ? ESCAPE_CLIMB / 2
    // En la última parte llega casi parada; lejos, baja a medida que se acerca
    : -Math.min(STYLES[flyer.kind].sink + state.alt * 0.12, 0.7 + (state.alt - low) * 1.6);
  const rise = approach(state.rise, wanted, LIFT * STEP);
  const under = Math.min(state.alt, getFloorUnder(flyer, world, state.x, state.y, state.heading));
  const alt = Math.max(state.alt + rise * STEP, state.alt >= low ? low : under);
  const move = near ? away : Math.min(away, speed * STEP);
  const [x, y] = away > 0 ? [state.x + dx / away * move, state.y + dy / away * move] : [state.x, state.y];
  const next = { ...state, x, y, alt, rise, landing, turn: approach(state.turn, 0, 3 * STEP), speed: near ? 0 : speed, takingOff: false };
  // Mientras no quepa a esta altura, espera subiendo
  if (getFloorUnder(flyer, world, x, y, state.heading) > alt + 0.01) Object.assign(next, { x: state.x, y: state.y, speed: 0 });
  if (!near || alt > goal + 0.005) return { state: next, events: [] };
  return { state: { ...next, alt: goal, rise: 0, speed: 0, turn: 0, airborne: false, landing: null }, events: ['land'] };
}

const approach = (value: number, target: number, amount: number) =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Lo que hay que doblar para no salirse: 0 lejos del borde. */
function getEdgeTurn({ x, y, heading }: FlightState, { columns, rows }: FlightWorld): number {
  const near = Math.max(EDGE - x, x - columns + EDGE, EDGE - y, y - rows + EDGE);
  if (near <= 0) return 0;
  const away = wrapAngle(Math.atan2(rows / 2 - y, columns / 2 - x) - heading);
  // Si ya va hacia adentro, no hace falta corregir
  return Math.abs(away) < 0.9 ? 0 : Math.sign(away) * Math.min(1, near / (EDGE * 0.4));
}

export interface FlightStep { state: FlightState; events: FlightEvent[] }

export function stepFlight(flyer: Flyer, state: FlightState, input: FlightInput, world: FlightWorld): FlightStep {
  if (state.airborne && input.climb < 0) return stepLanding(flyer, state, world);
  const style = STYLES[flyer.kind];
  const isPlane = flyer.kind === 'plane';
  const next = { ...state, landing: null };
  const events: FlightEvent[] = [];
  const floor = getFloorUnder(flyer, world, state.x, state.y, state.heading);
  const wantsUp = input.climb > 0 || (isPlane && !state.airborne && input.forward > 0);
  // Un avión que rueda despacio y no pide nada, frena
  const running = isPlane && (state.airborne || wantsUp || state.takingOff);

  // Velocidad
  let target = 0;
  if (isPlane && running) target = style.cruise + (input.forward > 0 ? style.max - style.cruise : style.cruise - style.min) * input.forward;
  else if (!isPlane && state.airborne) target = input.forward > 0 ? style.max * input.forward : -style.min * input.forward;
  if (isPlane && !state.airborne && input.climb < 0) target = 0;
  next.speed = approach(state.speed, target, ACCELERATION * STEP);

  // Rumbo
  const edge = isPlane && state.airborne ? getEdgeTurn(state, world) : 0;
  next.turn = approach(state.turn, clamp(edge || input.turn, -1, 1), 4 * STEP);
  const grip = isPlane ? clamp(next.speed / style.cruise, 0, 1) : Number(state.airborne);
  let heading = wrapAngle(state.heading + next.turn * (edge ? EDGE_TURN : style.turn) * grip * STEP);

  // Altura
  if (!state.airborne) {
    const ready = isPlane ? next.speed >= LIFT_OFF_SPEED : input.climb > 0;
    if (ready && input.climb >= 0) {
      next.airborne = true;
      next.takingOff = isPlane;
      events.push('takeoff');
    }
  }
  if (next.takingOff && next.alt >= floor + TAKE_OFF_HEIGHT) next.takingOff = false;
  const direction = next.speed < 0 ? heading + Math.PI : heading;
  const reach = Math.abs(next.speed) * LOOK_AHEAD;
  let ahead = floor;
  for (let along = 1.5; along < reach + 1.5; along += 1.5) {
    const at = Math.min(along, reach);
    ahead = Math.max(ahead, getFloorUnder(flyer, world, state.x + Math.cos(direction) * at, state.y + Math.sin(direction) * at, heading));
  }
  const safe = ahead > 0 ? ahead + CLEARANCE : 0;
  const mustRise = next.airborne && state.alt < safe && (ahead > floor + 0.01 || state.alt < floor);
  let rise = 0;
  if (next.airborne) {
    if (mustRise) rise = ESCAPE_CLIMB;
    else if (input.climb > 0 || next.takingOff) rise = style.climb;
    if (state.alt >= style.ceiling && rise > 0 && !mustRise) rise = 0;
  }
  next.rise = approach(state.rise, rise, (mustRise ? 3 : 1) * LIFT * STEP);
  if (!next.airborne) next.rise = 0;
  let alt = state.alt + next.rise * STEP;

  // Avanza solo si allí cabe a esta altura; si no, espera subiendo
  let x = clamp(state.x + Math.cos(heading) * next.speed * STEP, 0, world.columns);
  let y = clamp(state.y + Math.sin(heading) * next.speed * STEP, 0, world.rows);
  let under = getFloorUnder(flyer, world, x, y, heading);
  if (under > Math.max(alt, state.alt) + 0.01 && under > floor) {
    [x, y, heading, under] = [state.x, state.y, state.heading, floor];
    next.speed *= 0.9;
    // En el suelo, algo delante también lo hace despegar
    if (!next.airborne && next.speed > 0.5) {
      next.airborne = true;
      events.push('takeoff');
    }
  }

  if (next.airborne) {
    if (alt < under && state.alt >= under) alt = under;
  } else if (under < alt - 0.01) {
    // Se le acabó el techo: baja planeando
    next.airborne = true;
  }
  return { state: { ...next, x, y, alt, heading }, events };
}
