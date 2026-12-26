/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { getTableFootprint, isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { fitSunToTable } from '../features/builder/engine/tableSun';
import { DEFAULT_WORLD_ID, getScenarioById, getWorldChoices } from '../features/builder/scenarios/baseplateScenarioRegistry';
import { resolveBuildSurface } from '../features/builder/utils/buildSurface';
import { getFloor, SMOOTH_TOP, TABLE_TOP, WalkWorld } from '../features/explorer/walkWorld';
import { STEP_HEIGHT } from '../features/explorer/walkSimulation';
import { getLittleFocusBox } from '../features/littleBuilder/littleFraming';
import { PORTAL_WORLDS } from '../features/multiverse/worlds';
import { moveToGround } from '../features/wholeWorld/moveToGround';
import { createFlight, findPlots, getArrivalView, getStage, WholeLandscape } from '../features/wholeWorld/WholeLandscape';
import { createTouchGround, WholeFloor } from '../features/wholeWorld/WholeFloor';
import { getHeart, isWholeWorld, WORLD_COLUMNS, WORLD_ROWS } from '../features/wholeWorld/wholeWorld';
import { getWorldFloor, isSmoothCell } from '../features/wholeWorld/worldFloor';
import { HERO_HEIGHT, HERO_MODELS } from '../features/wholeWorld/heroes';
import { disposeModel, lightUp, standUp, WorldHero } from '../features/wholeWorld/WorldHero';
import { BlockInstance } from '../types';

const WORLDS = PORTAL_WORLDS.map(world => world.worldId);
const TABLE = { columns: 32, rows: 24 };
const WORLD = { columns: WORLD_COLUMNS, rows: WORLD_ROWS };
const piece = (x: number, y: number, z = 0, id = 'block_2x2'): BlockInstance => ({
  instanceId: `${id}-${x}-${y}-${z}`, blockDefinitionId: id, x, y, z, rotation: 0, colorId: 'foton', zIndex: 0, createdAt: 0, updatedAt: 0
});

describe('Elegir dónde construir', () => {
  it('Block City sale primero y es donde se empieza; ya no se ofrece ninguna mesa', () => {
    const ids = getWorldChoices().map(s => s.id);
    expect(ids[0]).toBe('mesa-block-city');
    expect(DEFAULT_WORLD_ID).toBe('mesa-block-city');
    expect([...ids].sort()).toEqual([...WORLDS].sort());
  });

  it.each(['mesa-fisica-orbi', 'mesa-classic'])('lo construido en %s se sigue abriendo en ella y puede pasar a un mundo', id => {
    expect(getScenarioById(id).id).toBe(id);
    expect(getWorldChoices(id).map(s => s.id).slice(0, 2)).toEqual(['mesa-block-city', id]);
    expect(resolveBuildSurface({ worldId: id })).toMatchObject(TABLE);
    const corners = [piece(0, 0), piece(30, 22), piece(0, 0, 1)];
    const moved = moveToGround(corners, resolveBuildSurface({ worldId: id }), resolveBuildSurface({ worldId: DEFAULT_WORLD_ID }))!;
    expect(moved.map(b => [b.x, b.y, b.z])).toEqual([[32, 28, 0], [62, 50, 0], [32, 28, 1]]);
  });
});

describe('Todo el mundo es para construir', () => {
  it('los once mundos son enteros y las mesas siguen siendo mesas', () => {
    WORLDS.forEach(id => expect(resolveBuildSurface({ worldId: id })).toMatchObject(WORLD));
    ['mesa-fisica-orbi', 'mesa-classic', 'prado-creativo'].forEach(id => expect(isWholeWorld(id)).toBe(false));
    expect(resolveBuildSurface({ worldId: 'mesa-fisica-orbi' })).toMatchObject(TABLE);
  });

  it.each(WORLDS)('%s: cabe una pieza en cualquier casilla, también en calles, agua y esquinas', id => {
    const { activeCellMask } = getTableFootprint(id, WORLD_COLUMNS, WORLD_ROWS);
    expect(activeCellMask).toHaveLength(WORLD_ROWS);
    expect(activeCellMask.every(row => row.length === WORLD_COLUMNS && row.every(Boolean))).toBe(true);
    const fits = (x: number, y: number) => isPlacementValid3D('', 'block_2x2', x, y, 0, 0, [], 0, 0, WORLD_COLUMNS, WORLD_ROWS, id);
    [[0, 0], [94, 0], [0, 78], [94, 78], [47, 38]].forEach(([x, y]) => expect(fits(x, y)).toBe(true));
    expect(fits(95, 0)).toBe(false);
  });

  it.each(WORLDS)('%s: el suelo está completo y sale siempre igual', id => {
    const floor = getWorldFloor(id);
    expect(floor.cells).toHaveLength(WORLD_COLUMNS * WORLD_ROWS);
    floor.cells.forEach(cell => expect(cell.color).toMatch(/^#[0-9a-f]{6}$/i));
    const studs = floor.cells.filter(cell => !cell.smooth).length;
    expect(studs).toBeGreaterThan(floor.cells.length * 0.6);
  });

  it('las calles de la ciudad llegan de borde a borde', () => {
    const heart = getHeart('mesa-block-city');
    for (let x = 0; x < WORLD_COLUMNS; x++) expect(isSmoothCell('mesa-block-city', x, heart.y + 14)).toBe(true);
    for (let y = 0; y < WORLD_ROWS; y++) expect(isSmoothCell('mesa-block-city', heart.x + 23, y)).toBe(true);
  });
});

describe('Lo ya construido no se pierde', () => {
  const house = [piece(10, 9), piece(12, 9), piece(11, 9, 1)];

  it('al abrirse en el mundo entero, cada pieza queda donde se veía', () => {
    for (const from of [TABLE, { columns: 48, rows: 32 }, { columns: 24, rows: 16 }, { columns: 16, rows: 12 }]) {
      const moved = moveToGround(house, from, WORLD)!;
      moved.forEach((block, i) => {
        expect(block.x - WORLD_COLUMNS / 2).toBe(house[i].x - from.columns / 2);
        expect(block.y - WORLD_ROWS / 2).toBe(house[i].y - from.rows / 2);
        expect({ ...block, x: 0, y: 0 }).toEqual({ ...house[i], x: 0, y: 0 });
      });
      expect(moveToGround(moved, WORLD, from)).toEqual(house);
    }
  });

  it('una creación hecha en un rincón se corre entera para caber en la mesa', () => {
    const corner = house.map(block => ({ ...block, x: block.x + 80, y: block.y - 9 }));
    const moved = moveToGround(corner, WORLD, TABLE)!;
    moved.forEach((block, i) => {
      expect(block.x).toBeGreaterThanOrEqual(0);
      expect(block.x + 2).toBeLessThanOrEqual(TABLE.columns);
      expect(block.y).toBeGreaterThanOrEqual(0);
      expect(block.x - moved[0].x).toBe(corner[i].x - corner[0].x);
      expect(block.y - moved[0].y).toBe(corner[i].y - corner[0].y);
    });
  });

  it('si no cabe no se recorta: se queda donde está', () => {
    expect(moveToGround([piece(0, 0), piece(90, 70)], WORLD, TABLE)).toBeNull();
  });
});

describe('El paisaje cede', () => {
  it.each(WORLDS)('%s: el centro queda libre y nada se sale del mundo', id => {
    const heart = getHeart(id);
    const plots = findPlots(id);
    expect(plots.length).toBeGreaterThan(5);
    plots.forEach(({ x, z }) => {
      expect(Math.abs(x) > heart.columns / 2 || Math.abs(z) > heart.rows / 2).toBe(true);
      expect(Math.abs(x)).toBeLessThan(WORLD_COLUMNS / 2);
      expect(Math.abs(z)).toBeLessThan(WORLD_ROWS / 2);
    });
    Object.values(getStage(id)).forEach(({ z }) => expect(z).toBeLessThan(-heart.rows / 2));
  });

  it('desaparece donde se construye y vuelve al quitar la pieza', () => {
    const land = new WholeLandscape('mesa-gaia');
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 60, 60);
    const target = new THREE.Vector3();
    const { hero } = getStage('mesa-gaia');
    const area = (x: number, z: number) => new THREE.Box2(new THREE.Vector2(x, z), new THREE.Vector2(x + 2, z + 2));
    land.update(0.016, camera, true, target);
    expect(land.hero.root.visible).toBe(true);
    land.makeRoom([area(hero.x, hero.z)]);
    land.update(0.016, camera, true, target);
    expect(land.hero.root.visible).toBe(false);
    land.makeRoom([]);
    land.update(0.016, camera, true, target);
    expect(land.hero.root.visible).toBe(true);
    land.dispose();
  });

  it('nada tapa lo que se mira de cerca y al llegar se ve al héroe', () => {
    const land = new WholeLandscape('mesa-gaia');
    const camera = new THREE.PerspectiveCamera();
    const { hero } = getStage('mesa-gaia');
    camera.position.set(hero.x, 6, hero.z - 12);
    land.update(0.016, camera, true, new THREE.Vector3());
    expect(land.hero.root.visible).toBe(false);
    const arrival = getArrivalView('mesa-gaia', 1.6);
    camera.position.copy(arrival.position);
    land.update(0.016, camera, true, arrival.target);
    expect(land.hero.root.visible).toBe(true);
    land.dispose();
  });

  it('ni el suelo ni el paisaje reciben los toques destinados a las piezas', () => {
    const land = new WholeLandscape('mesa-block-city');
    land.group.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 60, 0), new THREE.Vector3(0.18, -1, -0.4).normalize());
    expect(ray.intersectObject(land.group, true)).toHaveLength(0);
    land.dispose();
  });
});

