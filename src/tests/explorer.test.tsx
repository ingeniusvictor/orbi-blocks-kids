/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pasear con ENERGY: el suelo se lee del dibujo real de cada pieza.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import { getEnergyColorById } from '../data/colorCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { getBlock3DDimensions, getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { PiecePrototypeCache } from '../features/builder/engine/pieceMeshPrototype';
import { getRenderCenterHeight } from '../features/builder/engine/pieceTransform';
import { OrbiConnectorSpec } from '../features/builder/specs/orbiConnectorSpec';
import { LittleActions } from '../features/littleBuilder/LittleBuilder';
import WalkControls from '../features/explorer/WalkControls';
import { createWalkInput, WalkRig, WalkSession } from '../features/explorer/walkRig';
import {
  BODY_HEIGHT, createWalkState, STEP, stepWalk, WALK_SPEED, WalkCommand, WalkEvent, WalkState
} from '../features/explorer/walkSimulation';
import { createWalkWorld, getGround, isBlocked, TABLE_TOP } from '../features/explorer/walkWorld';
import { getFigure } from '../features/figures/figures';
import { moveTo } from '../features/figures/groupPlacement';
import { MISSIONS } from '../features/missions/missions';
import { BlockInstance } from '../types';

const SIZE = 24;
const TABLE = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => true));
const VIEWER = { x: SIZE / 2, y: SIZE * 2 };

const piece = (blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `${blockDefinitionId}-${x}-${y}-${z}`, blockDefinitionId, x, y, z, rotation,
  colorId: 'foton', zIndex: 0, createdAt: 0, updatedAt: 0
});

/** Coloca el dibujo de cada pieza como lo hace el taller. */
function build(blocks: BlockInstance[], cells = TABLE) {
  const scene = new THREE.Scene();
  const pieces = new Map(blocks.map(block => {
    const dims = getBlock3DDimensions(block.blockDefinitionId);
    const { w, d, h } = getPlacementProfile(block.blockDefinitionId, block.rotation).dimensions;
    const drawing = new PiecePrototypeCache().get('', () => createPhysicalVisualMesh(
      getBlockDefinitionById(block.blockDefinitionId), dims, new THREE.MeshStandardMaterial(), 0xffffff, false, 0,
      getEnergyColorById('foton'), OrbiConnectorSpec as any
    ));
    drawing.position.y = -OrbiConnectorSpec.visualInsertionDepthBoardToPiece;
    const container = new THREE.Group();
    container.add(drawing);
    container.rotation.y = (-block.rotation * Math.PI) / 180;
    container.position.y = getRenderCenterHeight(dims, block.z || 0, h, block.rotation);
    const group = new THREE.Group();
    group.position.set(block.x - SIZE / 2 + w / 2, block.z || 0, block.y - SIZE / 2 + d / 2);
    group.add(container);
    scene.add(group);
    return [block.instanceId, group] as const;
  }));
  const getPiece = (id: string) => pieces.get(id);
  return { scene, getPiece, world: createWalkWorld(blocks, getPiece, cells, SIZE, SIZE) };
}

const standing = (x: number, y: number, h = TABLE_TOP): WalkState => ({
  x, y, h, vx: 0, vy: 0, vh: 0, heading: 0, grounded: true, floating: false, ground: h, distance: 0, held: 0
});

function walk(world: ReturnType<typeof build>['world'], state: WalkState, command: Partial<WalkCommand>, seconds: number) {
  const events: WalkEvent[] = [];
  let highest = state.h;
  for (let t = 0; t < seconds; t += STEP) {
    const step = stepWalk(state, { x: 0, y: 0, jump: false, ...command }, world);
    state = step.state;
    highest = Math.max(highest, state.h);
    events.push(...step.events);
  }
  return { state, events, highest };
}

afterEach(cleanup);

