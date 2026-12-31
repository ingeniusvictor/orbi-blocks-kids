/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La ciudad viva: volar, subirse y bajarse, figuras que responden y la noche.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import * as THREE from 'three';
import { getEnergyColorById } from '../data/colorCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { getBlock3DDimensions, getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { PiecePrototypeCache } from '../features/builder/engine/pieceMeshPrototype';
import { FIGURES, getFigure } from '../features/figures/figures';
import { moveTo } from '../features/figures/groupPlacement';
import FlightControls from '../features/flight/FlightControls';
import { FlightRig, FlightSession } from '../features/flight/flightRig';
import { createFlightInput } from '../features/flight/flightSimulation';
import { restorePlaces, RestPlaces } from '../features/livingBuilds/drawings';
import { FigureLife, getReaction, LifeSound } from '../features/livingBuilds/figureLife';
import { lightUpAtNight, markNightLights } from '../features/livingBuilds/nightSky';
import { createParkedRides, findNearRide, findRides, findSeat, getFlightObstacles, getMovedRides, getRideShapes, Ride } from '../features/livingBuilds/rides';
import { usePlay } from '../features/livingBuilds/usePlay';
import { createWalkStateNear } from '../features/explorer/walkSimulation';
import { soundManager } from '../shared/audio/SoundManager';
import { BlockInstance } from '../types';

const [COLUMNS, ROWS] = [96, 80];
const figure = (id: string, x = 20, y = 20, name = id): BlockInstance[] =>
  moveTo(getFigure(id)!.pieces.map((p, i) => ({ ...p, instanceId: `${name}-${i}`, assemblyId: name, starterBuildType: id })), { x, y, z: 0 });
const loosen = (blocks: BlockInstance[]) => blocks.map(({ assemblyId: _a, starterBuildType: _s, ...block }) => block);
const rideOf = <K extends Ride['kind']>(kind: K, blocks: BlockInstance[]) => findRides(blocks).find(r => r.kind === kind) as Extract<Ride, { kind: K }>;

/** Dibujos en su lugar, como los deja el taller. */
function draw(blocks: BlockInstance[]) {
  const pieces = new Map(blocks.map(block => {
    const { w, d } = getPlacementProfile(block.blockDefinitionId, block.rotation).dimensions;
    const group = new THREE.Group();
    group.userData.instanceId = block.instanceId;
    group.position.set(block.x - COLUMNS / 2 + w / 2, block.z || 0, block.y - ROWS / 2 + d / 2);
    group.add(new PiecePrototypeCache().get('', () => createPhysicalVisualMesh(
      getBlockDefinitionById(block.blockDefinitionId), getBlock3DDimensions(block.blockDefinitionId),
      new THREE.MeshStandardMaterial({ color: getEnergyColorById(block.colorId).hex }), 0xffffff, false, 0, getEnergyColorById(block.colorId)
    )));
    return [block.instanceId, group] as const;
  }));
  const photo = () => [...pieces.values()].map(p => [...p.position.toArray(), ...p.quaternion.toArray().map(Math.abs)].map(v => Math.round(v * 1e6) / 1e6 + 0));
  return { getPiece: (id: string) => pieces.get(id), photo };
}

afterEach(cleanup);

