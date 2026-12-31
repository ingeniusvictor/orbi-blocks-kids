/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reconoce qué construcciones de la mesa pueden rodar. Solo lee las piezas: no las modifica.
 *
 * Un vehículo es un conjunto de piezas unidas que se apoya en la mesa sobre dos ejes:
 *  - un chasis con ruedas, o
 *  - tres o más ruedas sueltas, en paralelo, tocando con su cara el costado de la construcción.
 *
 * Coordenadas de grilla: x = columna, y = fila, z = altura. Los ángulos crecen de x hacia y.
 */

import { BlockDefinition, BlockInstance } from '../../types';
import { getBlockDefinitionById } from '../../data/blockCatalog';
import { getBlock3DDimensions, getPieceFootprint, getPlacementProfile, isSupported3D } from '../builder/engine/builderEngine3D';
import { checkHorizontalTouch } from '../builder/engine/physicalValidator';
import { convexPolygonsOverlap, Point2D, rotateLocalVector } from '../builder/engine/pieceTransform';

export interface Vehicle {
  /** Pieza con ruedas que identifica al vehículo mientras no cambie la construcción. */
  id: string;
  blockIds: string[];
  /** Hacia dónde mira, en radianes. */
  heading: number;
  /** Centro del eje trasero: el punto alrededor del cual dobla. */
  pivot: Point2D;
  wheelbase: number;
  /** Caja que lo envuelve, medida desde el pivote a lo largo y a lo ancho. */
  bounds: { back: number; front: number; left: number; right: number };
  height: number;
  /** Extremos con enganche, medidos desde el pivote. Solo los chasis los tienen. */
  couplers: { back: number; front: number } | null;
  isLocomotive: boolean;
  /** Vagones enganchados detrás, en orden. */
  wagons: Vehicle[];
}

interface Axle { blockId: string; center: Point2D; direction: Point2D }

/** Piezas de aviación que se unen por el costado y no por arriba. */
const SIDE_MOUNTED = new Set([
  'avi-04-wing-straight', 'avi-05-wing-curved', 'avi-06-vertical-tail', 'avi-07-propeller-front'
]);
const FRONT_PIECE = 'motion-04-front-curved-2x2';
/** Lo que distingue a una locomotora de un auto o un vagón. */
const LOCOMOTIVE_PARTS = new Set(['motion-03-locomotive-chassis-2x4', 'motion-08-chimney-1x1']);
/** Separación máxima entre dos chasis cuyos enganches se tocan. */
const MAX_COUPLING_GAP = 1.01;

const isUpright = (block: BlockInstance) => (block.rotationX || 0) % 360 === 0 && (block.rotationY || 0) % 360 === 0;
const isLooseWheel = (def?: BlockDefinition) => def?.geometryTemplate === 'WheelTemplate';

function getCenter(block: BlockInstance): Point2D {
  const { w, d } = getPlacementProfile(
    block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0
  ).dimensions;
  return { x: block.x + w / 2, y: block.y + d / 2 };
}

const localToWorld = (block: BlockInstance, x: number, y: number): Point2D => {
  const [wx, wy] = rotateLocalVector([x, y, 0], block.rotation);
  return { x: wx, y: wy };
};