describe('Pasear — caminar y subir', () => {
  it('camina a velocidad constante por la mesa libre y se detiene al soltar', () => {
    const { world } = build([]);
    const { state } = walk(world, standing(5, 12), { x: 1 }, 2);
    expect(state.x).toBeCloseTo(5 + WALK_SPEED * 2, 0);
    expect(state.h).toBe(TABLE_TOP);
    const stopped = walk(world, state, {}, 0.5).state;
    expect(Math.hypot(stopped.vx, stopped.vy)).toBe(0);
  });

  it('sube solo un bloque y queda parado sobre sus botones', () => {
    const { world } = build([piece('orbi_block_2x4', 10, 11)]);
    const { state, events } = walk(world, standing(8, 12), { x: 1 }, 1.1);
    expect(events).toContain('hop');
    expect(state.x).toBeGreaterThan(10);
    expect(state.h).toBeCloseTo(1.5, 1);
    expect(state.grounded).toBe(true);
  });

  it('sube una escalera entera sin tocar el botón de saltar', () => {
    const stairs = [0, 1, 2, 3].flatMap(i => Array.from({ length: i + 1 }, (_, z) => piece('block_2x2', 8 + i * 2, 11, z)));
    const { state } = walk(build(stairs).world, standing(6, 12), { x: 1 }, 2.4);
    expect(state.h).toBeGreaterThan(4);
  });

  it('una pared de dos pisos lo detiene, no se sube sola', () => {
    const wall = [0, 1].flatMap(z => [9, 11, 13].map(y => piece('block_2x2', 10, y, z)));
    const { state, events } = walk(build(wall).world, standing(7, 12), { x: 1 }, 2);
    expect(events).toEqual([]);
    expect(state.x).toBeLessThan(10);
    expect(state.h).toBe(TABLE_TOP);
  });

  it('sube y baja una rampa caminando', () => {
    const ramp = piece('orbi_rampa_2x2', 10, 11);
    const { world } = build([ramp]);
    const low = getGround(world, 11.8, 12, 0.1, 9)!;
    const high = getGround(world, 10.2, 12, 0.1, 9)!;
    expect(high).toBeGreaterThan(low + 0.4);
    const up = walk(world, standing(14, 12), { x: -1 }, 0.85);
    expect(up.state.x).toBeLessThan(11);
    expect(up.state.h).toBeGreaterThan(0.75);
    expect(up.events).not.toContain('jump');
  });

  describe('figuras listas por las que se pasea', () => {
    const place = (id: string) => build(moveTo(getFigure(id)!.pieces.map((p, i) => ({ ...p, instanceId: `${id}${i}` })), { x: 6, y: 8, z: 0 })).world;

    it.each([['house', 10, 14], ['castle', 11, 16]])('%s: se entra por la puerta y se camina adentro', (id, doorX, front) => {
      const { state, highest } = walk(place(id), standing(doorX, front + 2), { y: -1 }, 1);
      expect(state.y).toBeLessThan(front - 1.4);
      expect(highest).toBeLessThan(0.6); // sin saltar ningún muro
    });

    it('bridge: se cruza de lado a lado, por arriba', () => {
      const { state, highest, events } = walk(place('bridge'), standing(4, 10), { x: 1 }, 3.8);
      expect(state.x).toBeGreaterThan(18);
      expect(highest).toBeGreaterThan(1.2);
      expect(events).not.toContain('jump');
    });

    it('slide: se sube por la escalera, se pasa bajo el techo y se baja caminando', () => {
      const { state, highest } = walk(place('slide'), standing(4, 10), { x: 1 }, 4);
      expect(highest).toBeGreaterThan(3);
      expect(state.x).toBeGreaterThan(16);
      expect(state.h).toBeLessThan(0.6);
    });
  });

  it('salta a una torre de dos pisos con el botón', () => {
    const { world } = build([piece('block_2x2', 10, 11, 0), piece('block_2x2', 10, 11, 1)]);
    const pressed = walk(world, standing(9.3, 12), { x: 1, jump: true }, 0.1).state;
    const jumped = walk(world, pressed, { x: 1 }, 0.6).state;
    const landed = walk(world, jumped, {}, 1.5).state;
    expect(landed.grounded).toBe(true);
    expect(landed.h).toBeCloseTo(2.5, 1);
  });

  it('un salto corto sube y vuelve; mantenerlo, flota con un tope', () => {
    const { world } = build([piece('block_2x2', 2, 2)]);
    let { state } = walk(world, standing(12, 12), { jump: true }, 0.1);
    const short = walk(world, state, {}, 1.5);
    expect(short.highest).toBeGreaterThan(1.5);
    expect(short.highest).toBeLessThan(2.6);
    expect(short.events).toEqual(['land']);
    state = walk(world, short.state, { jump: true }, 8).state;
    expect(state.floating).toBe(true);
    expect(state.h).toBeLessThan(world.top + 3.5);
    expect(walk(world, state, {}, 3).state.h).toBe(TABLE_TOP);
  });
});

