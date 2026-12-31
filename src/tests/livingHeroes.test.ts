/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIGURES } from '../features/figures/figures';
import { PATTERNS } from '../features/heroes/energyShow';
import { getHeroNews } from '../features/heroes/heroNews';
import { chooseSpot, findStage, HeightMap, isWellPlaced } from '../features/heroes/heroPlaces';
import { blendPose, HeroMotion, lookAt, MotionName, MOTIONS, Pose, STANDING } from '../features/heroes/heroPose';
import { BrickRobotBody, RiggedBody } from '../features/heroes/heroBody';
import { FLY_SIZE, HeroCompany, HeroMoment, HeroScene, LivingHero } from '../features/heroes/livingHero';
import { PORTAL_WORLDS } from '../features/multiverse/worlds';
import { HERO_HEIGHT, HERO_MODELS } from '../features/wholeWorld/heroes';
import { WORLD_COLUMNS, WORLD_ROWS } from '../features/wholeWorld/wholeWorld';
import { getStage, WholeLandscape } from '../features/wholeWorld/WholeLandscape';
import { BlockInstance } from '../types';

const names = Object.keys(MOTIONS) as MotionName[];
const numbers = (pose: Pose) => Object.values(pose).flat() as number[];
const eye = () => {
  const camera = new THREE.PerspectiveCamera(45, 1.5, 0.1, 500);
  camera.position.set(0, 14, 24);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
};

describe('Los movimientos', () => {
  it('son poses válidas de principio a fin, y ninguno salta de golpe', () => {
    names.forEach(name => {
      const { seconds = 6, at } = MOTIONS[name];
      let before = at({ t: 0, aim: [0, 0, 1] });
      for (let t = 0; t <= seconds; t += 1 / 60) {
        const now = at({ t, aim: [0, 0, 1] });
        expect(numbers(now).every(Number.isFinite), name).toBe(true);
        const jump = Math.max(...numbers(now).map((value, i) => Math.abs(value - numbers(before)[i])));
        expect(jump, `${name} en ${t.toFixed(2)}`).toBeLessThan(0.45);
        before = now;
      }
    });
  });

  it('pasar de uno a otro es suave, y mirar hacia atrás no tuerce el cuello', () => {
    expect(blendPose(STANDING, MOTIONS.fly.at({ t: 0, aim: [0, 0, 1] }), 0)).toBe(STANDING);
    const motion = new HeroMotion();
    motion.update(1, [0, 0, 1]);
    const rest = motion.update(0.016, [0, 0, 1]);
    motion.play('cheer');
    const next = motion.update(0.016, [0, 0, 1]);
    expect(Math.max(...numbers(next).map((value, i) => Math.abs(value - numbers(rest)[i])))).toBeLessThan(0.15);
    expect(Math.abs(lookAt([0.1, 0, -5])[1])).toBeLessThanOrEqual(0.95);
  });

  it('volar es con fuego en manos y pies; de pie no hay fuego', () => {
    const fly = MOTIONS.fly.at({ t: 1, aim: [0, 0, 1] });
    expect(Math.min(fly.hands, fly.feet)).toBeGreaterThan(0.8);
    expect(STANDING.hands + STANDING.feet).toBe(0);
  });
});

describe('Los modelos', () => {
  it('todos traen el mismo esqueleto, así un movimiento sirve para cada uno', () => {
    const bones = ['hips', 'chest', 'head', 'upperArmR', 'foreArmR', 'upperArmL', 'foreArmL', 'thighR', 'shinR', 'thighL', 'shinL'];
    Object.values(HERO_MODELS).forEach(model => {
      const bytes = readFileSync(`public/heroes/${model!.file}`);
      const json = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
      const joints = json.skins[0].joints.map((i: number) => json.nodes[i].name);
      expect(joints, model!.file).toEqual(expect.arrayContaining(bones));
      const { JOINTS_0, WEIGHTS_0 } = json.meshes[0].primitives[0].attributes;
      expect(JOINTS_0, model!.file).toBeDefined();
      expect(WEIGHTS_0, model!.file).toBeDefined();
    });
  });

  it('un modelo sin huesos se reconoce, y ENERGY de bloques también vuela', () => {
    expect(RiggedBody.isRigged(new THREE.Group().add(new THREE.Mesh()))).toBe(false);
    const energy = new BrickRobotBody();
    energy.apply(MOTIONS.fly.at({ t: 0, aim: [0, 0, 1] }));
    expect(energy.getThrusters()).toHaveLength(4);
    energy.apply(STANDING);
    expect(energy.getThrusters()).toHaveLength(0);
    energy.dispose();
  });
});

