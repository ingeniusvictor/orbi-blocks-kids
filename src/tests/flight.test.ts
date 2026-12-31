/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, expect, it } from 'vitest';
import { FIGURES, getFigure } from '../features/figures/figures';
import { moveTo, quarterTurn } from '../features/figures/groupPlacement';
import { findFlyers } from '../features/flight/flyerAssembly';
import {
  createFlightState, createFlightWorld, FlightInput, FlightState, FlightWorld, getBlockObstacles, getFloorUnder, STEP, stepFlight
} from '../features/flight/flightSimulation';
import { Flyer } from '../features/flight/flyerAssembly';
import { BlockInstance } from '../types';

const figure = (id: string, x = 20, y = 20, name = id): BlockInstance[] =>
  moveTo(getFigure(id)!.pieces.map((p, i) => ({ ...p, instanceId: `${name}-${i}`, assemblyId: name })), { x, y, z: 0 });
const loosen = (blocks: BlockInstance[]) => blocks.map(({ assemblyId: _assembly, ...block }) => block);

describe('Reconocer lo que vuela', () => {
  it('de todas las figuras, solo vuelan el avión, el helicóptero y el cohete', () => {
    const flying = FIGURES.filter(({ id }) => findFlyers(figure(id)).length > 0).map(({ id }) => id);
    expect(flying.sort()).toEqual(['helicopter', 'orbi-airplane-starter', 'rocket']);
  });

  it.each([['orbi-airplane-starter', 'plane'], ['helicopter', 'helicopter'], ['rocket', 'rocket']])(
    '%s se reconoce también armado a mano, sin ser una figura', (id, kind) => {
      const blocks = loosen(figure(id));
      const flyers = findFlyers(blocks);
      expect(flyers.map(f => f.kind)).toEqual([kind]);
      expect([...flyers[0].blockIds].sort()).toEqual(blocks.map(b => b.instanceId).sort());
    });

  it('mira hacia su cabina, en las cuatro direcciones', () => {
    ['orbi-airplane-starter', 'helicopter'].forEach(id => {
      let blocks = figure(id);
      let before = findFlyers(blocks)[0].heading;
      for (let turn = 0; turn < 4; turn++) {
        blocks = quarterTurn(blocks);
        const { heading, center } = findFlyers(blocks)[0];
        expect(Math.cos(heading - before - Math.PI / 2)).toBeCloseTo(1, 6);
        const cabin = blocks.find(b => /cockpit/.test(b.blockDefinitionId))!;
        expect((cabin.x + 1 - center.x) * Math.cos(heading) + (cabin.y + 1 - center.y) * Math.sin(heading)).toBeGreaterThan(0);
        before = heading;
      }
    });
  });

  it('las hélices y el rotor giran; el resto de la nave no', () => {
    const plane = findFlyers(figure('orbi-airplane-starter'))[0];
    expect(plane.spinners.map(s => s.blockIds.length)).toEqual([1, 1]);
    const helicopter = findFlyers(figure('helicopter'))[0];
    expect(helicopter.spinners).toHaveLength(1);
    expect(helicopter.spinners[0].blockIds).toHaveLength(4);
    expect(helicopter.spinners[0].axis).toEqual([0, 1, 0]);
  });

  it('un helicóptero sobre un edificio despega solo, y se lleva lo que tiene encima', () => {
    const floor = [0, 4, 8].flatMap((dx, i) => [0, 2, 4, 6, 8].map((dy, j): BlockInstance => ({
      instanceId: `f${i}${j}`, blockDefinitionId: 'orbi_block_2x4', x: 18 + dx, y: 18 + dy, z: 0, rotation: 0, colorId: 'gaia'
    })));
    const helicopter = figure('helicopter', 19, 18).map(b => ({ ...b, z: b.z! + 1 }));
    const [flyer] = findFlyers([...floor, ...helicopter]);
    expect(flyer.blockIds).toHaveLength(helicopter.length);
    expect(flyer.base).toBe(1);
  });
});

const COLUMNS = 96, ROWS = 80;
const open = createFlightWorld(COLUMNS, ROWS, []);
const flyerOf = (id: string, x = 40, y = 40) => findFlyers(figure(id, x, y))[0];

function fly(flyer: Flyer, state: FlightState, input: Partial<FlightInput>, seconds: number, world: FlightWorld = open) {
  const events: string[] = [];
  let deepest = 0;
  for (let t = 0; t < seconds; t += STEP) {
    const step = stepFlight(flyer, state, { turn: 0, forward: 0, climb: 0, ...input }, world);
    state = step.state;
    events.push(...step.events);
    deepest = Math.max(deepest, getFloorUnder(flyer, world, state.x, state.y, state.heading) - state.alt);
  }
  return { state, events, deepest };
}

