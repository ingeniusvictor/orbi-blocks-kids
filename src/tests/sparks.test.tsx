/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Chispas escondidas: siempre se pueden encontrar caminando, y no hay reloj, puntos ni final.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import { getEnergyColorById } from '../data/colorCatalog';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { getBlock3DDimensions, getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { PiecePrototypeCache } from '../features/builder/engine/pieceMeshPrototype';
import { getRenderCenterHeight } from '../features/builder/engine/pieceTransform';
import { OrbiConnectorSpec } from '../features/builder/specs/orbiConnectorSpec';
import { createWalkInput, WalkRig, WalkSession } from '../features/explorer/walkRig';
import { createWalkState } from '../features/explorer/walkSimulation';
import { createWalkWorld, isBlocked, TABLE_TOP } from '../features/explorer/walkWorld';
import { MISSIONS } from '../features/missions/missions';
import { BrickKit, createRandom } from '../features/multiverse/brickKit';
import MultiverseView from '../features/multiverse/MultiverseView';
import { PORTAL_WORLDS } from '../features/multiverse/worlds';
import { canFollow, findHidingPlace } from '../features/sparks/hidingPlace';
import { SparkBadge } from '../features/sparks/SparkBadge';
import { drawSpark } from '../features/sparks/sparkCharacter';
import { readFoundSparks, saveFoundSpark } from '../features/sparks/sparkProgress';
import { BlockInstance } from '../types';

const SIZE = 24;
const TABLE = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => true));
const GAIA = PORTAL_WORLDS.find(w => w.id === 'gaia')!;

const piece = (blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `${blockDefinitionId}-${x}-${y}-${z}`, blockDefinitionId, x, y, z, rotation,
  colorId: 'foton', zIndex: 0, createdAt: 0, updatedAt: 0
});

/** Coloca el dibujo de cada pieza como lo hace el taller. */
function build(blocks: BlockInstance[], cells = TABLE) {
  const [columns, rows] = [cells[0].length, cells.length];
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
    group.position.set(block.x - columns / 2 + w / 2, block.z || 0, block.y - rows / 2 + d / 2);
    group.add(container);
    scene.add(group);
    return [block.instanceId, group] as const;
  }));
  const getPiece = (id: string) => pieces.get(id);
  return { scene, getPiece, world: createWalkWorld(blocks, getPiece, cells, columns, rows) };
}

const wall = (x: number, y: number, floors = 3) => Array.from({ length: floors }, (_, z) => piece('block_2x2', x, y, z));
/** Casa cerrada, con una sola puerta hacia la cámara. */
const HOUSE = [
  ...[8, 10, 12, 14].flatMap(x => wall(x, 6)), ...[8, 14].flatMap(x => [...wall(x, 8), ...wall(x, 10)]),
  ...wall(8, 12), ...wall(14, 12), piece('block_1x1', 10, 13, 0), piece('block_1x1', 10, 13, 1), piece('block_1x1', 10, 13, 2),
  piece('block_1x1', 13, 13, 0), piece('block_1x1', 13, 13, 1), piece('block_1x1', 13, 13, 2),
  piece('orbi_marco_puerta_2x3', 11, 13),
  ...[6, 8, 10, 12].flatMap(y => [8, 12].map(x => piece('orbi_block_2x4', x, y, 3)))
];
const STAIRS = [0, 1, 2, 3].flatMap(i => Array.from({ length: i + 1 }, (_, z) => piece('block_2x2', 8 + i * 2, 11, z)));

