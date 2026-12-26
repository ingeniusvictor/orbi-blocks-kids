/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dónde se esconde una chispa. Antes de elegir un lugar se recorre el camino con el movimiento
 * real de ENERGY, siguiendo la pista y sin saltar ni flotar: nadie se queda sin encontrarla.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import {
  BODY_HEIGHT, FOOT_RADIUS, HOP_HEIGHT, isBodyBlocked, STEP, STEP_HEIGHT, stepWalk, WalkState
} from '../explorer/walkSimulation';
import { getGround, isBlocked, TABLE_TOP, WalkWorld } from '../explorer/walkWorld';

export interface Place { x: number; y: number; h: number }

interface Stop extends Place {
  /** Desde qué paradas se llega aquí en un paso. */
  from: Stop[];
  /** Pasos desde el comienzo. */
  steps: number;
  /** Apoyado en medio y no en el filo de una pieza. */
  firm: boolean;
}

export interface HidingPlace extends Place {
  /** Próximos lugares por donde caminar para llegar, uno por casilla. Vacío si ya está al lado. */
  getTrail(from: Place, length: number): Place[];
}

/** Las paradas están a media casilla: así también pasan por el centro de una puerta. */
const GRID = 0.5;
const MOVES = [[GRID, 0], [-GRID, 0], [0, GRID], [0, -GRID]];
/** Más cerca del comienzo no hay nada que buscar. */
const MIN_STEPS = 8;
/** Y si no hay más sitio, al menos fuera del alcance de la mano. */
const TOO_CLOSE = 3;
/** Un mundo entero es muy grande: la chispa nunca se esconde más lejos que esto. */
const MAX_STEPS = 64;
/** De cuántos lugares se comprueba si se ven desde el comienzo. */
const LOOKS = 60;
/** Cuántos caminos se prueban, y cuánto se camina en cada uno. */
const TRIES = 10;
const TRY_SECONDS = 25;
export const FOUND_DISTANCE = 1;

/** Con ENERGY ahí, ¿ya la encontró? */
export const isFound = (from: Place, place: Place) =>
  Math.hypot(place.x - from.x, place.y - from.y) < FOUND_DISTANCE && Math.abs(place.h - from.h) < BODY_HEIGHT;

const columnOf = (x: number, y: number) => Math.round(x / GRID) * 4096 + Math.round(y / GRID);

const isFirm = (world: WalkWorld, x: number, y: number, h: number) =>
  (getGround(world, x, y, 0.15, h + 0.1) ?? -Infinity) > h - 0.65;

/** Altura a la que queda ENERGY al dar un paso hacia ahí, o `null` si no puede. */
function stepTo(world: WalkWorld, from: Place, x: number, y: number): number | null {
  const floor = getGround(world, x, y, FOOT_RADIUS, from.h + STEP_HEIGHT);
  if (floor !== null && !isBodyBlocked(world, x, y, from.h) && !isBodyBlocked(world, x, y, floor)) return floor;
  const top = getGround(world, x, y, FOOT_RADIUS, from.h + HOP_HEIGHT);
  if (top === null || top <= from.h + STEP_HEIGHT) return null;
  // Se sube a un lugar firme; por el filo solo se pasa al bajar
  if (!isFirm(world, x, y, top)) return null;
  return isBodyBlocked(world, x, y, top) || isBodyBlocked(world, from.x, from.y, top) ? null : top;
}

/** Todo lo que se alcanza caminando desde `start`, por columna. */
function explore(world: WalkWorld, start: Place): Map<number, Stop[]> {
  const stops = new Map<number, Stop[]>();
  const find = (x: number, y: number, h: number) => stops.get(columnOf(x, y))?.find(s => Math.abs(s.h - h) < 0.1);
  const add = (stop: Stop) => {
    const column = columnOf(stop.x, stop.y);
    const others = stops.get(column);
    if (others) others.push(stop);
    else stops.set(column, [stop]);
    return stop;
  };
  const queue = [add({ x: start.x, y: start.y, h: start.h, from: [], steps: 0, firm: false })];
  for (const stop of queue) {
    if (stop.steps >= MAX_STEPS) break;
    MOVES.forEach(([mx, my]) => {
      const [x, y] = [stop.x + mx, stop.y + my];
      const h = stepTo(world, stop, x, y);
      if (h === null) return;
      let next = find(x, y, h);
      if (!next) queue.push(next = add({ x, y, h, from: [], steps: stop.steps + 1, firm: isFirm(world, x, y, h) }));
      next.from.push(stop);
    });
  }
  return stops;
}

/** Casillas ocupadas por la creación y las que la rodean. */
function getSurroundings(blocks: BlockInstance[]): Set<number> {
  const near = new Set<number>();
  blocks.forEach(block => {
    const { w, d } = getPlacementProfile(
      block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0
    ).dimensions;
    for (let x = Math.floor(block.x) - 1; x <= block.x + w; x++) {
      for (let y = Math.floor(block.y) - 1; y <= block.y + d; y++) near.add(x * 4096 + y);
    }
  });
  return near;
}

/** Se comprueba de los pies a la cabeza: si asoma un poco, ya no está escondida. */
const isInSight = (world: WalkWorld, viewer: Place, { x, y, h }: Place) =>
  [0.45, 0.8, 1.1].some(up => isPointInSight(world, viewer, { x, y, h: h + up }));