describe('Figuras que responden', () => {
  it('todas las figuras listas hacen algo, y cada sonido existe', () => {
    FIGURES.forEach(({ id }) => {
      const reaction = getReaction(figure(id));
      expect(reaction, id).not.toBeNull();
      expect(() => soundManager.playLife(reaction!.sound)).not.toThrow();
    });
  });

  it('lo armado a mano también responde; una pared cualquiera, no', () => {
    expect(getReaction(loosen(figure('duck')))?.move).toBe('hop');
    expect(getReaction(loosen(figure('helicopter')))?.sound).toBe('whirr');
    expect(getReaction(loosen(figure('car')))?.sound).toBe('horn');
    expect(getReaction(loosen(figure('house')))?.door).toBe(true);
    expect(getReaction(loosen(figure('bridge')))).toBeNull();
  });

  it.each(FIGURES.map(({ id, name }) => [name, id]))('%s se mueve y vuelve a su lugar exacto', (_, id) => {
    const blocks = figure(id);
    const { getPiece, photo } = draw(blocks);
    const scene = new THREE.Scene();
    const heard: LifeSound[] = [];
    const life = new FigureLife(scene, getPiece, sound => heard.push(sound));
    const before = photo();
    expect(life.play(blocks, COLUMNS, ROWS)).toBe(true);
    // Insistir mientras responde no la reinicia
    expect(life.play(blocks, COLUMNS, ROWS)).toBe(false);
    for (let i = 0; i < 80; i++) life.update(0.05);
    expect(photo()).toEqual(before);
    expect(heard).toHaveLength(1);
    // Interrumpirla a la mitad, por ejemplo al arrastrarla, tampoco la deja corrida
    life.play(blocks, COLUMNS, ROWS);
    for (let i = 0; i < 9; i++) life.update(0.05);
    life.stop();
    expect(photo()).toEqual(before);
    life.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('con movimiento reducido suena, pero no salta', () => {
    const blocks = figure('duck');
    const { getPiece, photo } = draw(blocks);
    const say = vi.fn();
    const life = new FigureLife(new THREE.Scene(), getPiece, say);
    const before = photo();
    life.play(blocks, COLUMNS, ROWS, { calm: true });
    life.update(0.05);
    expect(photo()).toEqual(before);
    expect(say).toHaveBeenCalledWith('quack');
  });
});

describe('La noche', () => {
  const materials = (id: string, energy: string) => {
    const color = getEnergyColorById(energy);
    const body = new THREE.MeshStandardMaterial({ color: color.hex });
    const drawing = createPhysicalVisualMesh(getBlockDefinitionById(id), getBlock3DDimensions(id), body, 0xffffff, false, 0, color);
    markNightLights(drawing, energy === 'foton', body.color.getHex());
    const all = new Set<THREE.MeshStandardMaterial>();
    drawing.traverse(part => { if (part instanceof THREE.Mesh) all.add(part.material); });
    return { drawing, body, glass: [...all].filter(m => m.transparent) };
  };

  it('alumbran las ventanas y lo de FOTON; al volver el día queda igual', () => {
    const lamp = materials('block_2x2', 'foton');
    lightUpAtNight(lamp.drawing, 1);
    expect(lamp.body.emissiveIntensity).toBeGreaterThan(0.5);
    lightUpAtNight(lamp.drawing, 0);
    expect(lamp.body.emissive.getHex()).toBe(0);

    const window = materials('HABITAT-02', 'aero');
    const opacity = window.glass[0].opacity;
    lightUpAtNight(window.drawing, 1);
    expect(window.glass[0].emissiveIntensity).toBeGreaterThan(0.5);
    expect(window.body.emissive.getHex()).toBe(0);
    lightUpAtNight(window.drawing, 0);
    expect(window.glass[0].opacity).toBe(opacity);
  });
});

describe('Subirse y bajarse', () => {
  it('un auto con alas vuela; los demás vehículos ruedan', () => {
    const kinds = findRides([...figure('car', 10, 10), ...figure('orbi-airplane-starter', 30, 30), ...figure('house', 60, 60)]).map(r => r.kind);
    expect(kinds).toEqual(['fly', 'drive']);
  });

  it('ENERGY va de pie sobre algo firme y con aire encima', () => {
    ['car', 'bus', 'orbi-train-starter', 'orbi-airplane-starter', 'rocket'].forEach(id => {
      const blocks = figure(id);
      const seat = findSeat(blocks);
      const boxes = blocks.map(b => ({ ...b, ...getPlacementProfile(b.blockDefinitionId, b.rotation).dimensions }));
      const over = (b: typeof boxes[number]) => seat.x > b.x && seat.x < b.x + b.w && seat.y > b.y && seat.y < b.y + b.d;
      expect(boxes.some(b => over(b) && Math.abs((b.z || 0) + b.h - seat.h) < 1e-6), id).toBe(true);
      expect(boxes.some(b => over(b) && (b.z || 0) + b.h > seat.h && (b.z || 0) < seat.h + 1.3), id).toBe(false);
    });
  });

  it('el botón aparece al lado del auto y no lejos ni desde el techo de una torre', () => {
    const ride = rideOf('drive', figure('car', 40, 40));
    const spots = [{ id: ride.id, shapes: getRideShapes(ride, createParkedRides()) }];
    expect(findNearRide(spots, { x: 42, y: 42.8, h: 0.2 })).toBe(ride.id);
    expect(findNearRide(spots, { x: 42, y: 41, h: 4 })).toBe(ride.id);
    expect(findNearRide(spots, { x: 42, y: 45, h: 0.2 })).toBeNull();
    expect(findNearRide(spots, { x: 42, y: 42.8, h: 9 })).toBeNull();
  });

  it('lo estacionado cuenta donde está ahora, no donde se construyó', () => {
    const blocks = [...figure('car', 40, 40), ...figure('orbi-airplane-starter', 10, 10)];
    const rides = findRides(blocks);
    const [car, plane] = [rideOf('drive', blocks), rideOf('fly', blocks)];
    const parked = createParkedRides();
    parked.drive.set(car.id, { x: 70, y: 60, heading: 0, speed: 0, steer: 0, distance: 30, wagons: [] });
    const moved = getMovedRides(rides, parked, plane.id);
    expect(moved.blockIds.size).toBe(car.blockIds.length);
    const xs = getFlightObstacles(plane, blocks, rides, parked).flatMap(o => o.polygon.map(p => p.x));
    expect(Math.min(...xs)).toBeGreaterThan(65);
  });

  it('se baja en un lugar libre al lado', () => {
    const cells = Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => true));
    const state = createWalkStateNear({ columns: new Map(), cells, top: 0 }, { x: 4.4, y: 6.6, heading: 1 });
    expect([state.x, state.y, state.heading, state.grounded]).toEqual([4.5, 6.5, 1, true]);
  });
});