describe('Pasear — pasar por donde se ve paso', () => {
  it('cruza por debajo del portal de QUANTUM', () => {
    const { example } = MISSIONS.find(m => m.id === 'quantum')!;
    const { world } = build(example);
    const roof = example.reduce((a, b) => ((b.z || 0) > (a.z || 0) ? b : a));
    const { w, d } = getPlacementProfile(roof.blockDefinitionId, roof.rotation).dimensions;
    const x = roof.x + w / 2;
    const { state } = walk(world, standing(x, roof.y - 2), { y: 1 }, 1.8);
    expect(state.y).toBeGreaterThan(roof.y + d + 1);
    expect(state.h).toBe(TABLE_TOP);
  });

  it('cruza una puerta aunque llegue un poco corrido, y no una ventana', () => {
    const side = [8, 12].flatMap(x => [0, 1, 2].map(z => piece('block_2x2', x, 11, z)));
    const door = build([piece('orbi_marco_puerta_2x3', 10, 11), ...side]).world;
    expect(walk(door, standing(11.35, 9), { y: 1 }, 1.6).state.y).toBeGreaterThan(13);
    const window = build([piece('block_ventana_2x2', 10, 11), ...side]).world;
    expect(walk(window, standing(11, 9), { y: 1 }, 1.6).state.y).toBeLessThan(11.5);
  });

  it('choca la cabeza con un techo bajo en vez de atravesarlo', () => {
    const roof = [piece('block_2x2', 8, 11, 0), piece('block_2x2', 8, 11, 1), piece('block_2x2', 8, 11, 2), piece('orbi_block_2x4', 8, 11, 3)];
    const { world } = build(roof);
    const { highest } = walk(world, standing(11, 12), { jump: true }, 2);
    expect(highest + BODY_HEIGHT).toBeLessThan(3.2);
  });
});

describe('Pasear — no se puede perder', () => {
  it('no se cae de la mesa, ni caminando ni flotando', () => {
    const { world } = build([]);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) {
      for (const jump of [false, true]) {
        const { state } = walk(world, standing(12, 12), { x, y, jump }, 6);
        expect(state.x).toBeGreaterThanOrEqual(0);
        expect(state.x).toBeLessThanOrEqual(SIZE);
        expect(state.y).toBeGreaterThanOrEqual(0);
        expect(state.y).toBeLessThanOrEqual(SIZE);
        expect(walk(world, state, {}, 3).state.h).toBe(TABLE_TOP);
      }
    }
  });

  it('tampoco cae por el hueco de una mesa con agujero', () => {
    const cells = TABLE.map((row, y) => row.map((_, x) => !(x >= 10 && x < 14 && y >= 10 && y < 14)));
    const { state } = walk(build([], cells).world, standing(6, 12), { x: 1, jump: false }, 3);
    expect(state.x).toBeLessThanOrEqual(10);
  });

  it('empieza en un lugar libre, del lado de quien mira y de cara a la creación', () => {
    for (const { example } of MISSIONS) {
      const { world } = build(example);
      const state = createWalkState(world, example, VIEWER);
      expect(isBlocked(world, state.x, state.y, 0.36, TABLE_TOP + 0.1, TABLE_TOP + BODY_HEIGHT)).toBe(false);
      expect(state.y).toBeGreaterThan(Math.max(...example.map(b => b.y)));
      expect(Math.sin(state.heading)).toBeLessThan(0);
    }
  });

  it('con caminatas al azar nunca queda dentro de una pieza', () => {
    const { example } = MISSIONS.find(m => m.id === 'h2nova')!;
    const { world } = build([...example, piece('orbi_marco_puerta_2x3', 6, 14), piece('orbi_copa_arbol', 14, 14, 1), piece('block_alto_1x1', 14, 15)]);
    let state = createWalkState(world, example, VIEWER);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 150; i++) {
      const angle = random() * Math.PI * 2;
      state = walk(world, state, { x: Math.cos(angle), y: Math.sin(angle), jump: random() < 0.4 }, 0.4).state;
      expect(isBlocked(world, state.x, state.y, 0.3, state.h + 0.4, state.h + BODY_HEIGHT - 0.1)).toBe(false);
    }
  });
});

