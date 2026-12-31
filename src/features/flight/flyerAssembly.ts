/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reconoce qué construcciones pueden volar. Solo lee las piezas: no las modifica.
 *
 *  - Avión: tiene alas y, además, cabina, fuselaje o hélice.
 *  - Helicóptero: tiene cabina o tren de aterrizaje, y encima algo que gira.
 *  - Cohete: es alto y angosto, con tres o más rampas apoyadas a su alrededor.
 *
 * Coordenadas de grilla, igual que en `vehicleAssembly.ts`.
 */

import { BlockInstance } from '../../types';
import { getPieceFootprint } from '../builder/engine/builderEngine3D';
import { convexPolygonsOverlap, Point2D } from '../builder/engine/pieceTransform';
import { findRiders } from '../figures/riders';
import { getConnectedGroups } from '../livingBuilds/vehicleAssembly';
import { baseOf, centerOf, direction, findSpinners, isUpright, PROPELLER, ROTORS, sizeOf, Spinner, topOf, TURNTABLE } from './spinners';

export type FlyerKind = 'plane' | 'helicopter' | 'rocket';

export interface Flyer {
  /** Pieza que identifica a la nave mientras no cambie la construcción. */
  id: string;
  kind: FlyerKind;
  blockIds: string[];
  /** Hacia dónde mira, en radianes. */
  heading: number;
  center: Point2D;
  /** Caja que la envuelve, medida desde el centro a lo largo y a lo ancho. */
  bounds: { back: number; front: number; left: number; right: number };
  /** Altura de su base y de su punta. */
  base: number;
  top: number;
  spinners: Spinner[];
}

const WINGS = new Set(['avi-04-wing-straight', 'avi-05-wing-curved']);
const CABINS = new Set(['avi-01-small-plane-cockpit', 'avi-09-heli-cockpit']);
const HULLS = new Set(['avi-02-fuselage-short', 'avi-03-fuselage-long']);
const TAIL = 'avi-06-vertical-tail';
const GEAR = 'avi-08-landing-gear';
/** Rampas: su lado alto mira a -x sin girar. */
const RAMPS = new Set(['orbi_rampa_2x2', 'block_inclinado_1x2']);
const ROCKET_HEIGHT = 5;
const ROCKET_WIDTH = 4;
const ROCKET_FINS = 3;

const average = (points: Point2D[]): Point2D => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length, y: points.reduce((sum, p) => sum + p.y, 0) / points.length
});