describe('El suelo de cerca y de lejos', () => {
  it('cada casilla con botón tiene el suyo, en su sitio, y solo se dibujan los cercanos', () => {
    const data = getWorldFloor('mesa-gaia');
    const floor = new WholeFloor(data);
    const meshes = floor.group.children.filter((o): o is THREE.InstancedMesh => o instanceof THREE.InstancedMesh);
    const seen = new Set<string>();
    const matrix = new THREE.Matrix4();
    meshes.forEach(mesh => {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        seen.add(`${matrix.elements[12] + WORLD_COLUMNS / 2 - 0.5},${matrix.elements[14] + WORLD_ROWS / 2 - 0.5}`);
      }
    });
    expect(seen.size).toBe(data.cells.filter(cell => !cell.smooth).length);
    data.cells.forEach((cell, i) => { if (!cell.smooth) expect(seen.has(`${i % WORLD_COLUMNS},${Math.floor(i / WORLD_COLUMNS)}`)).toBe(true); });

    const camera = new THREE.PerspectiveCamera();
    camera.position.set(-40, 4, -30);
    floor.update(camera);
    const near = meshes.filter(mesh => mesh.visible).length;
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(meshes.length / 3);
    camera.position.set(0, 200, 0);
    floor.update(camera);
    expect(meshes.some(mesh => mesh.visible)).toBe(false);
    floor.dispose();
  });

  it('se puede tocar cualquier casilla hasta el borde, y fuera no', () => {
    const ground = createTouchGround(WORLD_COLUMNS, WORLD_ROWS);
    ground.updateMatrixWorld();
    const touch = (x: number, z: number) => new THREE.Raycaster(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0)).intersectObject(ground);
    [[0, 0], [47.9, 39.9], [-47.9, -39.9]].forEach(([x, z]) => {
      const [hit] = touch(x, z);
      expect([hit.point.x, hit.point.y, hit.point.z]).toEqual([expect.closeTo(x), expect.closeTo(0), expect.closeTo(z)]);
    });
    expect(touch(48.1, 0)).toHaveLength(0);
    expect(ground.visible).toBe(false);
  });

  it('de la calle al jardín se sube caminando, sin saltar', () => {
    expect(TABLE_TOP - SMOOTH_TOP).toBeLessThan(STEP_HEIGHT);
    const world: WalkWorld = { columns: new Map(), cells: [[true, true]], top: 0, isSmooth: x => x < 1 };
    expect([getFloor(world, 0.5, 0.5), getFloor(world, 1.5, 0.5), getFloor(world, 2.5, 0.5)]).toEqual([SMOOTH_TOP, TABLE_TOP, -Infinity]);
  });
});