describe('Pasear — en la escena', () => {
  const start = (blocks: BlockInstance[], reducedMotion = false) => {
    const { scene, getPiece } = build(blocks);
    const camera = new THREE.PerspectiveCamera(45, 1);
    camera.position.set(0, 10, 20);
    const onEvent = vi.fn();
    const session: WalkSession = { kind: 'walk', blocks, cells: TABLE, input: { current: createWalkInput() }, reducedMotion, onEvent };
    const before = scene.children.length;
    const rig = new WalkRig(session, getPiece, SIZE, SIZE, scene, camera);
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) rig.update(1 / 60, camera, new THREE.Vector3());
    };
    return { scene, getPiece, camera, session, rig, run, onEvent, before };
  };
  const leaf = (object: THREE.Object3D) => {
    let found: THREE.Object3D | undefined;
    object.traverse(o => { if (!found && o.userData.isDoorLeaf) found = o; });
    return found!;
  };

  it('construye sin dejar de pasear: lo puesto se pisa y se choca, y deshacer lo quita', () => {
    const base = [piece('block_2x2', 2, 2)];
    const wall = piece('block_alto_1x1', 12, 12);
    const { scene, getPiece } = build([...base, wall]);
    const camera = new THREE.PerspectiveCamera(45, 1);
    camera.position.set(0, 10, 20);
    const [onBuild, onCanBuild] = [vi.fn(), vi.fn()];
    const session: WalkSession = {
      kind: 'walk', blocks: base, cells: TABLE, input: { current: createWalkInput() }, reducedMotion: false, onEvent: vi.fn(),
      ground: { columns: SIZE, rows: SIZE, worldId: 'mesa-classic' }, onBuild, onCanBuild, start: { x: 10, y: 10, heading: 0 }
    };
    const rig = new WalkRig(session, getPiece, SIZE, SIZE, scene, camera);
    const run = (times: number) => { for (let i = 0; i < times; i++) rig.update(1 / 60, camera, new THREE.Vector3()); };
    session.input.current.hand = [{ ...piece('block_2x2', 0, 0), instanceId: 'hand' }];
    run(3);
    expect(onCanBuild).toHaveBeenLastCalledWith(true);
    session.input.current.place = true;
    run(1);
    expect(onBuild).toHaveBeenCalledOnce();
    const [put] = onBuild.mock.calls[0][0];
    expect(put.x).toBeGreaterThan(rig.state.x);
    expect(put.z).toBe(0);
    // Mantener el botón no pone dos en el mismo lugar
    session.input.current.place = true;
    run(1);
    expect(onBuild).toHaveBeenCalledOnce();

    const inside = () => isBlocked(rig.world, 12.5, 12.5, 0.5, 0.5, 1.5);
    expect(inside()).toBe(false);
    rig.setBlocks([...base, wall]);
    expect(inside()).toBe(true);
    rig.setBlocks(base);
    expect(inside()).toBe(false);
    rig.dispose();
  });

  it('abre la puerta al acercarse y, al salir, todo queda como estaba', () => {
    const door = piece('orbi_marco_puerta_2x3', 11, 11);
    const { scene, getPiece, session, rig, run, onEvent, before } = start([door]);
    const closed = leaf(getPiece(door.instanceId)!).position.clone();
    const data = JSON.stringify(door);
    run(0.2);
    expect(leaf(getPiece(door.instanceId)!).rotation.y).toBe(0);
    session.input.current.forward = 1;
    run(0.9);
    expect(Math.abs(leaf(getPiece(door.instanceId)!).rotation.y)).toBeGreaterThan(1);
    expect(onEvent).toHaveBeenCalledWith('door');
    expect(onEvent).toHaveBeenCalledWith('step');
    rig.dispose();
    expect(leaf(getPiece(door.instanceId)!).position.distanceTo(closed)).toBeLessThan(1e-9);
    expect(leaf(getPiece(door.instanceId)!).rotation.y).toBeCloseTo(0);
    expect(scene.children.length).toBe(before);
    expect(JSON.stringify(door)).toBe(data);
  });

  it('la cámara no gira sola con movimiento reducido', () => {
    const angleAfter = (reduced: boolean) => {
      const { session, rig, run, camera } = start([piece('block_2x2', 11, 11)], reduced);
      run(2);
      const angle = () => Math.atan2(camera.position.z - (rig.state.y - SIZE / 2), camera.position.x - (rig.state.x - SIZE / 2));
      const from = angle();
      session.input.current.right = 1;
      run(1);
      session.input.current.right = 0;
      run(2);
      return Math.abs(angle() - from);
    };
    expect(angleAfter(true)).toBeLessThan(0.05);
    expect(angleAfter(false)).toBeGreaterThan(0.5);
  });

  it.each([['una pared', 1], ['un cuarto cerrado', 2]])('siempre se ve a ENERGY: si %s lo tapa, se aparta y luego vuelve', (_, sides) => {
    const row = (y: number) => [0, 1, 2].flatMap(z => [8, 10, 12, 14].map(x => piece('block_2x2', x, y, z)));
    const roof = sides === 2 ? [8, 12].map(x => piece('orbi_block_2x4', x, 12, 3)) : [];
    const blocks = [...row(14), ...(sides === 2 ? row(10) : []), ...roof];
    const { rig, run, camera, getPiece } = start(blocks);
    rig.state = standing(12, 13);
    run(3);
    const hidden = () => blocks.filter(b => !getPiece(b.instanceId)!.visible).length;
    const from = camera.position, focus = new THREE.Vector3(0, rig.state.h + 1, 1);
    const visible = new THREE.Raycaster(from, focus.clone().sub(from).normalize(), 0, from.distanceTo(focus) - 0.5);
    const shown = blocks.map(b => getPiece(b.instanceId)!).filter(p => p.visible);
    expect(visible.intersectObjects(shown, true)).toEqual([]);
    expect(hidden()).toBeGreaterThan(0);
    expect(hidden()).toBeLessThan(blocks.length);
    rig.state = standing(12, 20);
    run(2);
    expect(hidden()).toBe(0);
    rig.state = standing(12, 13);
    run(2);
    rig.dispose();
    expect(hidden()).toBe(0);
  });
});