/** Rampas en el suelo con su lado alto pegado al cuerpo: las aletas de un cohete. */
function findFins(body: BlockInstance[], ramps: BlockInstance[]): BlockInstance[] {
  const base = Math.min(...body.map(baseOf));
  const foot = body.filter(block => baseOf(block) === base).flatMap(getPieceFootprint);
  return ramps.filter(ramp => {
    if (!isUpright(ramp) || baseOf(ramp) !== base) return false;
    const center = centerOf(ramp);
    const high = direction(ramp, -1, 0);
    const reach = Math.abs(high.x) > 0.5 ? sizeOf(ramp).w / 2 : sizeOf(ramp).d / 2;
    const [x, y] = [center.x + high.x * (reach + 0.2), center.y + high.y * (reach + 0.2)];
    const touch = [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
    return foot.some(polygon => convexPolygonsOverlap(polygon, touch, 0.02));
  });
}

function isTower(body: BlockInstance[]): boolean {
  if (body.length === 0) return false;
  const width = Math.max(...body.map(b => b.x + sizeOf(b).w)) - Math.min(...body.map(b => b.x));
  const depth = Math.max(...body.map(b => b.y + sizeOf(b).d)) - Math.min(...body.map(b => b.y));
  const height = Math.max(...body.map(topOf)) - Math.min(...body.map(baseOf));
  return height >= ROCKET_HEIGHT && width <= ROCKET_WIDTH && depth <= ROCKET_WIDTH;
}

function getKind(group: BlockInstance[], spinners: Spinner[]): FlyerKind | null {
  const has = (test: (id: string) => boolean) => group.some(block => test(block.blockDefinitionId));
  const top = Math.max(...group.map(topOf));
  const rotor = spinners.some(({ axis, blockIds }) => axis[1] === 1 &&
    Math.max(...group.filter(block => blockIds.includes(block.instanceId)).map(topOf)) >= top - 2);
  if (rotor && has(id => CABINS.has(id) || id === GEAR)) return 'helicopter';
  if (has(id => WINGS.has(id)) && has(id => CABINS.has(id) || HULLS.has(id) || id === PROPELLER)) return 'plane';
  return null;
}

/** Hacia dónde mira: manda la cabina, después las hélices, la cola y las alas. */
function getHeading(group: BlockInstance[]): number {
  const middle = average(group.map(centerOf));
  const of = (test: (id: string) => boolean) => group.filter(block => test(block.blockDefinitionId));
  const between = (from: Point2D, to: Point2D): Point2D => ({ x: to.x - from.x, y: to.y - from.y });
  const cabins = of(id => CABINS.has(id));
  const propellers = of(id => id === PROPELLER);
  const tails = of(id => id === TAIL);
  const wings = of(id => WINGS.has(id));
  const clues: Point2D[] = [
    ...(cabins.length ? [between(middle, average(cabins.map(centerOf)))] : []),
    ...(propellers.length ? [average(propellers.map(block => direction(block, 0, -1)))] : []),
    ...(tails.length ? [between(average(tails.map(centerOf)), middle)] : []),
    ...(wings.length ? [direction(wings[0], 0, -1)] : [])
  ];
  // Una pista muy corta no dice nada: la cabina puede estar justo al centro
  const clue = clues.find(({ x, y }) => Math.hypot(x, y) > 0.4) ?? { x: 0, y: -1 };
  const lead = cabins[0] ?? propellers[0] ?? wings[0];
  const base = ((lead?.rotation || 0) % 90) * Math.PI / 180;
  return Math.round((Math.atan2(clue.y, clue.x) - base) / (Math.PI / 2)) * (Math.PI / 2) + base;
}

function describe(kind: FlyerKind, group: BlockInstance[], spinners: Spinner[]): Flyer {
  // El cohete es igual por todos lados: se va alejando de quien lo mira
  const heading = kind === 'rocket' ? -Math.PI / 2 : getHeading(group);
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const corners = group.flatMap(block => getPieceFootprint(block).flat());
  const along = corners.map(p => p.x * cos + p.y * sin);
  const across = corners.map(p => -p.x * sin + p.y * cos);
  const range = (values: number[]) => [Math.min(...values), Math.max(...values)];
  const [back, front] = range(along);
  const [left, right] = range(across);
  const [length, width] = [(back + front) / 2, (left + right) / 2];
  return {
    id: group[0].instanceId,
    kind,
    blockIds: group.map(block => block.instanceId),
    heading,
    center: { x: length * cos - width * sin, y: length * sin + width * cos },
    bounds: { back: back - length, front: front - length, left: left - width, right: right - width },
    base: Math.min(...group.map(baseOf)),
    top: Math.max(...group.map(topOf)),
    spinners
  };
}

/** `loose`: rampas sueltas que podrían ser aletas. */
function recognize(group: BlockInstance[], loose: BlockInstance[]): Flyer | null {
  const spinners = findSpinners(group);
  const kind = getKind(group, spinners);
  if (kind) return describe(kind, group, spinners);
  const body = group.filter(block => !RAMPS.has(block.blockDefinitionId));
  if (!isTower(body)) return null;
  const ramps = [...group, ...loose].filter(block => RAMPS.has(block.blockDefinitionId));
  const fins = findFins(body, ramps);
  if (fins.length < ROCKET_FINS) return null;
  return describe('rocket', [...new Set([...group, ...fins])], []);
}

/** La cabina y el fuselaje se tocan de costado, sin botones entre ellos, y son una sola nave. */
function joinHulls(groups: BlockInstance[][]): BlockInstance[][] {
  const isHull = (block: BlockInstance) => CABINS.has(block.blockDefinitionId) || HULLS.has(block.blockDefinitionId);
  const touches = (a: BlockInstance, b: BlockInstance) =>
    baseOf(a) < topOf(b) && baseOf(b) < topOf(a) &&
    getPieceFootprint(a).some(p => getPieceFootprint({ ...b, x: b.x + 0.1 * Math.sign(a.x - b.x), y: b.y + 0.1 * Math.sign(a.y - b.y) })
      .some(q => convexPolygonsOverlap(p, q, 0.02)));
  const joined: BlockInstance[][] = [];
  groups.forEach(group => {
    const hulls = group.filter(isHull);
    const near = joined.filter(other => hulls.some(a => other.some(b => isHull(b) && touches(a, b))));
    near.forEach(other => joined.splice(joined.indexOf(other), 1));
    joined.push([...near.flat(), ...group]);
  });
  return joined;
}

const mightFly = (id: string) => WINGS.has(id) || ROTORS.has(id) || RAMPS.has(id) || id === TURNTABLE;

/** Naves listas para despegar, de la que tiene más piezas a la que tiene menos. */
export function findFlyers(blocks: BlockInstance[]): Flyer[] {
  if (!blocks.some(block => mightFly(block.blockDefinitionId))) return [];
  const flyers: Flyer[] = [];
  const taken = new Set<string>();
  const add = (flyer: Flyer | null) => {
    if (!flyer || flyer.blockIds.some(id => taken.has(id))) return;
    flyers.push(flyer);
    flyer.blockIds.forEach(id => taken.add(id));
  };

  // Una figura es una sola cosa aunque se apoye en otra: el helicóptero no se lleva el edificio
  const figures = new Map<string, BlockInstance[]>();
  blocks.forEach(block => {
    if (block.assemblyId) figures.set(block.assemblyId, [...(figures.get(block.assemblyId) || []), block]);
  });
  figures.forEach(figure => {
    if (!figure.some(block => mightFly(block.blockDefinitionId)) || !recognize(figure, [])) return;
    const ids = new Set([...figure.map(block => block.instanceId), ...findRiders(figure.map(block => block.instanceId), blocks)]);
    add(recognize(blocks.filter(block => ids.has(block.instanceId)), []));
  });

  const rest = blocks.filter(block => !taken.has(block.instanceId));
  if (rest.some(block => mightFly(block.blockDefinitionId))) {
    const groups = joinHulls(getConnectedGroups(rest));
    const loose = groups.filter(group => group.length === 1).flat();
    groups.filter(group => group.length > 1).forEach(group => add(recognize(group, loose)));
  }
  return flyers.sort((a, b) => b.blockIds.length - a.blockIds.length);
}