describe('Dónde se pone a mirar', () => {
  it('a la vista, sin tapar lo que se construye y por encima de los techos', () => {
    const camera = eye();
    const map = new HeightMap(WORLD_COLUMNS, WORLD_ROWS);
    map.fill([{ box: new THREE.Box2(new THREE.Vector2(-20, -12), new THREE.Vector2(20, 2)), top: 6 }]);
    [0, 1].forEach(turn => {
      const sight = { at: new THREE.Vector3(0, 1, 3), radius: 2 };
      const spot = chooseSpot(sight, camera, map.getTop, turn);
      const seen = spot.clone().project(camera);
      expect(Math.abs(seen.x)).toBeLessThan(0.85);
      expect(spot.y).toBeGreaterThan(map.getTop(spot.x, spot.z, 1) + 2);
      expect(Math.abs(seen.x - sight.at.clone().project(camera).x)).toBeGreaterThan(0.12);
      expect(isWellPlaced(spot, sight, camera)).toBe(true);
    });
    expect(isWellPlaced(new THREE.Vector3(0, 9, 16), { at: new THREE.Vector3(), radius: 1 }, camera)).toBe(false);
  });
});

describe('Desde dónde enseña', () => {
  const home = new THREE.Vector3(11, 7, -24);
  const from = new THREE.Vector3(11, 7, 10);
  it('en su pedestal si se lo ve; si le construyeron delante, más cerca y del mismo tamaño en la pantalla', () => {
    expect(findStage(home, from, 6, () => 0)).toMatchObject({ size: 1 });
    const wall = (_x: number, z: number, reach: number) => (Math.abs(z + 6) < 1 + reach ? 12 : 0);
    const { at, size } = findStage(home, from, 6, wall);
    expect(at.z).toBeGreaterThan(-5);
    expect(size).toBeCloseTo(at.distanceTo(from) / home.distanceTo(from));
    // Un muro bajo solo tapa los pies, y ahí va la ventana
    expect(findStage(home, from, 6, (_x, z, reach) => (Math.abs(z + 6) < 1 + reach ? 3 : 0)).size).toBe(1);
    expect(findStage(home, from, 6, () => 99).size).toBe(0.2);
  });
});

describe('Qué le llama la atención', () => {
  const block = (i: number, assemblyId?: string): BlockInstance => ({ instanceId: `b${i}`, blockDefinitionId: 'block_2x2', colorId: 'foton', x: i, y: 0, z: 0, rotation: 0, assemblyId });
  const see = (blocks: BlockInstance[], seen: { ids: Set<string>; loose: number } | null) =>
    getHeroNews(blocks, blocks.map(({ x }) => new THREE.Box2(new THREE.Vector2(x, 0), new THREE.Vector2(x + 2, 2))), blocks.map(() => 1), seen);

  it('al abrir una creación nada es nuevo; una pieza sí, y una figura merece aplauso', () => {
    const old = [block(1), block(2)];
    expect(see(old, null).news).toBeNull();
    const seen = { ids: new Set(['b1', 'b2']), loose: 0 };
    expect(see(old, seen).news).toBeNull();
    expect(see([...old, block(3)], seen).news).toMatchObject({ big: false });
    expect(see([...old, ...[3, 4, 5, 6, 7].map(i => block(i, 'casa'))], seen).news).toMatchObject({ big: true });
  });

  it('muchas piezas puestas de a una también se celebran, y después se vuelve a contar', () => {
    let seen = { ids: new Set<string>(), loose: 0 };
    const blocks: BlockInstance[] = [];
    const cheers: number[] = [];
    for (let i = 1; i <= 24; i++) {
      blocks.push(block(i));
      const { news, loose } = see(blocks, seen);
      if (news!.big) cheers.push(i);
      seen = { ids: new Set(blocks.map(({ instanceId }) => instanceId)), loose };
    }
    expect(cheers).toEqual([12, 24]);
  });
});