describe('Pasear — tocando el mundo', () => {
  const start = (blocks: BlockInstance[], reducedMotion = true) => {
    const { scene, getPiece } = build(blocks);
    const camera = new THREE.PerspectiveCamera(45, 1);
    camera.position.set(0, 10, 20);
    const session: WalkSession = {
      kind: 'walk', blocks, cells: TABLE, input: { current: createWalkInput() }, reducedMotion, onEvent: vi.fn(), start: { x: 12.5, y: 18.5, heading: -Math.PI / 2 }
    };
    const rig = new WalkRig(session, getPiece, SIZE, SIZE, scene, camera);
    const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) rig.update(1 / 60, camera, new THREE.Vector3()); };
    /** Dónde se ve en la pantalla un lugar del suelo. */
    const see = (x: number, y: number) => {
      const seen = new THREE.Vector3(x - SIZE / 2, rig.state.h, y - SIZE / 2).project(camera);
      return { x: seen.x, y: seen.y };
    };
    run(0.5);
    return { scene, session, rig, run, see, input: session.input.current };
  };

  it('va hasta donde se tocó, se detiene ahí y la marca desaparece', () => {
    const { scene, rig, run, see, input } = start([piece('block_2x2', 2, 2)]);
    const before = scene.children.length;
    input.goTo = see(15, 14);
    run(0.3);
    expect(scene.children.length).toBe(before + 1);
    run(3);
    expect(Math.hypot(rig.state.x - 15, rig.state.y - 14)).toBeLessThan(0.3);
    expect(scene.children.length).toBe(before);
    const stopped = rig.state.distance;
    run(1);
    expect(rig.state.distance - stopped).toBeLessThan(0.05);
  });

  it('tocar algo construido lo lleva hasta ahí, y si no puede subir deja de empujar', () => {
    const tower = [0, 2, 4].map(z => piece('block_alto_1x1', 12, 12, z));
    const { rig, run, see, input } = start(tower);
    input.goTo = { ...see(12.5, 13), y: see(12.5, 13).y + 0.25 };
    run(6);
    expect(Math.hypot(rig.state.x - 12.5, rig.state.y - 13)).toBeLessThan(1.2);
    const stopped = rig.state.distance;
    run(1);
    expect(rig.state.distance - stopped).toBeLessThan(0.05);
  });

  it('sigue al dedo que lo lleva y se queda donde lo sueltan', () => {
    const { rig, run, input } = start([piece('block_2x2', 2, 2)]);
    input.lead = { x: 0.9, y: 0 };
    run(1);
    expect(rig.state.x).toBeGreaterThan(14);
    input.lead = null;
    run(0.3);
    const stopped = rig.state.distance;
    run(1);
    expect(rig.state.distance).toBe(stopped);
  });

  it('con el cielo también entiende para qué lado, y el disco manda sobre el toque', () => {
    const { rig, run, input } = start([piece('block_2x2', 2, 2)]);
    input.goTo = { x: 0, y: 1 };
    run(1);
    expect(rig.state.y).toBeLessThan(17);
    input.forward = -1;
    run(1);
    input.forward = 0;
    run(0.3);
    const stopped = rig.state.distance;
    run(1);
    expect(rig.state.distance).toBe(stopped);
  });

  it('anota dónde se ve ENERGY, para poder tomarlo con el dedo', () => {
    const { input } = start([piece('block_2x2', 2, 2)]);
    expect(Math.abs(input.seen!.x)).toBeLessThan(0.1);
    expect(Math.abs(input.seen!.y)).toBeLessThan(0.5);
    expect(input.seen!.reach).toBeGreaterThan(0.05);
  });
});