function isPointInSight(world: WalkWorld, viewer: Place, place: Place): boolean {
  const { h } = place;
  const length = Math.hypot(place.x - viewer.x, place.y - viewer.y, h - viewer.h);
  for (let at = 0; at < length - 0.6; at += 0.25) {
    const t = at / length;
    const height = viewer.h + (h - viewer.h) * t;
    if (isBlocked(world, viewer.x + (place.x - viewer.x) * t, viewer.y + (place.y - viewer.y) * t, 0.1, height - 0.1, height + 0.1)) return false;
  }
  return true;
}

/** El lugar con su pista: desde cada parada, por dónde seguir. */
function createHidingPlace(world: WalkWorld, stops: Map<number, Stop[]>, goal: Stop): HidingPlace {
  const next = new Map<Stop, Stop | null>([[goal, null]]);
  const queue = [goal];
  for (const stop of queue) {
    stop.from.forEach(before => {
      if (next.has(before)) return;
      next.set(before, stop);
      queue.push(before);
    });
  }

  const findStop = (from: Place): Stop | null => {
    let found: Stop | null = null;
    let closest = 2;
    for (let mx = -2 * GRID; mx <= 2 * GRID; mx += GRID) {
      for (let my = -2 * GRID; my <= 2 * GRID; my += GRID) {
        stops.get(columnOf(from.x + mx, from.y + my))?.forEach(option => {
          // Bajar es fácil; subir hasta una parada puede no serlo
          const rise = option.h - from.h;
          const away = Math.hypot(option.x - from.x, option.y - from.y) + (rise > 0 ? rise * 2 : -rise * 0.5);
          if (away < closest && next.has(option)) [found, closest] = [option, away];
        });
      }
    }
    return found;
  };

  const getTrail = (from: Place, length: number): Place[] => {
    const trail: Place[] = [];
    let stop = findStop(from);
    if (stop) {
      for (let i = 1; trail.length < length; i++) {
        stop = next.get(stop) ?? null;
        if (!stop) break;
        if (i % 2 === 0) trail.push({ x: stop.x, y: stop.y, h: stop.h });
      }
      return trail;
    }
    // Llegó flotando a un sitio sin camino de vuelta: se señala en línea recta
    const away = Math.hypot(goal.x - from.x, goal.y - from.y);
    for (let i = 1; i <= length && i < away; i++) {
      const [x, y] = [from.x + ((goal.x - from.x) * i) / away, from.y + ((goal.y - from.y) * i) / away];
      trail.push({ x, y, h: getGround(world, x, y, 0.1, from.h + HOP_HEIGHT) ?? from.h });
    }
    return trail;
  };
  return { x: goal.x, y: goal.y, h: goal.h, getTrail };
}

/** Camina de verdad detrás de la pista, como lo haría un niño que nunca salta. */
export function canFollow(world: WalkWorld, start: WalkState, place: HidingPlace): boolean {
  let state = start;
  let aim: Place = place;
  for (let i = 0; i < TRY_SECONDS / STEP; i++) {
    if (isFound(state, place)) return true;
    if (i % 12 === 0) [aim = place] = place.getTrail(state, 1);
    const angle = Math.atan2(aim.y - state.y, aim.x - state.x);
    state = stepWalk(state, { x: Math.cos(angle), y: Math.sin(angle), jump: false }, world).state;
  }
  return false;
}

/**
 * `start` es donde empieza ENERGY y `viewer`, la cámara. Prefiere detrás, dentro y encima de lo
 * construido; `random` hace que cada paseo sea distinto. `null` si no hay sitio.
 */
export function findHidingPlace(
  world: WalkWorld, blocks: BlockInstance[], start: WalkState, viewer: Place, random: () => number
): HidingPlace | null {
  const stops = explore(world, start);
  const near = getSurroundings(blocks);
  const reached = [...stops.values()].flat().filter(stop => stop.firm);
  const far = reached.filter(stop => stop.steps >= MIN_STEPS);
  const around = far.filter(stop => near.has(Math.floor(stop.x) * 4096 + Math.floor(stop.y)));
  const options = (around.length ? around : far.length ? far : reached.filter(stop => stop.steps >= TOO_CLOSE)).map(stop => {
    const covered = isBlocked(world, stop.x, stop.y, 0.2, stop.h + 1, stop.h + 5);
    // En un paso estrecho, como el marco de una puerta, estorba más de lo que se esconde
    const tight = isBlocked(world, stop.x, stop.y, 0.9, stop.h + 0.4, stop.h + 1.2);
    return {
      stop,
      score: random() * 4 + (covered ? 2 : 0) + (stop.h > TABLE_TOP + 0.5 ? 1.5 : 0) - (tight ? 1.5 : 0)
        + Math.min(1, stop.steps / 40)
    };
  }).sort((a, b) => b.score - a.score).slice(0, LOOKS);
  options.forEach(option => { if (!isInSight(world, viewer, option.stop)) option.score += 3; });
  options.sort((a, b) => b.score - a.score);

  const failed: Stop[] = [];
  for (const { stop } of options) {
    if (failed.length === TRIES) break;
    // Junto a un lugar al que no se llegó, tampoco se llegará
    if (failed.some(other => Math.hypot(other.x - stop.x, other.y - stop.y) < 2 && Math.abs(other.h - stop.h) < 1)) continue;
    const place = createHidingPlace(world, stops, stop);
    if (canFollow(world, start, place)) return place;
    failed.push(stop);
  }
  return null;
}