describe('Un héroe vivo', () => {
  const heroes: LivingHero[] = [];
  afterEach(() => heroes.splice(0).forEach(hero => hero.dispose()));
  const HOME = new THREE.Vector3(11, 1.2, -24);
  const create = (getTop = () => 0) => {
    const hero = new LivingHero('city', '#ffd60a', HOME, getTop);
    hero.setBody(new BrickRobotBody());
    heroes.push(hero);
    const said: HeroMoment[] = [];
    hero.onMoment = moment => said.push(moment);
    const scene: HeroScene = { camera: eye(), target: new THREE.Vector3(), calm: false, home: 1, arriving: false, company: null };
    const run = (seconds: number, watch?: () => void) => { for (let i = 0; i < seconds * 30; i++) { hero.update(1 / 30, scene); watch?.(); } };
    return { hero, scene, said, run };
  };
  const placeOf = (hero: LivingHero) => hero.getHead();

  it('espera a quien llega, lo saluda una vez, y después despega y se achica', () => {
    const { hero, scene, said, run } = create();
    scene.arriving = true;
    run(5);
    expect([hero.state, said]).toEqual(['home', []]);
    scene.arriving = false;
    run(1);
    expect(said).toEqual(['hello']);
    run(14);
    expect(hero.state).toBe('air');
    expect(hero.group.children[0].scale.x).toBeCloseTo(FLY_SIZE, 1);
  });

  it('casi siempre está a la vista, y vuelve a descansar a su pedestal', () => {
    const { hero, scene, run } = create();
    let [seen, air, landed] = [0, 0, 0];
    run(200, () => {
      if (hero.state === 'land') landed++;
      if (hero.state !== 'air') return;
      const { x, y } = placeOf(hero).project(scene.camera);
      air++;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) seen++;
    });
    expect(seen / air).toBeGreaterThan(0.7);
    expect(landed).toBeGreaterThan(0);
  });

  it('va a ver lo que se acaba de construir y habla poco', () => {
    const { hero, said, run } = create();
    run(1);
    const news = { at: new THREE.Vector3(-4, 1, 2), radius: 2, big: true };
    hero.notice(news, [news]);
    run(9);
    expect(placeOf(hero).distanceTo(news.at)).toBeLessThan(16);
    expect(said).toEqual(['hello', 'praise']);
    for (let i = 0; i < 6; i++) { hero.notice(news, [news]); run(4); }
    expect(said.filter(moment => moment === 'praise')).toHaveLength(1);
    run(600);
    // En diez minutos sin construir no pasa de una frase por minuto
    expect(said.length).toBeLessThanOrEqual(13);
  });

  it('mientras arman algo juntos lo mira desde un lado, sin taparlo ni irse', () => {
    const { hero, scene, run } = create();
    const site = { at: new THREE.Vector3(2, 1, 3), radius: 3 };
    hero.notice({ ...site, big: false }, []);
    run(12);
    hero.watch(site);
    run(4);
    run(40, () => {
      const seen = placeOf(hero).project(scene.camera);
      const place = site.at.clone().project(scene.camera);
      expect(Math.abs(seen.x - place.x)).toBeGreaterThan(0.12);
      expect(placeOf(hero).distanceTo(site.at)).toBeLessThan(18);
    });
    hero.watch(null);
  });

  it('vuela por encima de lo que encuentra', () => {
    const wall = (x: number, z: number, reach: number) => (Math.abs(z + 12) < 2 + reach ? 14 : 0) + Math.abs(x) * 0;
    const { hero, run } = create(wall as unknown as () => number);
    let lowest = Infinity;
    run(30, () => {
      const head = placeOf(hero);
      if (hero.state === 'air' && Math.abs(head.z + 12) < 1.5) lowest = Math.min(lowest, head.y);
    });
    expect(lowest).toBeGreaterThan(14);
  });

  it('si se lo toca vuelve enseguida a enseñar, a tamaño completo, y muestra su energía', () => {
    const { hero, run } = create();
    run(16);
    expect(hero.state).toBe('air');
    hero.setLesson(0);
    run(4.5);
    expect(hero.state).toBe('home');
    expect(hero.group.children[0].scale.x).toBeGreaterThan(0.95);
    run(1);
    expect(hero.group.getObjectByName('energy_show')!.visible).toBe(true);
    run(30);
    expect(hero.state).toBe('home');
    hero.setLesson(null);
    run(3);
    expect(hero.group.getObjectByName('energy_show')!.visible).toBe(false);
  });

  it('si algo lo taparía, enseña flotando más cerca, y al terminar sigue volando', () => {
    const wall = (_x: number, z: number, reach: number) => (Math.abs(z + 8) < 2 + reach ? 13 : 0);
    const { hero, run } = create(wall as unknown as () => number);
    run(3);
    hero.setLesson(0, new THREE.Vector3(11, 7, 12));
    run(5);
    expect(hero.state).toBe('air');
    expect(placeOf(hero).z).toBeGreaterThan(-7);
    expect(hero.group.getObjectByName('energy_show')!.visible).toBe(true);
    hero.setLesson(null);
    run(6);
    expect(hero.state).toBe('air');
    expect(hero.group.children[0].scale.x).toBeCloseTo(FLY_SIZE, 1);
  });

  it('acompaña a ENERGY sin ponérsele encima', () => {
    const { hero, scene, run } = create();
    run(1);
    const company: HeroCompany = { kind: 'walk', at: new THREE.Vector3(0, 0, 6) };
    scene.company = company;
    run(6);
    let nearest = Infinity;
    run(25, () => { company.at.x += 0.05; nearest = Math.min(nearest, placeOf(hero).distanceTo(company.at)); });
    expect(placeOf(hero).distanceTo(company.at)).toBeLessThan(9);
    expect(nearest).toBeGreaterThan(1.8);
  });

  it('con movimiento reducido se queda de pie en su lugar, y si le construyen encima se va a volar', () => {
    const { hero, scene, run } = create();
    scene.calm = true;
    const before = placeOf(hero);
    run(40);
    expect(hero.state).toBe('home');
    expect(placeOf(hero).distanceTo(before)).toBeLessThan(0.01);
    scene.calm = false;
    scene.home = 0;
    run(8);
    expect(hero.state).toBe('air');
    expect(hero.isVisible).toBe(true);
    hero.setLesson(0);
    run(5);
    expect(hero.state).toBe('air');
    expect(hero.isTouched(new THREE.Ray(new THREE.Vector3(0, 100, 0), new THREE.Vector3(0, 1, 0)))).toBe(false);
  });
});