describe('Pasear — mandos', () => {
  const setup = () => {
    const input = { current: createWalkInput() };
    const onExit = vi.fn();
    const view = render(<WalkControls input={input} onExit={onExit} />);
    return { input, onExit, view, jump: screen.getByLabelText(/Saltar/), pad: screen.getByLabelText('Caminar') };
  };
  const pointer = (type: string, target: Element, pointerId: number, clientX = 0, clientY = 0) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    fireEvent(target, event);
  };

  it('camina con un dedo mientras salta con otro', () => {
    const { input, pad, jump } = setup();
    pad.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    pointer('pointerdown', pad, 1, 100, 10);
    expect(input.current).toMatchObject({ forward: 1, right: 0, jump: false });
    pointer('pointerdown', jump, 2);
    pointer('pointermove', pad, 1, 190, 100);
    expect(input.current).toMatchObject({ right: 1, jump: true });
    pointer('pointerup', jump, 2);
    pointer('pointerup', pad, 1);
    expect(input.current).toMatchObject({ forward: 0, right: 0, jump: false });
  });

  it('apoyar el dedo en el centro no lo hace caminar', () => {
    const { input, pad } = setup();
    pad.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    pointer('pointerdown', pad, 1, 105, 97);
    expect(input.current).toMatchObject({ forward: 0, right: 0 });
  });

  it('responde al teclado, Escape vuelve a construir y no sigue solo al cambiar de ventana', () => {
    const { input, onExit, view } = setup();
    fireEvent.keyDown(window, { code: 'KeyW' });
    fireEvent.keyDown(window, { code: 'Space' });
    expect(input.current).toMatchObject({ forward: 1, jump: true });
    fireEvent.blur(window);
    expect(input.current).toMatchObject({ forward: 0, jump: false });
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(onExit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { code: 'KeyW' });
    view.unmount();
    expect(input.current).toEqual(createWalkInput());
  });

  it('arrastrar fuera de los mandos gira la cámara', () => {
    const { input } = setup();
    const area = screen.getByTestId('mirar');
    pointer('pointerdown', area, 3, 100);
    pointer('pointermove', area, 3, 150);
    expect(input.current.look).toBeCloseTo(0.35);
  });

  it('en Pequeño constructor aparece solo cuando hay algo que visitar', () => {
    const props = {
      placing: false, hasTarget: false, canUndo: false, canDrive: false, onPlace: vi.fn(), onTurn: vi.fn(),
      onDelete: vi.fn(), onUndo: vi.fn(), onDrive: vi.fn(), onExit: vi.fn(), onMorePieces: vi.fn()
    };
    const { rerender } = render(<LittleActions {...props} />);
    expect(screen.queryByLabelText('Pasear con ENERGY')).toBeNull();
    const onWalk = vi.fn();
    rerender(<LittleActions {...props} onWalk={onWalk} />);
    fireEvent.click(screen.getByLabelText('Pasear con ENERGY'));
    expect(onWalk).toHaveBeenCalledTimes(1);
    rerender(<LittleActions {...props} placing onWalk={onWalk} />);
    expect(screen.queryByLabelText('Pasear con ENERGY')).toBeNull();
  });
});
