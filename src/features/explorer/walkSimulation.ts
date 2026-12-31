/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cómo camina, salta y flota ENERGY. Es determinista y no puede perderse: no se cae de la mesa,
 * no hay daño y, manteniendo el salto, llega a cualquier lugar construido.
 */

import { BlockInstance } from '../../types';
import { getPieceFootprint } from '../builder/engine/builderEngine3D';
import { getFloor, getGround, isBlocked, TABLE_TOP, WalkWorld } from './walkWorld';

/** Dirección en la mesa, de largo 0 a 1, y si se mantiene pulsado el salto. */
export interface WalkCommand { x: number; y: number; jump: boolean }

export interface WalkState {
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  /** Hacia dónde mira, en radianes. */
  heading: number;
  grounded: boolean;
  floating: boolean;
  /** Altura de lo que hay justo debajo. */
  ground: number;
  /** Distancia caminada: marca el paso. */
  distance: number;
  /** Tiempo con el salto pulsado sin soltarlo. */
  held: number;
}

export type WalkEvent = 'jump' | 'hop' | 'land';

export const STEP = 1 / 120;
export const WALK_SPEED = 4.2;
export const BODY_RADIUS = 0.36;
export const BODY_HEIGHT = 1.3;
/** Apoya un poco más ancho que el cuerpo: pisa siempre botones y no resbala en los bordes. */
export const FOOT_RADIUS = 0.45;
/** Desnivel que se camina sin saltar. */
export const STEP_HEIGHT = 0.35;
/** Un bloque de alto, contado desde la mesa hasta sus botones: se sube solo. */
export const HOP_HEIGHT = 1.3;
const ACCELERATION = 26;
const TURN_RATE = 12;
const GRAVITY = 22;
const MAX_FALL = 9;
const JUMP_RISE = 1.9;
const FLOAT_DELAY = 0.32;
const FLOAT_SPEED = 3;
/** Cuánto se puede flotar por encima de lo construido. */
const FLOAT_MARGIN = 3;
/** Cuánto se corrige de lado para acertar a una puerta. */
const DOORWAY_HELP = 0.4;

const speedToRise = (rise: number) => Math.sqrt(2 * GRAVITY * rise);

export const isBodyBlocked = (world: WalkWorld, x: number, y: number, h: number) =>
  isBlocked(world, x, y, BODY_RADIUS, h + STEP_HEIGHT, h + BODY_HEIGHT);

/** Cabe el cuerpo y hay algo debajo: nunca se sale de la mesa. */
function canStand(world: WalkWorld, x: number, y: number, h: number): boolean {
  return !isBodyBlocked(world, x, y, h) && getGround(world, x, y, FOOT_RADIUS, h + STEP_HEIGHT) !== null;
}

const approach = (value: number, target: number, amount: number) =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);

const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface WalkStep { state: WalkState; events: WalkEvent[] }

export function stepWalk(state: WalkState, command: WalkCommand, world: WalkWorld): WalkStep {
  const events: WalkEvent[] = [];
  const next = { ...state };
  const length = Math.hypot(command.x, command.y);
  const scale = length > 1 ? 1 / length : 1;
  const [dx, dy] = [command.x * scale, command.y * scale];

  next.vx = approach(state.vx, dx * WALK_SPEED, ACCELERATION * STEP);
  next.vy = approach(state.vy, dy * WALK_SPEED, ACCELERATION * STEP);
  if (length > 0.1) {
    const turn = wrapAngle(Math.atan2(dy, dx) - state.heading);
    next.heading = wrapAngle(state.heading + Math.max(-TURN_RATE * STEP, Math.min(TURN_RATE * STEP, turn)));
  }

  // Cada eje por separado: al rozar una pared se desliza por ella
  const move = (mx: number, my: number): boolean => {
    if (!mx && !my) return true;
    if (!canStand(world, next.x + mx, next.y + my, state.h)) return false;
    next.x += mx;
    next.y += my;
    return true;
  };
  const freeX = move(next.vx * STEP, 0);
  const freeY = move(0, next.vy * STEP);
  const wall: [number, number] = [freeX ? 0 : Math.sign(next.vx), freeY ? 0 : Math.sign(next.vy)];
  if (!freeX) next.vx = 0;
  if (!freeY) next.vy = 0;

  let hop = 0;
  if ((!freeX || !freeY) && length > 0.3) {
    // Solo cuenta lo que se empuja de frente, no la pared que se roza al pasar
    const pushesX = !freeX && Math.abs(dx) >= Math.abs(dy) * 0.6;
    const pushesY = !freeY && Math.abs(dy) >= Math.abs(dx) * 0.6;
    if (pushesX || pushesY) {
      const [wx, wy] = [pushesX ? wall[0] : 0, pushesY ? wall[1] : 0];
      if (state.grounded) hop = getHop(world, next, wx, wy);
      if (!hop) helpThroughDoorway(world, next, wx, wy, state.h);
    }
  }
  next.distance += Math.hypot(next.x - state.x, next.y - state.y);

  next.held = command.jump ? state.held + STEP : 0;
  const pressed = command.jump && state.held === 0;
  if (state.grounded && (pressed || hop)) {
    next.vh = speedToRise(pressed ? JUMP_RISE : hop + 0.3);
    next.grounded = false;
    events.push(pressed ? 'jump' : 'hop');
  }

  next.floating = !next.grounded && next.held > FLOAT_DELAY;
  if (!next.grounded) {
    if (next.floating) {
      const ceiling = world.top + FLOAT_MARGIN;
      next.vh = approach(next.vh, state.h < ceiling ? FLOAT_SPEED : 0, GRAVITY * STEP);
    } else {
      next.vh = Math.max(-MAX_FALL, next.vh - GRAVITY * STEP);
    }
    const h = state.h + next.vh * STEP;
    if (next.vh > 0 && isBodyBlocked(world, next.x, next.y, h)) next.vh = 0;
    else next.h = h;
  }

  const ground = getGround(world, next.x, next.y, FOOT_RADIUS, next.h + STEP_HEIGHT) ?? TABLE_TOP;
  next.ground = ground;
  if (next.grounded) {
    // Rampas y escalones bajos se siguen; desde más alto, se cae
    if (next.h - ground > STEP_HEIGHT) {
      next.grounded = false;
      next.vh = 0;
    } else if (!isBodyBlocked(world, next.x, next.y, ground)) {
      next.h = ground;
    } else {
      // El techo es bajo para subir ahí
      next.x = state.x;
      next.y = state.y;
      next.ground = state.ground;
    }
  } else if (next.vh <= 0 && next.h <= ground) {
    next.h = ground;
    next.vh = 0;
    next.grounded = true;
    next.floating = false;
    events.push('land');
  }
  return { state: next, events };
}