/** Prepara la creación una vez; cada semilla es un paseo distinto. */
function prepare(blocks: BlockInstance[], cells = TABLE) {
  const { world } = build(blocks, cells);
  const start = createWalkState(world, blocks, { x: cells[0].length / 2, y: cells.length * 2 });
  const viewer = { x: start.x, y: start.y + 5.8, h: 4.6 };
  return { world, start, hide: (seed: number) => findHidingPlace(world, blocks, start, viewer, createRandom(seed)) };
}

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Chispas — el escondite', () => {
  const scenes: [string, BlockInstance[]][] = [
    ['una sola pieza', [piece('block_1x1', 12, 12)]],
    ['una escalera', STAIRS],
    ['una casa con puerta', HOUSE],
    ['un puente y una rampa', [...wall(8, 11, 2), ...wall(14, 11, 2), piece('orbi_block_2x4', 9, 11, 2), piece('orbi_rampa_2x2', 11, 16)]],
    ...MISSIONS.map(m => [`la idea de ${m.id}`, m.example] as [string, BlockInstance[]])
  ];

  it.each(scenes)('se llega caminando y siguiendo la pista: %s', (_, blocks) => {
    const { world, start, hide } = prepare(blocks);
    for (let seed = 1; seed <= 6; seed++) {
      const place = hide(seed);
      expect(place).not.toBeNull();
      expect(isBlocked(world, place!.x, place!.y, 0.3, place!.h + 0.4, place!.h + 1.2)).toBe(false);
      expect(Math.hypot(place!.x - start.x, place!.y - start.y)).toBeGreaterThan(1);
      expect(canFollow(world, start, place!), `semilla ${seed}`).toBe(true);
    }
  });

  it('en un mundo entero se esconde cerca de donde se empieza, aunque haya piezas en la otra punta', () => {
    const ground = Array.from({ length: 80 }, () => Array.from({ length: 96 }, () => true));
    for (const [x, y] of [[36, 28], [70, 55], [-8, -6]]) {
      const house = HOUSE.map(block => ({ ...block, instanceId: `${block.instanceId}-m`, x: block.x + x, y: block.y + y }));
      const { world, start, hide } = prepare([...house, piece('block_2x2', x > 36 ? 2 : 90, x > 36 ? 2 : 74)], ground);
      for (let seed = 1; seed <= 6; seed++) {
        const place = hide(seed);
        expect(place).not.toBeNull();
        expect(Math.hypot(place!.x - start.x, place!.y - start.y)).toBeLessThan(40);
        expect(canFollow(world, start, place!), `semilla ${seed}`).toBe(true);
      }
    }
  });

  it('cambia de sitio entre paseos, y a veces está dentro de la casa', () => {
    const { hide } = prepare(HOUSE);
    const places = Array.from({ length: 12 }, (_, i) => hide(i + 1)!);
    expect(new Set(places.map(p => `${p.x},${p.y},${p.h}`)).size).toBeGreaterThan(4);
    expect(places.some(p => p.x > 10 && p.x < 14 && p.y > 8 && p.y < 13 && p.h < 1)).toBe(true);
  });

  it('no espera en el marco de la puerta', () => {
    const { hide } = prepare(HOUSE);
    for (let seed = 1; seed <= 20; seed++) {
      const { x, y, h } = hide(seed)!;
      expect(x > 11 && x < 13 && y > 12.4 && y < 14.6 && h < 1).toBe(false);
    }
  });

  it('también en montones de piezas al azar', () => {
    const ids = ['block_2x2', 'orbi_block_2x4', 'block_1x1', 'orbi_rampa_2x2', 'orbi_marco_puerta_2x3', 'motion-06-train-cab-2x2'];
    for (let pile = 1; pile <= 5; pile++) {
      const random = createRandom(pile * 77);
      const tops = new Map<string, number>();
      const blocks = Array.from({ length: 24 }, () => {
        const id = ids[Math.floor(random() * ids.length)];
        const { w, d, h } = getBlock3DDimensions(id);
        const [x, y] = [6 + Math.floor(random() * 11), 6 + Math.floor(random() * 9)];
        const cells = Array.from({ length: w * d }, (_, i) => `${x + (i % w)},${y + Math.floor(i / w)}`);
        const z = Math.max(...cells.map(cell => tops.get(cell) ?? 0));
        cells.forEach(cell => tops.set(cell, z + h));
        return piece(id, x, y, z);
      });
      const { world, start, hide } = prepare(blocks);
      for (let seed = 1; seed <= 3; seed++) expect(canFollow(world, start, hide(seed)!), `montón ${pile}`).toBe(true);
    }
  });

  it('no usa un cuarto sin entrada', () => {
    const closed = HOUSE.map(b => (b.blockDefinitionId === 'orbi_marco_puerta_2x3' ? piece('block_ventana_2x2', 11, 13) : b))
      .concat(piece('block_1x2', 11, 13, 2));
    const { hide } = prepare(closed);
    for (let seed = 1; seed <= 12; seed++) {
      const { x, y, h } = hide(seed)!;
      expect(x > 10 && x < 14 && y > 8 && y < 13 && h < 2).toBe(false);
    }
  });

  it('respeta los huecos de la mesa', () => {
    const cells = TABLE.map(row => row.map((_, x) => x < 16));
    const { hide } = prepare([piece('block_2x2', 14, 11)], cells);
    for (let seed = 1; seed <= 8; seed++) expect(hide(seed)!.x).toBeLessThanOrEqual(16);
  });

  it('si no hay ningún lugar libre, no inventa uno', () => {
    const cells = TABLE.map((row, y) => row.map((_, x) => x === 12 && y === 12));
    expect(prepare([piece('block_1x1', 12, 12)], cells).hide(1)).toBeNull();
  });
});

