/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BlockInstance } from '../types';
import { findVehicles, pickVehicle, Vehicle } from '../features/livingBuilds/vehicleAssembly';
import {
  createDriveState, createDriveWorld, DriveInput, DriveState, getVehiclePolygon, MAX_REVERSE_SPEED, MAX_SPEED, STEP, stepDrive
} from '../features/livingBuilds/driveSimulation';
import { VehicleRig } from '../features/livingBuilds/vehicleRig';
import { getTableFootprint } from '../features/builder/engine/builderEngine3D';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../features/builder/data/motionStarterKit';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';

const COLUMNS = 32;
const ROWS = 24;
let counter = 0;
const piece = (blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `p${counter++}`, blockDefinitionId, x, y, z, rotation, colorId: 'foton'
});
const CHASSIS = 'motion-01-chassis-2x4';
const LONG_CHASSIS = 'motion-02-chassis-2x6';
const NOSE = 'motion-04-front-curved-2x2';
const WHEEL = 'block_rueda_1x1';

const cells = getTableFootprint('mesa-classic', COLUMNS, ROWS).activeCellMask;
const worldOf = (vehicle: Vehicle, blocks: BlockInstance[]) => createDriveWorld(vehicle, blocks, cells);

function drive(vehicle: Vehicle, blocks: BlockInstance[], input: DriveInput, seconds: number, from = createDriveState(vehicle)) {
  const world = worldOf(vehicle, blocks);
  let state: DriveState = from;
  let bumps = 0;
  for (let t = 0; t < seconds; t += STEP) {
    const step = stepDrive(vehicle, state, input, world);
    state = step.state;
    if (step.bumped) bumps++;
  }
  return { state, bumps };
}

/** Diez autos que un niño podría armar, todos cerca del centro de la mesa. */
const CARS: Record<string, BlockInstance[]> = {
  'solo el chasis': [piece(CHASSIS, 14, 11)],
  'chasis con bloque': [piece(CHASSIS, 14, 11), piece('block_2x2', 15, 11, 1)],
  'chasis largo': [piece(LONG_CHASSIS, 13, 11), piece('block_2x2', 13, 11, 1), piece('block_2x2', 17, 11, 1)],
  'auto con cabina y trompa': [
    piece(CHASSIS, 14, 11), piece(NOSE, 16, 11, 1), piece('motion-06-train-cab-2x2', 14, 11, 1)
  ],
  'auto girado 90°': [piece(CHASSIS, 14, 10, 0, 90), piece('block_2x2', 14, 11, 1)],
  'auto girado 180°': [piece(CHASSIS, 14, 11, 0, 180), piece('block_2x2', 15, 11, 1)],
  'auto en diagonal': [piece(CHASSIS, 14, 11, 0, 45), piece('block_1x1', 15.5, 11.5, 1, 45)],
  'vagón abierto': [piece('motion-12-open-wagon-2x4', 14, 11)],
  'torre rodante': [
    piece(CHASSIS, 14, 11), ...[1, 2, 3, 4, 5].map(z => piece('block_2x2', 15, 11, z))
  ],
  'cuerpo de bloques y cuatro ruedas': [
    piece('orbi_block_2x4', 14, 11), piece('block_2x2', 15, 11, 1),
    piece(WHEEL, 14, 10), piece(WHEEL, 17, 10), piece(WHEEL, 14, 13), piece(WHEEL, 17, 13)
  ]
};