function containsPoint(polygon: Point2D[], p: Point2D): boolean {
  let sign = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign !== 0 && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

function restsOn(upper: BlockInstance, lower: BlockInstance): boolean {
  if (isSupported3D(
    upper.instanceId, upper.blockDefinitionId, upper.x, upper.y, upper.z || 0,
    upper.rotation, [lower], upper.rotationX || 0, upper.rotationY || 0
  )) return true;
  // Las piezas guiadas por conector quedan en posiciones fraccionarias, fuera de las celdas
  return getBlockDefinitionById(upper.blockDefinitionId)?.placementStrategy === 'connector' &&
    getPieceFootprint(upper).some(a => getPieceFootprint(lower).some(b => convexPolygonsOverlap(a, b, 0.1)));
}

/** La rueda suelta se sujeta por una de sus caras planas. */
function wheelTouches(wheel: BlockInstance, body: BlockInstance): boolean {
  const height = (wheel.z || 0) + 0.5;
  const bodyZ = body.z || 0;
  if (height <= bodyZ || height >= bodyZ + getBlock3DDimensions(body.blockDefinitionId).h) return false;
  const center = getCenter(wheel);
  const reach = getBlock3DDimensions(wheel.blockDefinitionId).d / 2 + 0.25;
  return [reach, -reach].some(side => {
    const offset = localToWorld(wheel, 0, side);
    return getPieceFootprint(body).some(p => containsPoint(p, { x: center.x + offset.x, y: center.y + offset.y }));
  });
}

/** Agrupa las piezas que están realmente unidas entre sí. */
export function getConnectedGroups(blocks: BlockInstance[]): BlockInstance[][] {
  const parent = blocks.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const join = (a: number, b: number) => { parent[find(a)] = find(b); };

  const byTop = new Map<number, number[]>();
  const reach = blocks.map((block, i) => {
    const { w, d, h } = getPlacementProfile(
      block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0
    ).dimensions;
    const top = (block.z || 0) + h;
    const sameTop = byTop.get(top);
    if (sameTop) sameTop.push(i);
    else byTop.set(top, [i]);
    return { x: block.x + w / 2, y: block.y + d / 2, radius: Math.hypot(w, d) / 2 };
  });
  // Descarta sin más cálculo las piezas que están lejos
  const isNear = (i: number, j: number) => {
    const limit = reach[i].radius + reach[j].radius + 0.5;
    return Math.abs(reach[i].x - reach[j].x) < limit && Math.abs(reach[i].y - reach[j].y) < limit;
  };

  blocks.forEach((block, i) => {
    if ((block.z || 0) > 0) {
      (byTop.get(block.z || 0) || []).forEach(j => {
        if (isNear(i, j) && find(i) !== find(j) && restsOn(block, blocks[j])) join(i, j);
      });
    }
    const wheel = isLooseWheel(getBlockDefinitionById(block.blockDefinitionId)) && isUpright(block);
    const sideMounted = SIDE_MOUNTED.has(block.blockDefinitionId);
    if (!wheel && !sideMounted) return;
    blocks.forEach((other, j) => {
      if (i === j || !isNear(i, j) || find(i) === find(j)) return;
      if (wheel && isLooseWheel(getBlockDefinitionById(other.blockDefinitionId))) return;
      if (wheel ? wheelTouches(block, other) : checkHorizontalTouch(block, other)) join(i, j);
    });
  });

  const groups = new Map<number, BlockInstance[]>();
  blocks.forEach((block, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) || []), block]);
  });
  return [...groups.values()];
}

/** Ejes de una pieza con ruedas propias. Coincide con el dibujo del chasis. */
function getChassisAxles(block: BlockInstance): Axle[] {
  const center = getCenter(block);
  const offset = (getBlock3DDimensions(block.blockDefinitionId).w - 2) / 2;
  const direction = localToWorld(block, 1, 0);
  return [-offset, offset].map(x => {
    const p = localToWorld(block, x, 0);
    return { blockId: block.instanceId, center: { x: center.x + p.x, y: center.y + p.y }, direction };
  });
}

function describeVehicle(group: BlockInstance[]): Vehicle | null {
  const rolling = group.filter(b => (b.z || 0) === 0 && isUpright(b));
  const chassis = rolling.filter(b => getBlockDefinitionById(b.blockDefinitionId)?.wheelSystem);
  let axles: Axle[] = chassis.flatMap(getChassisAxles);

  if (chassis.length === 0) {
    const wheels = rolling
      .filter(b => isLooseWheel(getBlockDefinitionById(b.blockDefinitionId)))
      .map(b => ({ blockId: b.instanceId, center: getCenter(b), direction: localToWorld(b, 1, 0) }));
    const isParallel = (a: Axle, b: Axle) =>
      Math.abs(a.direction.x * b.direction.y - a.direction.y * b.direction.x) < 1e-6;
    axles = wheels
      .map(wheel => wheels.filter(other => isParallel(wheel, other)))
      .reduce((best, set) => (set.length > best.length ? set : best), [] as Axle[]);
    if (axles.length < 3) return null;
  }
  if (axles.length === 0) return null;

  let { x: dx, y: dy } = axles[0].direction;
  // La trompa curva indica dónde va el frente; sin ella manda la pieza con ruedas.
  const noses = group.filter(b => b.blockDefinitionId === FRONT_PIECE && isUpright(b));
  const middle = axles.reduce((sum, a) => sum + a.center.x * dx + a.center.y * dy, 0) / axles.length;
  const nosePosition = noses.reduce((sum, nose) => {
    const c = getCenter(nose);
    return sum + c.x * dx + c.y * dy - middle;
  }, 0);
  if (nosePosition < -1e-6) { dx = -dx; dy = -dy; }

  const along = (p: Point2D) => p.x * dx + p.y * dy;
  const across = (p: Point2D) => -p.x * dy + p.y * dx;
  const positions = axles.map(a => along(a.center));
  const rear = Math.min(...positions);
  const wheelbase = Math.max(...positions) - rear;
  if (wheelbase < 1) return null;

  const chassisAlong = chassis.flatMap(b => getPieceFootprint(b).flat()).map(along);
  const corners = group.flatMap(b => getPieceFootprint(b).flat());
  const sides = axles.map(a => across(a.center));
  const centerLine = (Math.min(...sides) + Math.max(...sides)) / 2;
  return {
    id: axles[0].blockId,
    blockIds: group.map(b => b.instanceId),
    heading: Math.atan2(dy, dx),
    pivot: { x: rear * dx - centerLine * dy, y: rear * dy + centerLine * dx },
    wheelbase,
    bounds: {
      back: Math.min(...corners.map(along)) - rear,
      front: Math.max(...corners.map(along)) - rear,
      left: Math.min(...corners.map(across)) - centerLine,
      right: Math.max(...corners.map(across)) - centerLine
    },
    height: Math.max(...group.map(b => (b.z || 0) + getPlacementProfile(
      b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0
    ).dimensions.h)),
    couplers: chassis.length > 0
      ? { back: Math.min(...chassisAlong) - rear, front: Math.max(...chassisAlong) - rear }
      : null,
    isLocomotive: chassis.length > 0 && group.some(b => LOCOMOTIVE_PARTS.has(b.blockDefinitionId)),
    wagons: []
  };
}

