/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Todo lo construido a lo que ENERGY se puede subir, ruede o vuele, y dónde quedó estacionado
 * durante el juego. Nada de esto se guarda: al volver a construir, todo está en su lugar.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { Point2D } from '../builder/engine/pieceTransform';
import { FlightState, getBlockObstacles, Obstacle } from '../flight/flightSimulation';
import { findFlyers, Flyer } from '../flight/flyerAssembly';
import { DriveState, getVehiclePolygon } from './driveSimulation';
import { findVehicles, getTravellingBlockIds, Vehicle } from './vehicleAssembly';

export type Ride =
  | { kind: 'drive'; id: string; blockIds: string[]; vehicle: Vehicle }
  | { kind: 'fly'; id: string; blockIds: string[]; flyer: Flyer };

/** Dónde quedó cada uno desde que se empezó a jugar. */
export interface ParkedRides { drive: Map<string, DriveState>; fly: Map<string, FlightState> }

export const createParkedRides = (): ParkedRides => ({ drive: new Map(), fly: new Map() });

/** Del más grande al más chico. Un auto con alas vuela. */
export function findRides(blocks: BlockInstance[]): Ride[] {
  const flyers = findFlyers(blocks);
  const flying = new Set(flyers.flatMap(flyer => flyer.blockIds));
  const vehicles = findVehicles(blocks).filter(vehicle => !getTravellingBlockIds(vehicle).some(id => flying.has(id)));
  return [
    ...flyers.map((flyer): Ride => ({ kind: 'fly', id: flyer.id, blockIds: flyer.blockIds, flyer })),
    ...vehicles.map((vehicle): Ride => ({ kind: 'drive', id: vehicle.id, blockIds: getTravellingBlockIds(vehicle), vehicle }))
  ].sort((a, b) => b.blockIds.length - a.blockIds.length);
}

/** El que el niño tiene elegido o, si no hay ninguno, el más grande. */
export const pickRide = (rides: Ride[], selectedBlockId: string | null): Ride | null =>
  rides.find(ride => selectedBlockId !== null && ride.blockIds.includes(selectedBlockId)) ?? rides[0] ?? null;

const FLYER_ICONS = { plane: '✈️', helicopter: '🚁', rocket: '🚀' };

export const getRideIcon = (ride: Ride): string =>
  ride.kind === 'fly' ? FLYER_ICONS[ride.flyer.kind] : ride.vehicle.isLocomotive ? '🚂' : '🚗';

function getBoxPolygon({ back, front, left, right }: Flyer['bounds'], { x, y, heading }: { x: number; y: number; heading: number }): Point2D[] {
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  return [[back, left], [front, left], [front, right], [back, right]]
    .map(([a, b]) => ({ x: x + a * cos - b * sin, y: y + a * sin + b * cos }));
}

export interface RideShape extends Obstacle { base: number }

/** Lo que ocupa ahora: donde se construyó o donde se dejó estacionado. */
export function getRideShapes(ride: Ride, parked: ParkedRides): RideShape[] {
  if (ride.kind === 'fly') {
    const { flyer } = ride;
    const at = parked.fly.get(ride.id);
    const pose = at ?? { ...flyer.center, heading: flyer.heading };
    const base = at?.alt ?? flyer.base;
    return [{ polygon: getBoxPolygon(flyer.bounds, pose), base, top: base + flyer.top - flyer.base }];
  }
  const { vehicle } = ride;
  const at = parked.drive.get(ride.id);
  return [vehicle, ...vehicle.wagons].map((unit, u) => ({
    polygon: getVehiclePolygon(unit, !at ? { ...unit.pivot, heading: unit.heading } : u === 0 ? at : at.wagons[u - 1]),
    base: 0, top: unit.height
  }));
}

/** Lo que se movió de su lugar durante el juego: cuenta donde está ahora y no donde se construyó. */
export function getMovedRides(rides: Ride[], parked: ParkedRides, except?: string): { blockIds: Set<string>; shapes: RideShape[] } {
  const moved = rides.filter(ride => ride.id !== except && parked[ride.kind].has(ride.id));
  return {
    blockIds: new Set(moved.flatMap(ride => ride.blockIds)),
    shapes: moved.flatMap(ride => getRideShapes(ride, parked))
  };
}