describe('Mirar un mundo tan grande', () => {
  const box = (blocks: BlockInstance[]) => getLittleFocusBox({ worldId: 'mesa-gaia', ...WORLD, blocks });

  it('vacío se empieza en el centro, igual de cerca que en una mesa', () => {
    expect(box([])).toEqual(getLittleFocusBox({ worldId: 'mesa-fisica-orbi', ...TABLE, blocks: [] }));
  });

  it('con creaciones muy separadas se ve la última, no un mundo diminuto', () => {
    const view = box([piece(2, 2), piece(90, 70)]);
    expect(view.containsPoint(new THREE.Vector3(91 - WORLD_COLUMNS / 2, 0, 71 - WORLD_ROWS / 2))).toBe(true);
    expect(view.max.x - view.min.x).toBeLessThan(30);
  });

  it.each(WORLDS)('%s: se llega volando, se ve el mundo entero y se termina donde se construye', id => {
    const end = { position: new THREE.Vector3(1, 14, 13), target: new THREE.Vector3(1, 0, 2) };
    for (const aspect of [0.72, 0.81, 1.6]) {
      const flight = createFlight(id, aspect, end);
      const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
      const { position, target } = flight(0);
      camera.position.copy(position);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const inView = [-30, 0, 30].flatMap(x => [-28, 0, 28].map(z => new THREE.Vector3(x, 0, z).project(camera)))
        .filter(p => Math.abs(p.x) < 1 && Math.abs(p.y) < 1).length;
      expect(inView).toBeGreaterThanOrEqual(7);
      expect(flight(1).position.distanceTo(end.position)).toBeLessThan(1e-6);
      expect(flight(1).target.distanceTo(end.target)).toBeLessThan(1e-6);

      const { hero } = getStage(id);
      const body = new THREE.Box3(new THREE.Vector3(hero.x - 8, 0, hero.z - 4), new THREE.Vector3(hero.x + 8, 15, hero.z + 4));
      const plots = findPlots(id).map(({ x, z }) => new THREE.Box3(new THREE.Vector3(x - 6.5, 0, z - 5), new THREE.Vector3(x + 6.5, 9, z + 5)));
      let before = position;
      for (let t = 0; t <= 1; t += 0.01) {
        const now = flight(t).position;
        expect([body, ...plots].some(box => box.containsPoint(now)), `${id} choca en ${t}`).toBe(false);
        expect(now.distanceTo(before)).toBeLessThan(4);
        before = now;
      }
    }
  });

  it('el vuelo también funciona si la pantalla todavía no tiene tamaño', () => {
    const end = { position: new THREE.Vector3(0, 14, 13), target: new THREE.Vector3() };
    for (const aspect of [NaN, 0, Infinity]) {
      const flight = createFlight('mesa-block-city', aspect, end);
      [0, 0.5, 1].forEach(t => expect(flight(t).position.toArray().every(Number.isFinite)).toBe(true));
    }
  });

  it('la sombra acompaña a quien mira', () => {
    const sun = new THREE.DirectionalLight();
    fitSunToTable(sun, 48, 40, 32, -24);
    sun.shadow.camera.position.copy(sun.position);
    sun.shadow.camera.lookAt(sun.target.position);
    sun.shadow.camera.updateMatrixWorld();
    for (const [x, z] of [[10, -42], [54, -5], [32, -24]]) {
      const seen = new THREE.Vector3(x, 0, z).project(sun.shadow.camera);
      expect(Math.max(Math.abs(seen.x), Math.abs(seen.y), Math.abs(seen.z))).toBeLessThanOrEqual(1);
    }
  });
});