describe('La energía que muestra', () => {
  it('cada mundo tiene la suya, cerca del héroe y sin números raros', () => {
    PORTAL_WORLDS.forEach(({ id }) => {
      const { at, colors } = PATTERNS[id];
      for (let t = 0; t < 20; t += 0.7) for (let i = 0; i < 70; i++) {
        const { x, y, z, size, tint } = at(i, 70, t);
        expect([x, y, z, size].every(Number.isFinite), id).toBe(true);
        expect(Math.hypot(x, z), id).toBeLessThan(15);
        expect(y, id).toBeGreaterThan(-4.5);
        expect(size, id).toBeGreaterThanOrEqual(0);
        expect(size, id).toBeLessThan(0.8);
        expect(colors[tint % colors.length]).toBeDefined();
      }
    });
  });
});

describe('El héroe en su mundo', () => {
  it('su pedestal cede el sitio como todo lo demás, pero él sigue por ahí', () => {
    const land = new WholeLandscape('mesa-gaia');
    const { hero } = getStage('mesa-gaia');
    const camera = eye();
    const live = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) land.update(1 / 30, camera, false, new THREE.Vector3()); };
    live(1);
    land.makeRoom([new THREE.Box2(new THREE.Vector2(hero.x, hero.z), new THREE.Vector2(hero.x + 2, hero.z + 2))], [3]);
    live(6);
    expect(land.hero.root.visible).toBe(false);
    expect(land.living.isVisible).toBe(true);
    expect(land.living.state).toBe('air');
    land.dispose();
  });

  it('nada de esto se guarda ni cambia las figuras', () => {
    const before = JSON.stringify(FIGURES);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const land = new WholeLandscape('mesa-block-city');
    land.living.notice({ at: new THREE.Vector3(), radius: 2, big: true }, []);
    land.dispose();
    warn.mockRestore();
    expect(JSON.stringify(FIGURES)).toBe(before);
    expect(HERO_HEIGHT).toBe(13);
  });
});