describe('Volar', () => {
  it('quieto en el suelo si nadie toca nada', () => {
    ['orbi-airplane-starter', 'helicopter', 'rocket'].forEach(id => {
      const flyer = flyerOf(id);
      expect(fly(flyer, createFlightState(flyer), {}, 2).state).toEqual(createFlightState(flyer));
    });
  });

  it('el avión corre, despega solo y se queda a una buena altura', () => {
    const plane = flyerOf('orbi-airplane-starter');
    const { state, events } = fly(plane, createFlightState(plane), { forward: 1 }, 3);
    expect(events).toEqual(['takeoff']);
    const after = fly(plane, state, {}, 3);
    expect(after.state.alt).toBeGreaterThan(5);
    expect(after.state.alt).toBeCloseTo(fly(plane, after.state, {}, 2).state.alt, 1);
    expect(after.state.speed).toBeCloseTo(8, 1);
  });

  it('bajando, el avión se posa y frena hasta quedar quieto', () => {
    const plane = flyerOf('orbi-airplane-starter');
    const up = fly(plane, createFlightState(plane), { climb: 1, turn: 0.6 }, 4).state;
    const { state, events } = fly(plane, up, { climb: -1, turn: 0.6 }, 12);
    expect(events).toEqual(['land']);
    expect([state.alt, state.speed, state.airborne]).toEqual([0, 0, false]);
  });

  it('el helicóptero y el cohete suben derecho y se quedan flotando', () => {
    ['helicopter', 'rocket'].forEach(id => {
      const flyer = flyerOf(id);
      const { state } = fly(flyer, createFlightState(flyer), { climb: 1 }, 2);
      expect([state.x, state.y]).toEqual([flyer.center.x, flyer.center.y]);
      expect(state.alt).toBeGreaterThan(6);
      const still = fly(flyer, state, {}, 3).state;
      expect(Math.abs(still.alt - fly(flyer, still, {}, 3).state.alt)).toBeLessThan(0.01);
      expect(fly(flyer, still, { climb: -1 }, 14).state.airborne).toBe(false);
    });
  });

  it('nunca atraviesa lo construido ni se sale del mundo, haga lo que haga el niño', () => {
    // Una ciudad de torres de distinta altura
    const towers = Array.from({ length: 24 }, (_, i) => ({ x: 8 + (i % 6) * 15, y: 6 + Math.floor(i / 6) * 19, h: 3 + (i * 7) % 14 }));
    const world = createFlightWorld(COLUMNS, ROWS, towers.map(({ x, y, h }) => ({
      polygon: [{ x, y }, { x: x + 4, y }, { x: x + 4, y: y + 4 }, { x, y: y + 4 }], top: h
    })));
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ['orbi-airplane-starter', 'helicopter', 'rocket'].forEach(id => {
      const flyer = flyerOf(id, 43, 27);
      let state = fly(flyer, createFlightState(flyer), { climb: 1, forward: 1 }, 2, world).state;
      let moved = 0;
      for (let i = 0; i < 120; i++) {
        const input = { turn: Math.round(random() * 2 - 1), forward: Math.round(random() * 2 - 1), climb: Math.round(random() * 2 - 1.2) };
        const before = state;
        const step = fly(flyer, state, input, 1.5, world);
        state = step.state;
        moved += Math.hypot(state.x - before.x, state.y - before.y);
        expect(step.deepest, `${id} ${i}`).toBeLessThan(0.02);
        expect(state.x >= 0 && state.x <= COLUMNS && state.y >= 0 && state.y <= ROWS).toBe(true);
      }
      expect(moved).toBeGreaterThan(80);
    });
  });

  it('suelto en el aire, el avión da vueltas dentro del mundo sin quedar pegado al borde', () => {
    const plane = flyerOf('orbi-airplane-starter');
    let state = fly(plane, createFlightState(plane), { forward: 1 }, 3).state;
    for (let i = 0; i < 40; i++) {
      const next = fly(plane, state, { turn: i % 5 === 0 ? 1 : 0 }, 2).state;
      expect(Math.hypot(next.x - state.x, next.y - state.y)).toBeGreaterThan(4);
      expect(next.x > 0.5 && next.x < COLUMNS - 0.5 && next.y > 0.5 && next.y < ROWS - 0.5).toBe(true);
      state = next;
    }
  });

  it('pedir bajar siempre termina en el suelo despejado, también en una ciudad llena de árboles', () => {
    const trees = Array.from({ length: 48 }, (_, i) => ({ x: 4 + (i % 8) * 11.5, y: 5 + Math.floor(i / 8) * 13, h: 4 + (i * 5) % 7 }));
    const forest = createFlightWorld(COLUMNS, ROWS, trees.map(({ x, y, h }) => ({
      polygon: [{ x, y }, { x: x + 2, y }, { x: x + 2, y: y + 2 }, { x, y: y + 2 }], top: h
    })));
    ['orbi-airplane-starter', 'helicopter', 'rocket'].forEach(id => {
      const flyer = flyerOf(id);
      [[12, 12, 0], [50, 40, 1], [80, 70, 2.5], [30, 60, -2], [90, 6, 3]].forEach(([x, y, heading]) => {
        const start = { ...createFlightState(flyer), x, y, heading, alt: 14, airborne: true, speed: id === 'orbi-airplane-starter' ? 8 : 0 };
        const { state, events, deepest } = fly(flyer, start, { climb: -1 }, 14, forest);
        expect(events, `${id} ${x},${y}`).toEqual(['land']);
        expect([state.alt, state.airborne, state.speed]).toEqual([0, false, 0]);
        expect(deepest).toBeLessThan(0.02);
      });
    });
  });

  it('el helicóptero aterriza sobre un techo', () => {
    const helicopter = flyerOf('helicopter');
    const roof = createFlightWorld(COLUMNS, ROWS, getBlockObstacles(Array.from({ length: 30 }, (_, i) => ({
      instanceId: `r${i}`, blockDefinitionId: 'orbi_block_2x4', x: 36 + (i % 5) * 4, y: 20 + Math.floor(i / 5) * 2, z: 4, rotation: 0, colorId: 'gaia'
    }))));
    let state = fly(helicopter, createFlightState(helicopter), { climb: 1 }, 3, roof).state;
    state = { ...state, x: 46, y: 26 };
    const { state: landed, events } = fly(helicopter, state, { climb: -1 }, 10, roof);
    expect(events).toEqual(['land']);
    expect(landed.alt).toBeCloseTo(5.2, 5);
  });
});