describe('Reconocer un vehículo', () => {
  it.each(Object.entries(CARS))('%s: todas sus piezas viajan juntas', (_, blocks) => {
    const vehicles = findVehicles(blocks);
    expect(vehicles).toHaveLength(1);
    expect([...vehicles[0].blockIds].sort()).toEqual(blocks.map(b => b.instanceId).sort());
  });

  it('no despierta lo que no puede rodar', () => {
    expect(findVehicles([])).toEqual([]);
    expect(findVehicles([piece('block_2x2', 3, 3), piece('block_2x2', 3, 3, 1)])).toEqual([]);
    expect(findVehicles([piece(WHEEL, 5, 5)])).toEqual([]);
    // Ruedas cerca, pero sin tocar nada
    expect(findVehicles([
      piece('orbi_block_2x4', 14, 11), piece(WHEEL, 14, 8), piece(WHEEL, 17, 8), piece(WHEEL, 14, 15), piece(WHEEL, 17, 15)
    ])).toEqual([]);
    // Un chasis subido a una torre no toca la mesa
    expect(findVehicles([piece('orbi_block_2x4', 14, 11), piece(CHASSIS, 14, 11, 1)])).toEqual([]);
  });

  it('un bloque vecino que no está encajado se queda en la mesa', () => {
    const chassis = piece(CHASSIS, 14, 11);
    const [vehicle] = findVehicles([chassis, piece('block_2x2', 18, 11)]);
    expect(vehicle.blockIds).toEqual([chassis.instanceId]);
  });

  it('mira hacia la trompa aunque el chasis apunte al revés', () => {
    const facing = (blocks: BlockInstance[]) => {
      const { heading } = findVehicles(blocks)[0];
      return [Math.round(Math.cos(heading)) + 0, Math.round(Math.sin(heading)) + 0];
    };
    expect(facing([piece(CHASSIS, 14, 11), piece(NOSE, 16, 11, 1)])).toEqual([1, 0]);
    expect(facing([piece(CHASSIS, 14, 11), piece(NOSE, 14, 11, 1, 180)])).toEqual([-1, 0]);
    expect(facing([piece(CHASSIS, 14, 10, 0, 90)])).toEqual([0, 1]);
  });

  it('elige el vehículo seleccionado y, si no hay, el que tiene más piezas', () => {
    const small = [piece(CHASSIS, 2, 2)];
    const big = [piece(CHASSIS, 14, 11), piece('block_2x2', 15, 11, 1)];
    const vehicles = findVehicles([...small, ...big]);
    expect(vehicles).toHaveLength(2);
    expect(pickVehicle(vehicles, null)?.blockIds).toContain(big[1].instanceId);
    expect(pickVehicle(vehicles, small[0].instanceId)?.blockIds).toEqual([small[0].instanceId]);
    expect(pickVehicle([], null)).toBeNull();
  });

  it('el tren de ejemplo puede rodar y el avión no', () => {
    const trains = findVehicles(ORBI_MOTION_TRAIN_STARTER_BLOCKS);
    expect(trains).toHaveLength(1);
    expect(trains[0].isLocomotive).toBe(true);
    expect(trains[0].wagons).toHaveLength(2);
    expect(findVehicles(ORBI_AVIATION_PLANE_STARTER_BLOCKS)).toEqual([]);
  });

  it('responde rápido en una creación de 600 piezas', () => {
    const blocks = [...CARS['chasis con bloque']];
    for (let i = 0; blocks.length < 600; i++) {
      const x = (i * 2) % 12;
      blocks.push(piece('block_2x2', x, 2 * (Math.floor(i / 6) % 12), Math.floor(i / 72)));
    }
    const start = performance.now();
    expect(findVehicles(blocks)).toHaveLength(1);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe('Conducir', () => {
  it.each(Object.entries(CARS))('%s: avanza hacia su frente, dobla y retrocede', (_, blocks) => {
    const [vehicle] = findVehicles(blocks);
    const start = createDriveState(vehicle);
    const forward = drive(vehicle, blocks, { throttle: 1, steer: 0 }, 0.8).state;
    const moved = (forward.x - start.x) * Math.cos(vehicle.heading) + (forward.y - start.y) * Math.sin(vehicle.heading);
    expect(moved).toBeGreaterThan(1.5);
    expect(forward.heading).toBeCloseTo(vehicle.heading, 9);

    expect(drive(vehicle, blocks, { throttle: 1, steer: 1 }, 0.8).state.heading).toBeGreaterThan(vehicle.heading + 0.1);
    expect(drive(vehicle, blocks, { throttle: 1, steer: -1 }, 0.8).state.heading).toBeLessThan(vehicle.heading - 0.1);
    expect(drive(vehicle, blocks, { throttle: -1, steer: 0 }, 0.8).state.distance).toBeLessThan(-0.8);
  });

  it('frena solo al soltar y respeta la velocidad máxima', () => {
    const blocks = [piece(CHASSIS, 2, 11)];
    const [vehicle] = findVehicles(blocks);
    const fast = drive(vehicle, blocks, { throttle: 1, steer: 0 }, 1.5).state;
    expect(fast.speed).toBe(MAX_SPEED);
    expect(drive(vehicle, blocks, { throttle: 0, steer: 0 }, 1, fast).state.speed).toBe(0);
    const middle = [piece(CHASSIS, 24, 11)];
    expect(drive(findVehicles(middle)[0], middle, { throttle: -1, steer: 0 }, 1.5).state.speed).toBe(-MAX_REVERSE_SPEED);
  });

  it('nunca se cae de la mesa ni atraviesa otra construcción, pase lo que pase', () => {
    const tower = [piece('block_2x2', 22, 11), piece('block_2x2', 22, 11, 1), piece('block_2x2', 8, 5), piece('orbi_block_2x4', 14, 17)];
    const blocks = [...CARS['auto con cabina y trompa'], ...tower];
    const [vehicle] = findVehicles(blocks);
    const world = worldOf(vehicle, blocks);
    let state = createDriveState(vehicle);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let bumps = 0;
    for (let i = 0; i < 400; i++) {
      const input = { throttle: Math.floor(random() * 3) - 1, steer: Math.floor(random() * 3) - 1 };
      for (let k = 0; k < 60; k++) {
        const step = stepDrive(vehicle, state, input, world);
        state = step.state;
        if (step.bumped) bumps++;
      }
      getVehiclePolygon(vehicle, state).forEach(corner => {
        expect(corner.x).toBeGreaterThanOrEqual(-1e-3);
        expect(corner.x).toBeLessThanOrEqual(COLUMNS + 1e-3);
        expect(corner.y).toBeGreaterThanOrEqual(-1e-3);
        expect(corner.y).toBeLessThanOrEqual(ROWS + 1e-3);
      });
    }
    expect(bumps).toBeGreaterThan(0);
  });

  it('se detiene ante una torre y puede salir marcha atrás', () => {
    const blocks = [piece(CHASSIS, 10, 11), piece('block_2x2', 17, 11)];
    const [vehicle] = findVehicles(blocks);
    const hit = drive(vehicle, blocks, { throttle: 1, steer: 0 }, 3);
    expect(hit.bumps).toBeGreaterThan(0);
    expect(hit.state.x + vehicle.bounds.front).toBeLessThanOrEqual(17.05);
    expect(drive(vehicle, blocks, { throttle: -1, steer: 0 }, 1.5, hit.state).state.x).toBeLessThan(hit.state.x - 1);
  });

  it('una pieza pegada al auto no lo deja atrapado', () => {
    const blocks = [piece(CHASSIS, 14, 11), piece('orbi_block_2x4', 14, 13), piece('block_2x2', 12, 11)];
    const [vehicle] = findVehicles(blocks);
    expect(drive(vehicle, blocks, { throttle: 1, steer: 0 }, 1).state.x).toBeGreaterThan(vehicle.pivot.x + 2);
  });

  it('los vagones siguen a la locomotora sin soltarse, también marcha atrás', () => {
    const blocks = ORBI_MOTION_TRAIN_STARTER_BLOCKS.map(b => ({ ...b, x: b.x + 14, y: b.y + 5 }));
    const [train] = findVehicles(blocks);
    const world = worldOf(train, blocks);
    const gap = (state: DriveState) => {
      const back = train.couplers!.back;
      return Math.hypot(
        state.x + Math.cos(state.heading) * back - state.wagons[0].x,
        state.y + Math.sin(state.heading) * back - state.wagons[0].y
      );
    };
    let state = createDriveState(train);
    const rest = gap(state);
    const inputs = [{ throttle: 1, steer: -1 }, { throttle: -1, steer: 1 }, { throttle: 1, steer: 1 }];
    inputs.forEach(input => {
      for (let i = 0; i < 90; i++) {
        state = stepDrive(train, state, input, world).state;
        expect(gap(state)).toBeCloseTo(rest, 9);
      }
      expect(Math.abs(Math.sin(state.heading - state.wagons[0].heading))).toBeLessThanOrEqual(Math.sin(0.9) + 1e-9);
    });
    expect(state.wagons[0].heading).not.toBeCloseTo(state.heading, 2);
  });

  it('un vagón puesto al revés también se engancha', () => {
    const blocks = [piece('motion-03-locomotive-chassis-2x4', 16, 11), piece(CHASSIS, 12, 11, 0, 180)];
    const [train] = findVehicles(blocks);
    expect(train.wagons).toHaveLength(1);
    expect(Math.cos(train.wagons[0].heading)).toBeCloseTo(1, 9);
    const { state } = drive(train, blocks, { throttle: 1, steer: 0 }, 0.8);
    expect(state.wagons[0].x - train.wagons[0].pivot.x).toBeCloseTo(state.x - train.pivot.x, 6);
  });

  it('repite el mismo recorrido con los mismos mandos', () => {
    const blocks = CARS['chasis largo'];
    const [vehicle] = findVehicles(blocks);
    const run = () => drive(vehicle, blocks, { throttle: 1, steer: 0.5 }, 2).state;
    expect(run()).toEqual(run());
  });
});

describe('Mover el dibujo sin tocar la creación', () => {
  function buildScene(blocks: BlockInstance[]) {
    const scene = new THREE.Scene();
    const pieces: Record<string, THREE.Group> = {};
    blocks.forEach(b => {
      const group = new THREE.Group();
      group.userData = { instanceId: b.instanceId };
      group.position.set(b.x + 2 - COLUMNS / 2, b.z || 0, b.y + 1 - ROWS / 2);
      const inner = new THREE.Group();
      inner.position.y = 0.5;
      inner.rotation.set(0, 0, 0);
      group.add(inner);
      [-1, 1].forEach(x => {
        const wheel = new THREE.Group();
        wheel.userData = { isMotionWheel: true };
        wheel.position.set(x, -0.2, 1);
        wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 24).rotateX(Math.PI / 2)));
        inner.add(wheel);
      });
      scene.add(group);
      pieces[b.instanceId] = group;
    });
    return { pieces };
  }

  it('rueda, gira las ruedas según lo recorrido y vuelve exactamente a su lugar', () => {
    const blocks = [piece(CHASSIS, 10, 11)];
    const before = JSON.stringify(blocks);
    const { pieces } = buildScene(blocks);
    const group = pieces[blocks[0].instanceId];
    const rest = group.position.clone();
    const [vehicle] = findVehicles(blocks);
    const input = { current: { throttle: 1, steer: 0 } };
    const speeds: number[] = [];
    const rig = new VehicleRig({
      vehicle, world: worldOf(vehicle, blocks), input, reducedMotion: false, onFrame: s => speeds.push(s)
    }, id => pieces[id], COLUMNS, ROWS);
    const camera = new THREE.PerspectiveCamera(45, 1.5);
    const target = new THREE.Vector3();
    for (let i = 0; i < 60; i++) rig.update(1 / 60, camera, target);

    expect(group.position.x - rest.x).toBeCloseTo(rig.state.distance, 6);
    expect(group.position.z).toBeCloseTo(rest.z, 6);
    expect(speeds[59]).toBeGreaterThan(speeds[0]);
    const [rearWheel, frontWheel] = group.children[0].children;
    expect(rearWheel.rotation.z).toBeCloseTo(-rig.state.distance / 0.35, 2);

    input.current = { throttle: 1, steer: 1 };
    for (let i = 0; i < 30; i++) rig.update(1 / 60, camera, target);
    expect(frontWheel.rotation.y).toBeLessThan(0);
    expect(rearWheel.rotation.y).toBe(0);
    // Doblar a la derecha: en Three.js, z crece hacia quien mira
    expect(group.position.z).toBeGreaterThan(rest.z);

    rig.dispose();
    expect(group.position.toArray()).toEqual(rest.toArray());
    expect(group.rotation.y).toBe(0);
    expect(frontWheel.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
    expect(JSON.stringify(blocks)).toBe(before);
  });
});