/** El mismo vehículo mirando al lado contrario. */
function turnAround(v: Vehicle): Vehicle {
  return {
    ...v,
    heading: Math.atan2(-Math.sin(v.heading), -Math.cos(v.heading)),
    pivot: { x: v.pivot.x + v.wheelbase * Math.cos(v.heading), y: v.pivot.y + v.wheelbase * Math.sin(v.heading) },
    bounds: {
      back: v.wheelbase - v.bounds.front, front: v.wheelbase - v.bounds.back,
      left: -v.bounds.right, right: -v.bounds.left
    },
    couplers: v.couplers && { back: v.wheelbase - v.couplers.front, front: v.wheelbase - v.couplers.back }
  };
}

/** Si `wagon` está enganchado detrás de `leader`, lo devuelve mirando hacia él. */
function coupleBehind(leader: Vehicle, wagon: Vehicle): Vehicle | null {
  if (!leader.couplers || !wagon.couplers) return null;
  const cos = Math.cos(leader.heading);
  const sin = Math.sin(leader.heading);
  const parallel = Math.cos(leader.heading - wagon.heading);
  if (Math.abs(parallel) < 1 - 1e-6) return null;
  const aligned = parallel > 0 ? wagon : turnAround(wagon);
  const dx = aligned.pivot.x - leader.pivot.x;
  const dy = aligned.pivot.y - leader.pivot.y;
  if (Math.abs(-dx * sin + dy * cos) > 0.01) return null;
  const gap = leader.couplers.back - (dx * cos + dy * sin + aligned.couplers!.front);
  return gap > -0.01 && gap <= MAX_COUPLING_GAP ? aligned : null;
}

/** Une los vagones a quien los lleva. Empieza por las locomotoras y luego por quien va primero. */
function formTrains(vehicles: Vehicle[]): Vehicle[] {
  const free = new Set(vehicles);
  const collectWagons = (leader: Vehicle): Vehicle[] => {
    const wagons: Vehicle[] = [];
    for (let last: Vehicle | undefined = leader; last !== undefined;) {
      const current: Vehicle = last;
      last = undefined;
      for (const candidate of free) {
        const wagon = candidate.isLocomotive ? null : coupleBehind(current, candidate);
        if (!wagon) continue;
        free.delete(candidate);
        wagons.push(wagon);
        last = wagon;
        break;
      }
    }
    return wagons;
  };
  const isPulled = (v: Vehicle) => [...free].some(other => other !== v && coupleBehind(other, v) !== null &&
    Math.cos(other.heading - v.heading) > 0);

  const trains: Vehicle[] = [];
  const lead = (v: Vehicle) => {
    if (!free.delete(v)) return;
    trains.push({ ...v, wagons: collectWagons(v) });
  };
  vehicles.filter(v => v.isLocomotive).forEach(lead);
  vehicles.filter(v => free.has(v) && !isPulled(v)).forEach(lead);
  vehicles.forEach(lead);
  return trains;
}

/** Todas las piezas que se mueven, incluidos los vagones. */
export const getTravellingBlockIds = (v: Vehicle): string[] => [v, ...v.wagons].flatMap(unit => unit.blockIds);

/** Vehículos listos para rodar, del que tiene más piezas al que tiene menos. */
export function findVehicles(blocks: BlockInstance[]): Vehicle[] {
  const hasWheels = blocks.some(b => {
    const def = getBlockDefinitionById(b.blockDefinitionId);
    return def?.wheelSystem || isLooseWheel(def);
  });
  if (!hasWheels) return [];
  return formTrains(getConnectedGroups(blocks).map(describeVehicle).filter((v): v is Vehicle => v !== null))
    .sort((a, b) => getTravellingBlockIds(b).length - getTravellingBlockIds(a).length);
}

/** El vehículo que el niño tiene elegido o, si no hay ninguno, el más grande. */
export function pickVehicle(vehicles: Vehicle[], selectedBlockId: string | null): Vehicle | null {
  return vehicles.find(v => selectedBlockId !== null && getTravellingBlockIds(v).includes(selectedBlockId)) || vehicles[0] || null;
}