describe('Chispas — durante el paseo', () => {
  const start = (spark?: WalkSession['spark'], reducedMotion = false) => {
    const blocks = [...wall(11, 11, 2)];
    const { scene, getPiece } = build(blocks);
    const camera = new THREE.PerspectiveCamera(45, 1);
    camera.position.set(0, 10, 20);
    const onEvent = vi.fn();
    const session: WalkSession = { kind: 'walk', blocks, cells: TABLE, input: { current: createWalkInput() }, reducedMotion, spark, onEvent };
    const before = scene.children.length;
    const rig = new WalkRig(session, getPiece, SIZE, SIZE, scene, camera);
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) rig.update(1 / 60, camera, new THREE.Vector3());
    };
    return { scene, session, rig, run, onEvent, before };
  };
  const calls = (onEvent: ReturnType<typeof vi.fn>, name: string) => onEvent.mock.calls.filter(([event]) => event === name).length;
  const lights = (rig: WalkRig) => rig.hunt!.root.children.slice(1).filter(light => light.visible).length;

  it('sin chispa, el paseo es el de siempre', () => {
    const { rig, scene, before } = start();
    expect(rig.hunt).toBeNull();
    expect(scene.children.length).toBe(before + 1);
  });

  it('avisa al acercarse, se encuentra una sola vez y después acompaña a ENERGY', () => {
    const { rig, run, onEvent, scene, before } = start(GAIA);
    run(0.5);
    expect(calls(onEvent, 'spark-found')).toBe(0);
    const { x, y, h } = rig.hunt!.place!;
    rig.state = { ...rig.state, x: x + 2, y, h };
    run(0.1);
    expect(calls(onEvent, 'spark-near')).toBe(1);
    rig.state = { ...rig.state, x, y, h };
    run(0.5);
    rig.state = { ...rig.state, x: 4, y: 20, h: TABLE_TOP };
    run(3);
    expect(calls(onEvent, 'spark-found')).toBe(1);
    const spark = rig.hunt!.root.children[0].position;
    expect(Math.hypot(spark.x - (4 - SIZE / 2), spark.z - (20 - SIZE / 2))).toBeLessThan(1.3);
    rig.dispose();
    expect(scene.children.length).toBe(before);
  });

  it('al acompañar, no se mete en las paredes', () => {
    const { rig, run } = start(GAIA);
    const { x, y, h } = rig.hunt!.place!;
    rig.state = { ...rig.state, x, y, h };
    run(0.2);
    expect(rig.hunt!.found).toBe(true);
    for (const [px, py] of [[10.6, 12], [13.4, 12], [12, 13.4], [12, 10.6]]) {
      rig.state = { ...rig.state, x: px, y: py, h: TABLE_TOP };
      run(2);
      const { x: sx, y: sh, z: sz } = rig.hunt!.root.children[0].position;
      expect(isBlocked(rig.world, sx + SIZE / 2, sz + SIZE / 2, 0.2, sh - 0.2, sh + 0.2)).toBe(false);
    }
  });

  it('la pista aparece al pedirla y se apaga sola', () => {
    const { rig, run, session } = start(GAIA);
    run(0.5);
    expect(lights(rig)).toBe(0);
    session.input.current.hint = true;
    run(0.2);
    expect(lights(rig)).toBeGreaterThan(0);
    expect(session.input.current.hint).toBe(false);
    run(8);
    expect(lights(rig)).toBe(0);
  });

  it('quedarse quieto no apura a nadie: la pista automática solo cuenta al caminar', () => {
    const { rig, run } = start(GAIA);
    run(60);
    expect(lights(rig)).toBe(0);
  });

  it('con movimiento reducido, la chispa y las luces no se mueven', () => {
    const { rig, run, session } = start(GAIA, true);
    session.input.current.hint = true;
    run(3);
    const heights = () => rig.hunt!.root.children.map(child => child.position.y);
    const first = heights();
    run(0.3);
    expect(heights()).toEqual(first);
  });
});

describe('Chispas — lo que se ve', () => {
  it('las diez energías tienen chispa propia, y todas son distintas', () => {
    const drawings = PORTAL_WORLDS.filter(w => w.id !== 'city').map(world => {
      const kit = new BrickKit();
      drawSpark(kit, { id: world.id, hex: '#ffffff' });
      return JSON.stringify([...kit.layer.batches].map(([shape, { matrices }]) => [shape, matrices.map(m => m.elements)]));
    });
    expect(new Set(drawings).size).toBe(10);
  });

  it('el botón pide una pista y, al encontrarla, celebra sin puntos ni reloj', () => {
    vi.useFakeTimers();
    const onHint = vi.fn();
    const { rerender, container } = render(<SparkBadge world={GAIA} found={false} onHint={onHint} />);
    fireEvent.click(screen.getByRole('button', { name: /pista/i }));
    expect(onHint).toHaveBeenCalledTimes(1);
    rerender(<SparkBadge world={GAIA} found onHint={onHint} />);
    expect(screen.getByRole('status').textContent).toContain('GAIA');
    expect(container.textContent).not.toMatch(/\d/);
    act(() => { vi.advanceTimersByTime(4000); });
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('img', { name: /encontrada/i })).toBeDefined();
  });

  it('se recuerda en este equipo, sin repetir, y aguanta datos dañados', () => {
    saveFoundSpark('gaia'); saveFoundSpark('gaia'); saveFoundSpark('foton');
    expect([...readFoundSparks()]).toEqual(['gaia', 'foton']);
    localStorage.setItem('orbi_blocks_found_sparks', '{no es json');
    expect(readFoundSparks().size).toBe(0);
  });

  it('el mapa la muestra sin cerrar ningún mundo', () => {
    saveFoundSpark('foton');
    const onTravel = vi.fn();
    render(<MultiverseView startWorldId="mesa-foton" onTravel={onTravel} onBack={() => {}} />);
    expect(screen.getByRole('img', { name: 'Chispa encontrada' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Mundo siguiente' }));
    expect(screen.queryByRole('img', { name: 'Chispa encontrada' })).toBeNull();
    expect((screen.getByRole('button', { name: 'Viajar a HYDRO' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