/** Cuánto hay que subir para pasar por encima de lo que estorba, o 0 si es una pared. */
function getHop(world: WalkWorld, { x, y, h }: WalkState, wx: number, wy: number): number {
  // Un poco más allá del borde, para ver encima de qué se va a quedar
  const reach = 0.3 / Math.hypot(wx, wy);
  const [tx, ty] = [x + wx * reach, y + wy * reach];
  const top = getGround(world, tx, ty, FOOT_RADIUS, h + HOP_HEIGHT);
  if (top === null || top <= h + STEP_HEIGHT) return 0;
  if (isBodyBlocked(world, tx, ty, top) || isBodyBlocked(world, x, y, top)) return 0;
  return top - h;
}

/** Si a un lado hay paso, lo acomoda hacia allá: acertar justo a una puerta es difícil. */
function helpThroughDoorway(world: WalkWorld, next: WalkState, wx: number, wy: number, h: number): void {
  if (wx && wy) return;
  for (let offset = 0.1; offset <= DOORWAY_HELP; offset += 0.1) {
    for (const side of [-1, 1]) {
      const [sx, sy] = [wy * side, wx * side];
      if (!canStand(world, next.x + sx * offset + wx * 0.1, next.y + sy * offset + wy * 0.1, h)) continue;
      const slide = WALK_SPEED * 0.6 * STEP;
      if (canStand(world, next.x + sx * slide, next.y + sy * slide, h)) {
        next.x += sx * slide;
        next.y += sy * slide;
      }
      return;
    }
  }
}

/** El lugar libre más cercano a `at`, por ejemplo al bajarse de un auto. */
export function createWalkStateNear(world: WalkWorld, at: { x: number; y: number; heading: number }): WalkState {
  let best: { x: number; y: number } | null = null;
  let bestDistance = Infinity;
  world.cells.forEach((row, r) => row.forEach((inside, c) => {
    const [x, y] = [c + 0.5, r + 0.5];
    const distance = Math.hypot(x - at.x, y - at.y);
    if (!inside || distance >= bestDistance || isBlocked(world, x, y, FOOT_RADIUS, 0, TABLE_TOP + BODY_HEIGHT)) return;
    best = { x, y };
    bestDistance = distance;
  }));
  const { x, y } = best ?? at;
  // Sin ningún lugar libre aparece arriba de todo, y baja
  const h = best ? getFloor(world, x, y) : world.top;
  return {
    x, y, h, vx: 0, vy: 0, vh: 0, heading: at.heading, grounded: !!best, floating: false, ground: h, distance: 0, held: 0
  };
}

/** Lugar libre sobre la mesa, del lado de la cámara y mirando hacia la creación. */
export function createWalkState(world: WalkWorld, blocks: BlockInstance[], viewer: { x: number; y: number }): WalkState {
  const points = blocks.flatMap(getPieceFootprint).flat();
  const rows = world.cells.length;
  const columns = world.cells[0]?.length ?? 0;
  const center = points.length === 0 ? { x: columns / 2, y: rows / 2 } : {
    x: (Math.min(...points.map(p => p.x)) + Math.max(...points.map(p => p.x))) / 2,
    y: (Math.min(...points.map(p => p.y)) + Math.max(...points.map(p => p.y))) / 2
  };
  const away = Math.hypot(viewer.x - center.x, viewer.y - center.y) || 1;
  const toViewer = { x: (viewer.x - center.x) / away, y: (viewer.y - center.y) / away };
  // Pasada la pieza más cercana a la cámara, con sitio para ver la creación entera
  const edge = Math.max(0, ...points.map(p => (p.x - center.x) * toViewer.x + (p.y - center.y) * toViewer.y));
  const wanted = { x: center.x + toViewer.x * (edge + 2.5), y: center.y + toViewer.y * (edge + 2.5) };

  let best = { x: center.x, y: center.y, h: world.top };
  let grounded = false;
  let bestDistance = Infinity;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const [x, y] = [column + 0.5, row + 0.5];
      const distance = Math.hypot(x - wanted.x, y - wanted.y);
      if (!world.cells[row][column] || distance >= bestDistance) continue;
      if (isBlocked(world, x, y, FOOT_RADIUS, 0, TABLE_TOP + BODY_HEIGHT)) continue;
      best = { x, y, h: getFloor(world, x, y) };
      grounded = true;
      bestDistance = distance;
    }
  }
  return {
    ...best, vx: 0, vy: 0, vh: 0, heading: Math.atan2(center.y - best.y, center.x - best.x),
    grounded, floating: false, ground: best.h, distance: 0, held: 0
  };
}