describe('Volar los dibujos', () => {
  const camera = new THREE.PerspectiveCamera(45, 1.5);
  const sessionOf = (blocks: BlockInstance[], extra: Partial<FlightSession> = {}): FlightSession => {
    const { flyer } = rideOf('fly', blocks);
    return { kind: 'fly', flyer, obstacles: [], input: { current: createFlightInput() }, reducedMotion: false, seat: findSeat(blocks), onEvent: vi.fn(), onFrame: vi.fn(), ...extra };
  };

  it.each(['orbi-airplane-starter', 'helicopter', 'rocket'])('%s despega entero, sin desarmarse, y al volver queda idéntico', id => {
    const blocks = figure(id, 40, 40);
    const { getPiece, photo } = draw(blocks);
    const before = photo();
    const scene = new THREE.Scene();
    const session = sessionOf(blocks);
    const rest: RestPlaces = new Map();
    const rig = new FlightRig(session, getPiece, COLUMNS, ROWS, scene, rest);
    session.input.current = { turn: 0.5, forward: 1, climb: 1, smoke: true };
    for (let i = 0; i < 60; i++) rig.update(0.05, camera, new THREE.Vector3());
    expect(rig.state.airborne).toBe(true);
    // Lo que no gira conserva sus distancias: nada se separa en el aire
    const spinning = new Set(session.flyer.spinners.flatMap(s => s.blockIds));
    const still = blocks.filter(b => !spinning.has(b.instanceId)).map((b): [THREE.Vector3, THREE.Vector3] => [rest.get(b.instanceId)!, getPiece(b.instanceId)!.position]);
    still.forEach(([restA, nowA]) => still.forEach(([restB, nowB]) => expect(nowA.distanceTo(nowB)).toBeCloseTo(restA.distanceTo(restB), 5)));
    rig.dispose(true);
    expect(photo()).not.toEqual(before);
    restorePlaces(rest, getPiece);
    expect(photo()).toEqual(before);
    expect(scene.children).toHaveLength(0);
  });
});

describe('Jugar sin salir del juego', () => {
  const blocks = [...figure('car', 40, 40), ...figure('helicopter', 20, 20)];
  const start = () => renderHook(() => usePlay({
    blocks, selectedId: 'car-0', worldId: 'mesa-block-city', reducedMotion: false, onStart: () => {}, onBuild: () => {}
  }));

  it('conducir, bajarse, caminar y volver a construir', () => {
    const { result } = start();
    act(() => result.current.board(result.current.ride!));
    expect(result.current.driving).not.toBeNull();
    // El lienzo informa dónde va
    result.current.driving!.live!.current = { x: 60, y: 50, heading: 0, speed: 3, steer: 0.2, distance: 20, wagons: [] };
    act(() => result.current.getOff!());
    const walking = result.current.walking!;
    expect(Math.hypot(walking.start!.x - 61, walking.start!.y - 50)).toBeLessThan(4);
    act(() => walking.onNearRide!(walking.rides!.find(r => r.id === 'car-0')!.id));
    expect(result.current.nearRide?.id).toBe('car-0');
    act(() => result.current.board(result.current.nearRide!));
    expect(result.current.driving!.live!.current).toMatchObject({ x: 60, y: 50, speed: 0 });
    act(() => result.current.stop());
    expect(result.current.playing).toBeNull();
    // Al empezar de nuevo, parte donde se construyó
    act(() => result.current.board(result.current.ride!));
    expect(result.current.driving!.live!.current).toBeNull();
  });

  it('en pleno vuelo no hay cómo bajarse', () => {
    const { result } = start();
    const helicopter = findRides(blocks).find(r => r.kind === 'fly')!;
    act(() => result.current.board(helicopter));
    expect(result.current.getOff).toBeDefined();
    act(() => result.current.flying!.onFrame(1, true));
    expect(result.current.getOff).toBeUndefined();
    act(() => result.current.flying!.onFrame(0, false));
    expect(result.current.getOff).toBeDefined();
  });
});

describe('Mandos para volar', () => {
  it('dirige con flechas, sube con espacio y suelta todo al cambiar de ventana', () => {
    const input: FlightSession['input'] = { current: createFlightInput() };
    const onExit = vi.fn();
    render(<FlightControls input={input} onExit={onExit} onGetOff={vi.fn()} />);
    fireEvent.keyDown(window, { code: 'ArrowRight' });
    fireEvent.keyDown(window, { code: 'Space' });
    expect(input.current).toMatchObject({ turn: 1, forward: 0, climb: 1 });
    fireEvent.pointerDown(screen.getByLabelText('Humo de colores'), { pointerId: 4 });
    expect(input.current.smoke).toBe(true);
    fireEvent.blur(window);
    expect(input.current).toMatchObject({ turn: 0, climb: 0, smoke: false });
    fireEvent.pointerDown(screen.getByLabelText('Bajar'), { pointerId: 1 });
    expect(input.current.climb).toBe(-1);
    fireEvent.pointerUp(screen.getByLabelText('Bajar'), { pointerId: 1 });
    expect(input.current.climb).toBe(0);
    expect(screen.getByLabelText('Bajarse')).toBeDefined();
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});
