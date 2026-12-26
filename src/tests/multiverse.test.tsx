/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import App from '../App';
import { ENERGY_COLORS } from '../data/energyColorCatalog';

import { getPlacementProfile, getTableFootprint, isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { validatePhysicalConnection } from '../features/builder/engine/physicalValidator';
import { getScenarioById } from '../features/builder/scenarios/baseplateScenarioRegistry';
import { resolveWorldProfile } from '../features/builder/worlds/energyWorlds/energyWorldRegistry';
import { LITTLE_PIECES } from '../features/littleBuilder/builderLevel';
import { alignOverPiece } from '../features/littleBuilder/stackMagnet';
import { getMissionProgress, hasSpan, MISSIONS } from '../features/missions/missions';
import { lightWorld, readLitWorlds } from '../features/missions/missionProgress';
import { MissionCard } from '../features/missions/MissionCard';
import { LANDMARKS } from '../features/multiverse/landmarks';
import { getPortalByWorldId, PORTAL_WORLDS } from '../features/multiverse/worlds';
import { getSceneryId, WorldLandscape } from '../features/multiverse/WorldLandscape';
import { BlockInstance } from '../types';

const piece = (blockDefinitionId: string, x: number, y: number, z = 0, colorId = 'foton'): BlockInstance => ({
  instanceId: `${blockDefinitionId}-${x}-${y}-${z}`, blockDefinitionId, x, y, z, rotation: 0, colorId, zIndex: 0, createdAt: 0, updatedAt: 0
});
const mission = (id: string) => MISSIONS.find(m => m.id === id)!;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Multiverso — los mundos', () => {
  it('tiene las diez energías canónicas, en su orden y con su color, y la ciudad', () => {
    expect(PORTAL_WORLDS.map(w => w.id)).toEqual([...ENERGY_COLORS.map(e => e.id), 'city']);
    ENERGY_COLORS.filter(e => !e.isGaia).forEach((energy, i) => expect(PORTAL_WORLDS[i].hex).toBe(energy.hex));
  });

  it('cada portal lleva a un mundo que existe y tiene isla y misión propias', () => {
    for (const world of PORTAL_WORLDS) {
      expect(getScenarioById(world.worldId).id).toBe(world.worldId);
      expect(LANDMARKS[world.id]).toBeTypeOf('function');
      expect(mission(world.id)).toBeDefined();
    }
  });

  it('la mesa de siempre conserva su paisaje sin misión', () => {
    expect(getPortalByWorldId('mesa-classic')).toBeUndefined();
    expect(getSceneryId('mesa-classic')).toBe('mesa');
  });
});

describe('Multiverso — el paisaje no estorba', () => {
  const camera = new THREE.PerspectiveCamera();

  it.each(['mesa-classic', ...PORTAL_WORLDS.map(w => w.worldId)])('%s: nada del paisaje toca la mesa ni recibe toques', worldId => {
    const { logicalColumns: columns, logicalRows: rows } = resolveWorldProfile(worldId);
    const landscape = new WorldLandscape(getSceneryId(worldId), columns, rows);
    landscape.group.updateMatrixWorld(true);
    const hands = new THREE.Box3(new THREE.Vector3(-columns / 2 - 1, -0.9, -rows / 2 - 1), new THREE.Vector3(columns / 2 + 1, 40, rows / 2 + 1));
    const [matrix, box] = [new THREE.Matrix4(), new THREE.Box3()];
    landscape.group.traverse(object => {
      if (!(object instanceof THREE.InstancedMesh)) return;
      object.geometry.computeBoundingBox();
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, matrix);
        box.copy(object.geometry.boundingBox!).applyMatrix4(matrix.premultiply(object.matrixWorld));
        expect(box.intersectsBox(hands)).toBe(false);
      }
    });
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 30, 0), new THREE.Vector3(0, -1, 0));
    expect(ray.intersectObject(landscape.group, true)).toHaveLength(0);
    landscape.dispose();
  });

  it('desde cualquier lado, lo que queda entre la cámara y la mesa se aparta', () => {
    const landscape = new WorldLandscape('gaia', 32, 24);
    for (let turn = 0; turn < 12; turn++) {
      const angle = (turn / 12) * Math.PI * 2;
      camera.position.set(Math.sin(angle) * 32, 20, Math.cos(angle) * 32);
      landscape.update(0.016, camera, true);
      landscape.group.children.slice(2).forEach(plot => {
        const apart = plot.position.clone().setY(0).normalize().dot(camera.position.clone().setY(0).normalize());
        expect(plot.visible).toBe(apart <= Math.cos(0.75));
      });
    }
    landscape.dispose();
  });

  it('con «reducir movimiento» el paisaje queda quieto', () => {
    const landscape = new WorldLandscape('aero', 32, 24);
    const pose = () => { const all: number[] = []; landscape.group.traverse(o => all.push(o.rotation.z, o.position.y)); return all; };
    camera.position.set(0, 20, 32);
    landscape.update(1, camera, true);
    const before = pose();
    landscape.update(5, camera, true);
    expect(pose()).toEqual(before);
    landscape.update(5, camera, false);
    expect(pose()).not.toEqual(before);
    landscape.dispose();
  });
});