describe('Héroes', () => {
  it('cualquier modelo queda de pie, centrado y con el mismo alto', () => {
    const model = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1).translate(5, 40, -2));
    const box = new THREE.Box3().setFromObject(standUp(model, HERO_HEIGHT));
    expect(box.min.y).toBeCloseTo(0);
    expect(box.max.y).toBeCloseTo(HERO_HEIGHT);
    expect(box.getCenter(new THREE.Vector3()).x).toBeCloseTo(0);
    expect(box.getCenter(new THREE.Vector3()).z).toBeCloseTo(0);
  });

  it('cada modelo anotado existe, es un GLB sin compresión especial y es de un mundo', () => {
    for (const [id, model] of Object.entries(HERO_MODELS)) {
      expect(PORTAL_WORLDS.some(world => world.id === id)).toBe(true);
      const bytes = readFileSync(`public/heroes/${model!.file}`);
      expect(bytes.toString('latin1', 0, 4)).toBe('glTF');
      expect(bytes.length).toBeLessThan(4_000_000);
      const json = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
      expect(json.extensionsRequired ?? []).toEqual([]);
    }
  });

  it('un metal oscuro se ilumina con sus colores y al salir suelta sus texturas', () => {
    const map = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ metalness: 1, map });
    const model = new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(), material));
    lightUp(model);
    expect(material.metalness).toBeLessThan(0.5);
    expect(material.emissiveMap).toBe(map);
    const freed = vi.fn();
    map.addEventListener('dispose', freed);
    disposeModel(model);
    expect(freed).toHaveBeenCalled();
  });

  it('si un modelo no carga queda la figura de bloques', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hero = new WorldHero(PORTAL_WORLDS[0], { file: 'no-existe.glb' });
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    expect(hero.root.children.every(child => child.visible)).toBe(true);
    hero.dispose();
    warn.mockRestore();
  });
});