/** Lo que estorba a una nave: las piezas ajenas donde están ahora. */
export function getFlightObstacles(ride: Ride, blocks: BlockInstance[], rides: Ride[], parked: ParkedRides): Obstacle[] {
  const moved = getMovedRides(rides, parked, ride.id);
  const own = new Set(ride.blockIds);
  return [
    ...getBlockObstacles(blocks.filter(({ instanceId }) => !own.has(instanceId) && !moved.blockIds.has(instanceId))),
    ...moved.shapes
  ];
}

/** Aire que necesita ENERGY encima de la cabeza. */
const HEADROOM = 1.4;

export interface Seat { x: number; y: number; h: number }

/** Dónde va de pie ENERGY: arriba, cerca del centro y sin nada encima. `spinning` no sirve de asiento. */
export function findSeat(blocks: BlockInstance[], spinning: string[] = []): Seat {
  const boxes = blocks.map(block => {
    const { w, d, h } = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
    return { id: block.instanceId, x: block.x, y: block.y, w, d, base: block.z || 0, top: (block.z || 0) + h };
  });
  const middle = {
    x: (Math.min(...boxes.map(b => b.x)) + Math.max(...boxes.map(b => b.x + b.w))) / 2,
    y: (Math.min(...boxes.map(b => b.y)) + Math.max(...boxes.map(b => b.y + b.d))) / 2
  };
  const seats = boxes.filter(b => !spinning.includes(b.id)).map(b => {
    const x = Math.max(b.x + Math.min(0.5, b.w / 2), Math.min(b.x + b.w - Math.min(0.5, b.w / 2), middle.x));
    const y = Math.max(b.y + Math.min(0.5, b.d / 2), Math.min(b.y + b.d - Math.min(0.5, b.d / 2), middle.y));
    const free = boxes.every(o => o === b || o.top <= b.top + 0.01 || o.base >= b.top + HEADROOM ||
      x + 0.4 <= o.x || x - 0.4 >= o.x + o.w || y + 0.4 <= o.y || y - 0.4 >= o.y + o.d);
    return { x, y, h: b.top, w: b.w, free, away: Math.hypot(x - middle.x, y - middle.y) };
  }).filter(seat => seat.free);
  // Mejor un techo amplio y centrado que la punta de una chimenea
  const best = seats.sort((a, b) => (b.h - b.away * 0.8 + Math.min(b.w, 2)) - (a.h - a.away * 0.8 + Math.min(a.w, 2)))[0];
  return best ?? { ...middle, h: Math.max(...boxes.map(b => b.top)) };
}

export interface RideSpot { id: string; shapes: RideShape[] }

/** Desde cuán lejos se puede subir. */
const BOARD_REACH = 1.3;

function getDistance({ x, y }: Point2D, polygon: Point2D[]): number {
  let [inside, best] = [true, Infinity];
  let side = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const [ex, ey] = [b.x - a.x, b.y - a.y];
    const cross = ex * (y - a.y) - ey * (x - a.x);
    if (side !== 0 && Math.sign(cross) !== side) inside = false;
    side = side || Math.sign(cross);
    const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)));
    best = Math.min(best, Math.hypot(x - a.x - ex * t, y - a.y - ey * t));
  });
  return inside ? 0 : best;
}

/** Lo que ENERGY tiene al alcance de la mano, o debajo de los pies. */
export function findNearRide(spots: RideSpot[], { x, y, h }: { x: number; y: number; h: number }): string | null {
  let [near, best]: [string | null, number] = [null, BOARD_REACH];
  spots.forEach(({ id, shapes }) => shapes.forEach(({ polygon, base, top }) => {
    const distance = getDistance({ x, y }, polygon);
    if (distance >= best || h > top + 1.5 || h + 1.5 < base) return;
    [near, best] = [id, distance];
  }));
  return near;
}