describe('Misiones', () => {
  it.each(MISSIONS.map(m => [m.id, m] as const))('%s: el dibujo se puede armar con el Pequeño constructor y la completa solo al final', (_, m) => {
    const little = new Set(LITTLE_PIECES.map(p => p.id));
    const world = PORTAL_WORLDS.find(w => w.id === m.id)!.worldId;
    const { logicalColumns: columns, logicalRows: rows } = resolveWorldProfile(world);
    const fits = (block: BlockInstance, on: BlockInstance[]) =>
      isPlacementValid3D('', block.blockDefinitionId, block.x, block.y, block.z!, 0, on, 0, 0, columns, rows, world);
    // El dibujo no dice en qué lugar de la mesa: se busca uno libre, como haría el niño
    const spots = Array.from({ length: columns * rows }, (_, i) => m.example.map(b => ({ ...b, x: b.x - 9 + (i % columns), y: b.y - 8 + Math.floor(i / columns) })));
    const { activeCellMask } = getTableFootprint(world, columns, rows);
    const example = spots.find(blocks => blocks.every(block => getPlacementProfile(block.blockDefinitionId, 0, 0, 0).footprintBase
      .every(cell => activeCellMask[block.y + cell.y]?.[block.x + cell.x])))!;
    expect(example).toBeDefined();
    const placed: BlockInstance[] = [];
    let previous = 0;
    for (const block of example) {
      expect(little.has(block.blockDefinitionId)).toBe(true);
      expect(getMissionProgress(m, placed)).toBeLessThan(m.goal);
      expect(fits(block, placed)).toBe(true);
      placed.push(block);
      if (block.z) expect(validatePhysicalConnection(block, placed).success).toBe(true);
      expect(getMissionProgress(m, placed)).toBeGreaterThanOrEqual(previous);
      previous = getMissionProgress(m, placed);
    }
    expect(previous).toBe(m.goal);
  });

  it('una mesa vacía no completa nada', () => MISSIONS.forEach(m => expect(getMissionProgress(m, [])).toBe(0)));

  it('un puente necesita aire debajo y apoyo en las dos puntas', () => {
    const [left, right, deck] = [piece('block_2x2', 9, 10), piece('block_2x2', 13, 10), piece('orbi_block_2x4', 10, 10, 1)];
    expect(hasSpan([left, right, deck], 1)).toBe(true);
    expect(hasSpan([left, deck], 1)).toBe(false);
    expect(hasSpan([left, right, piece('block_2x2', 11, 10), deck], 1)).toBe(false);
  });

  it('acepta otras maneras: una torre de columnas también llega al sol', () => {
    expect(getMissionProgress(mission('foton'), [0, 2, 4].map(z => piece('block_alto_1x1', 5, 5, z)))).toBe(5);
  });

  it('los núcleos encendidos se recuerdan y un dato roto no rompe el juego', () => {
    lightWorld('gaia'); lightWorld('gaia'); lightWorld('foton');
    expect([...readLitWorlds()]).toEqual(['gaia', 'foton']);
    localStorage.setItem('orbi_blocks_lit_worlds', '{no es json');
    expect(readLitWorlds().size).toBe(0);
  });

  it('celebra al poner la última pieza y no al abrir una creación ya terminada', () => {
    const m = mission('magne');
    const { rerender, unmount } = render(<MissionCard mission={m} blocks={m.example.slice(0, -1)} />);
    expect(screen.queryByText('¡Lo lograste!')).toBeNull();
    rerender(<MissionCard mission={m} blocks={m.example} />);
    expect(screen.getByText('¡Lo lograste!')).toBeDefined();
    expect(readLitWorlds().has('magne')).toBe(true);
    unmount();
    const opened = render(<MissionCard mission={m} blocks={[]} />);
    opened.rerender(<MissionCard mission={m} blocks={m.example} />);
    expect(screen.queryByText('¡Lo lograste!')).toBeNull();
  });
});

describe('Pequeño constructor — tocar una pieza es ponerla encima', () => {
  const base = { x: 10, y: 10, w: 2, d: 2 };
  it('alinea al tocar el centro o el frente de una torre', () => {
    expect(alignOverPiece({ x: 10, y: 11, w: 2, d: 2 }, base, { x: 11, y: 11.5, onTop: true })).toEqual({ x: 10, y: 10 });
    expect(alignOverPiece({ x: 10, y: 11, w: 2, d: 2 }, base, { x: 11, y: 12, onTop: false })).toEqual({ x: 10, y: 10 });
  });
  it('en el borde de arriba deja correr la pieza a propósito', () => {
    expect(alignOverPiece({ x: 11, y: 10, w: 2, d: 2 }, base, { x: 11.8, y: 11, onTop: true })).toEqual({ x: 11, y: 10 });
  });
  it('sobre una pieza larga se desliza sin caerse, y una larga cubre a la chica', () => {
    const long = { x: 10, y: 10, w: 4, d: 2 };
    expect(alignOverPiece({ x: 13, y: 9, w: 2, d: 2 }, long, { x: 13, y: 11, onTop: true })).toEqual({ x: 12, y: 10 });
    expect(alignOverPiece({ x: 11, y: 11, w: 4, d: 2 }, base, { x: 11, y: 11, onTop: true })).toEqual({ x: 10, y: 10 });
  });
});

describe('Multiverso — viajar', () => {
  it('desde la portada se elige un mundo sin WebGL, se construye en él y se vuelve al multiverso', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    render(<App />);
    fireEvent.click(screen.getByText('MULTIVERSO'));
    expect(screen.getByRole('heading', { name: 'FOTON' })).toBeDefined();
    fireEvent.click(screen.getByLabelText('Mundo anterior'));
    expect(screen.getByRole('heading', { name: 'BLOCK CITY' })).toBeDefined();
    fireEvent.click(screen.getByLabelText('HYDRO'));
    await act(async () => { fireEvent.click(screen.getByLabelText('Viajar a HYDRO')); });
    expect(await screen.findByLabelText(/Idea: Haz un puente/)).toBeDefined();
    await act(async () => { fireEvent.click(screen.getAllByLabelText('Volver').at(-1)!); });
    expect(screen.getByRole('heading', { name: 'HYDRO' })).toBeDefined();
    vi.unstubAllGlobals();
  });
});
