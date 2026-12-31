/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Conducción determinista: mismos controles, mismo recorrido. No es física general, es un juguete
 * que siempre responde, nunca vuelca y no puede romper nada.
 */

import { BlockInstance } from '../../types';
import { getPieceFootprint } from '../builder/engine/builderEngine3D';
import { convexPolygonsOverlap, Point2D } from '../builder/engine/pieceTransform';
import { getTravellingBlockIds, Vehicle } from './vehicleAssembly';

/** `throttle`: 1 avanza y -1 retrocede. `steer`: 1 dobla a la derecha y -1 a la izquierda. */
export interface DriveInput { throttle: number; steer: number }

export interface Pose { x: number; y: number; heading: number }

export interface DriveState extends Pose {
  speed: number;
  steer: number;
  /** Distancia rodada con signo: define cuánto giran las ruedas. */
  distance: number;
  /** Dónde va cada vagón. */
  wagons: Pose[];
}

export interface DriveWorld {
  obstacles: Point2D[][];
  /** Celdas de la mesa por fila y columna. */
  cells: boolean[][];
}

export const MAX_SPEED = 6;
export const MAX_REVERSE_SPEED = 3;
export const STEP = 1 / 120;
const ACCELERATION = 7;
const BRAKING = 12;
const MAX_STEER = 0.6;
const STEER_RATE = 3.5;
const BOUNCE = 0.35;
const MIN_BUMP_SPEED = 0.8;
/** Cuánto puede doblarse un enganche: evita que el vagón se cruce al retroceder. */
const MAX_COUPLING_ANGLE = 0.9;

const restPose = (vehicle: Vehicle): Pose => ({ x: vehicle.pivot.x, y: vehicle.pivot.y, heading: vehicle.heading });

export const createDriveState = (vehicle: Vehicle): DriveState => ({
  ...restPose(vehicle), speed: 0, steer: 0, distance: 0, wagons: vehicle.wagons.map(restPose)
});

/** Cada vagón es arrastrado por el enganche de quien va delante. */
function pullWagons(vehicle: Vehicle, front: Pose, wagons: Pose[]): Pose[] {
  let leader = vehicle;
  let leaderPose = front;
  return vehicle.wagons.map((wagon, i) => {
    const back = leader.couplers!.back;
    const hitch = {
      x: leaderPose.x + Math.cos(leaderPose.heading) * back,
      y: leaderPose.y + Math.sin(leaderPose.heading) * back
    };
    // Largo de la barra tal como quedó construida
    const reach = Math.hypot(
      leader.pivot.x + Math.cos(leader.heading) * back - wagon.pivot.x,
      leader.pivot.y + Math.sin(leader.heading) * back - wagon.pivot.y
    );
    const angle = Math.atan2(hitch.y - wagons[i].y, hitch.x - wagons[i].x);
    const bend = Math.atan2(Math.sin(angle - leaderPose.heading), Math.cos(angle - leaderPose.heading));
    const heading = leaderPose.heading + Math.max(-MAX_COUPLING_ANGLE, Math.min(MAX_COUPLING_ANGLE, bend));
    leader = wagon;
    leaderPose = { x: hitch.x - Math.cos(heading) * reach, y: hitch.y - Math.sin(heading) * reach, heading };
    return leaderPose;
  });
}

export function getVehiclePolygon(vehicle: Vehicle, state: Pose): Point2D[] {
  const cos = Math.cos(state.heading);
  const sin = Math.sin(state.heading);
  const { back, front, left, right } = vehicle.bounds;
  return [[back, left], [front, left], [front, right], [back, right]].map(([a, b]) => ({
    x: state.x + a * cos - b * sin,
    y: state.y + a * sin + b * cos
  }));
}

/** `moved`: otros vehículos que durante el juego quedaron lejos de donde se construyeron. */
export function createDriveWorld(
  vehicle: Vehicle, blocks: BlockInstance[], cells: boolean[][],
  moved: { blockIds: Set<string>; shapes: { polygon: Point2D[]; base: number }[] } = { blockIds: new Set(), shapes: [] }
): DriveWorld {
  const own = new Set(getTravellingBlockIds(vehicle));
  const height = Math.max(vehicle.height, ...vehicle.wagons.map(w => w.height));
  return {
    obstacles: [
      ...blocks
        .filter(b => !own.has(b.instanceId) && !moved.blockIds.has(b.instanceId) && (b.z || 0) < height)
        .flatMap(getPieceFootprint),
      ...moved.shapes.filter(shape => shape.base < height).map(shape => shape.polygon)
    ],
    cells
  };
}

const EDGE_TOLERANCE = 1e-6;

function isOnTable(p: Point2D, cells: boolean[][]): boolean {
  // Un borde apoyado justo en el límite todavía está sobre la mesa
  return [-EDGE_TOLERANCE, EDGE_TOLERANCE].some(ex => [-EDGE_TOLERANCE, EDGE_TOLERANCE].some(ey =>
    cells[Math.floor(p.y + ey)]?.[Math.floor(p.x + ex)]
  ));
}

/** Qué toca el vehículo en esa posición: índices de obstáculos y de esquinas fuera de la mesa. */
function getContacts(vehicle: Vehicle, state: DriveState, world: DriveWorld): Set<string> {
  const contacts = new Set<string>();
  [vehicle, ...vehicle.wagons].forEach((unit, u) => {
    const polygon = getVehiclePolygon(unit, u === 0 ? state : state.wagons[u - 1]);
    world.obstacles.forEach((obstacle, i) => {
      if (convexPolygonsOverlap(polygon, obstacle)) contacts.add(`${u}o${i}`);
    });
    polygon.forEach((corner, i) => {
      if (!isOnTable(corner, world.cells)) contacts.add(`${u}c${i}`);
    });
  });
  return contacts;
}

const approach = (value: number, target: number, amount: number) =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);

export interface DriveStep { state: DriveState; bumped: boolean }

/** Avanza un paso fijo. Si algo estorba, el vehículo rebota suave y se queda donde estaba. */
export function stepDrive(vehicle: Vehicle, state: DriveState, input: DriveInput, world: DriveWorld): DriveStep {
  const target = input.throttle > 0 ? MAX_SPEED * input.throttle : MAX_REVERSE_SPEED * input.throttle;
  const isBraking = input.throttle === 0 || target * state.speed < 0;
  const speed = approach(state.speed, target, (isBraking ? BRAKING : ACCELERATION) * STEP);
  const steer = approach(state.steer, input.steer * MAX_STEER, STEER_RATE * STEP);
  if (speed === 0) return { state: { ...state, speed, steer }, bumped: false };

  const heading = state.heading + (speed / vehicle.wheelbase) * Math.tan(steer) * STEP;
  const pose: Pose = {
    x: state.x + Math.cos(heading) * speed * STEP,
    y: state.y + Math.sin(heading) * speed * STEP,
    heading
  };
  const next: DriveState = {
    ...pose, speed, steer,
    distance: state.distance + speed * STEP,
    wagons: pullWagons(vehicle, pose, state.wagons)
  };

  const contacts = getContacts(vehicle, next, world);
  if (contacts.size > 0) {
    // Lo que ya tocaba al empezar no lo atrapa: solo frenan los contactos nuevos
    const before = getContacts(vehicle, state, world);
    if ([...contacts].some(c => !before.has(c))) {
      const hard = Math.abs(speed) > MIN_BUMP_SPEED;
      return { state: { ...state, steer, speed: hard ? -speed * BOUNCE : 0 }, bumped: hard };
    }
  }
  return { state: next, bumped: false };
}
