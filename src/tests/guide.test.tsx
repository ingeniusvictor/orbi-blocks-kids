/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync, readdirSync } from 'node:fs';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdultsView from '../features/adults/AdultsView';
import * as THREE from 'three';
import { getPlacementProfile, isPlacementValid3D, isSupported3D } from '../features/builder/engine/builderEngine3D';
import { validatePhysicalConnection } from '../features/builder/engine/physicalValidator';
import { getBuildLines, getBuildPhoto, getBuilds, getIdeaBuild, NUMBER_BUILDS, toBlocks, TogetherBuild, TOGETHER } from '../features/guide/builds';
import { fills, findRoom, followBuild, moveBy } from '../features/guide/followBuild';
import { getColorLine, getGuideLines, getHeroGuideLines, GUIDE } from '../features/guide/guideLines';
import { GuidePanel } from '../features/guide/GuidePanel';
import { getGuideBox, getGuideView, isInView } from '../features/guide/guideView';
import { HeroMenu } from '../features/guide/HeroMenu';
import { getNumberLines, getReach, makeNumberQuestion, TABLE_GAMES } from '../features/guide/maths';
import { QUESTIONS } from '../features/guide/questions';
import { Quiz } from '../features/guide/Quiz';
import { CALM, doneTogether, FIRST_STEPS, knownSkills, PlayView, SKILLS } from '../features/guide/skills';
import { GUIDE_TIMES, useGuide } from '../features/guide/useGuide';
import { useNarrator } from '../features/guide/useNarrator';
import { getAllLines, getLesson } from '../features/heroTalk/lessons';
import { findFriendlySpot } from '../features/littleBuilder/friendlySpot';
import { LITTLE_PIECES } from '../features/littleBuilder/builderLevel';
import { getMission, getMissionProgress } from '../features/missions/missions';
import { PORTAL_WORLDS } from '../features/multiverse/worlds';
import { WORLD_COLUMNS, WORLD_ROWS } from '../features/wholeWorld/wholeWorld';
import { BlockInstance } from '../types';

const ALL: [string, TogetherBuild][] = [...Object.entries(TOGETHER).flatMap(([id, builds]) => builds.map(build => [id, build] as [string, TogetherBuild])), ...NUMBER_BUILDS.map(build => ['city', build] as [string, TogetherBuild])];
const getGround = (id: string) => ({ columns: WORLD_COLUMNS, rows: WORLD_ROWS, worldId: PORTAL_WORLDS.find(world => world.id === id)!.worldId });
const words = (text: string) => text.split(' ').length;
let made = 0;
const place = (piece: BlockInstance, change: Partial<BlockInstance> = {}): BlockInstance => ({ ...piece, instanceId: `puesta-${made++}`, zIndex: made, ...change });

beforeEach(() => {
  window.localStorage.clear();
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Lo que se construye juntos', () => {
  it('hay tres por mundo, con frases cortas y piezas de la bandeja', () => {
    expect(PORTAL_WORLDS.map(({ id }) => getBuilds(id).length)).toEqual(PORTAL_WORLDS.map(() => 3));
    const tray = LITTLE_PIECES.map(({ id }) => id);
    ALL.forEach(([, { id, invite, steps, end }]) => {
      expect(steps.length, id).toBeGreaterThanOrEqual(2);
      expect(steps.length, id).toBeLessThanOrEqual(6);
      steps.forEach(step => {
        expect(tray, id).toContain(step.piece);
        expect(words(step.text), step.text).toBeLessThanOrEqual(13);
      });
      expect(words(invite), invite).toBeLessThanOrEqual(13);
      expect(words(end), end).toBeLessThanOrEqual(28);
    });
    expect(new Set(ALL.map(([, { id }]) => id)).size).toBe(ALL.length);
  });

  it.each(ALL.map(([world, build]) => [`${world}: ${build.name}`, world, build] as const))('%s se arma en su mundo, en orden y sin que nada quede en el aire', (_, world, build) => {
    const ground = getGround(world);
    const at = findRoom(toBlocks(build), [], { x: WORLD_COLUMNS / 2, y: WORLD_ROWS / 2 }, ground)!;
    const pieces = moveBy(toBlocks(build), at.x, at.y);
    pieces.forEach((piece, i) => {
      const before = pieces.slice(0, i);
      const where = `pieza ${i + 1}`;
      expect(isPlacementValid3D('', piece.blockDefinitionId, piece.x, piece.y, piece.z!, piece.rotation, before, 0, 0, ground.columns, ground.rows, ground.worldId), where).toBe(true);
      expect(isSupported3D('', piece.blockDefinitionId, piece.x, piece.y, piece.z!, piece.rotation, before), where).toBe(true);
      if (piece.z) expect(validatePhysicalConnection(piece, [...before, piece]).success, where).toBe(true);
      expect(followBuild(pieces, [], before).next, where).toBe(i);
    });
    expect(followBuild(pieces, [], pieces).next).toBe(-1);
  });

  it('la primera es la que muestra la lección, y hay una que completa la idea del mundo', () => {
    PORTAL_WORLDS.forEach(({ id }) => {
      const mission = getMission(id)!;
      expect(getMissionProgress(mission, toBlocks(getIdeaBuild(id)!)), id).toBe(mission.goal);
    });
  });

  it('cada una tiene su foto al día, y no sobra ninguna', () => {
    ALL.forEach(([, build]) => expect(existsSync(`public/${getBuildPhoto(build)}`), `falta la foto de ${build.name}: ver figurePhoto.ts`).toBe(true));
    expect(readdirSync('public/juntos')).toHaveLength(ALL.length);
  });
});

describe('Seguir la construcción', () => {
  const pieces = moveBy(toBlocks(getBuilds('hydro')[0]), 20, 20);

  it('el color lo elige el niño, y una pieza en otro lugar no cuenta', () => {
    expect(fills(place(pieces[0], { colorId: 'magne' }), pieces[0])).toBe(true);
    expect(fills(place(pieces[0], { x: 24 }), pieces[0])).toBe(false);
    expect(fills(place(pieces[0], { blockDefinitionId: 'orbi_rampa_2x2' }), pieces[0])).toBe(false);
  });

  it('si corre lo que ya puso, lo que falta lo sigue; si deshace, la guía vuelve con él', () => {
    const table = [place(pieces[0]), place(pieces[1])];
    const now = followBuild(pieces, [null, null, null], table);
    expect(now.next).toBe(2);
    const moved = followBuild(now.pieces, now.placed, table.map(block => ({ ...block, x: block.x + 6, y: block.y - 3 })));
    expect(moved.next).toBe(2);
    expect([moved.pieces[2].x, moved.pieces[2].y]).toEqual([pieces[2].x + 6, pieces[2].y - 3]);
    expect(followBuild(now.pieces, now.placed, [table[0]]).next).toBe(1);
  });

  it('si solo mueve una, las demás se quedan donde están', () => {
    const table = [place(pieces[0]), place(pieces[1]), place(pieces[2])];
    const now = followBuild(pieces, [null, null, null], table);
    const alone = followBuild(now.pieces, now.placed, [{ ...table[0], x: table[0].x - 9 }, table[1], table[2]]);
    expect(alone.pieces).toEqual(pieces);
    expect(alone.next).toBe(0);
  });

  it('busca un lugar vacío cerca de donde se mira, y nunca encima de lo construido', () => {
    const ground = getGround('hydro');
    const build = toBlocks(getBuilds('hydro')[0]);
    const near = { x: 40, y: 40 };
    const free = findRoom(build, [], near, ground)!;
    const busy = [place(pieces[2], { x: free.x + 1, y: free.y, z: 0 })];
    const other = findRoom(build, busy, near, ground)!;
    expect(other).not.toEqual(free);
    const { w, d } = getPlacementProfile(busy[0].blockDefinitionId, 0).dimensions;
    moveBy(build, other.x, other.y).forEach(piece => {
      const size = getPlacementProfile(piece.blockDefinitionId, piece.rotation).dimensions;
      expect(piece.x + size.w <= busy[0].x || piece.x >= busy[0].x + w || piece.y + size.d <= busy[0].y || piece.y >= busy[0].y + d).toBe(true);
    });
    const full = Array.from({ length: Math.ceil(WORLD_COLUMNS / 4) * Math.ceil(WORLD_ROWS / 4) }, (_, i) => place(pieces[0], { x: (i % Math.ceil(WORLD_COLUMNS / 4)) * 4, y: Math.floor(i / Math.ceil(WORLD_COLUMNS / 4)) * 4 }));
    expect(findRoom(build, full, near, ground)).toBeNull();
  });

  it('no arma detrás de algo que lo taparía', () => {
    const ground = getGround('hydro');
    const wall = [0, 1, 2, 3].map(z => place(pieces[2], { x: 40, y: 42, z }));
    const near = { x: 42, y: 40, toward: { x: 0, y: 1 } };
    const at = moveBy(toBlocks(getBuilds('hydro')[0]), ...Object.values(findRoom(toBlocks(getBuilds('hydro')[0]), wall, near, ground)!) as [number, number]);
    const isBehind = at.every(piece => piece.y < 42) && at.some(piece => piece.x < 44 && piece.x + 2 > 40);
    expect(isBehind).toBe(false);
  });

  it('la cámara deja ver todo lo que van a armar, entre la ventana y los botones', () => {
    for (const [width, height] of [[640, 600], [920, 800], [800, 880], [390, 442], [524, 390]]) {
      for (const [world, build] of ALL) {
        const area = getGuideBox(moveBy(toBlocks(build), 45, 38), WORLD_COLUMNS, WORLD_ROWS);
        const viewport = { width, height, top: Math.min(height / 2, 205), bottom: 100 };
        const from = { position: new THREE.Vector3(12, 14, 9), target: new THREE.Vector3(-4, 0, -3) };
        const { position, target } = getGuideView(area, from, viewport, 45);
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.3, 1000);
        camera.position.copy(position);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        const isClose = position.distanceTo(target) >= 29.9;
        expect(isClose || isInView(area, camera, viewport), `${world} ${build.name} en ${width}x${height}`).toBe(true);
        // Sigue mirando desde el mismo lado
        expect(Math.atan2(position.x - target.x, position.z - target.z)).toBeCloseTo(Math.atan2(16, 12), 1);
      }
    }
  });

  it('lo que se pone al lado no ocupa el lugar que falta', () => {
    const spot = findFriendlySpot({ definitionId: 'block_2x2', rotation: 0, x: pieces[0].x, y: pieces[0].y, blocks: [], columns: WORLD_COLUMNS, rows: WORLD_ROWS, worldId: 'mesa-hydro-world', reach: 9, keepFree: pieces })!;
    expect(pieces.some(piece => {
      const { w, d } = getPlacementProfile(piece.blockDefinitionId, piece.rotation).dimensions;
      return piece.x < spot.x + 2 && spot.x < piece.x + w && piece.y < spot.y + 2 && spot.y < piece.y + d;
    })).toBe(false);
  });
});

describe('Preguntas', () => {
  it('hay tres por energía, con tres dibujos distintos y una respuesta que enseña', () => {
    PORTAL_WORLDS.forEach(({ id }) => {
      expect(QUESTIONS[id], id).toHaveLength(3);
      QUESTIONS[id].forEach(({ text, options, answer }) => {
        expect(new Set(options.map(({ picture }) => picture)).size, text).toBe(3);
        expect(words(text), text).toBeLessThanOrEqual(13);
        expect(words(answer), answer).toBeLessThanOrEqual(16);
      });
    });
  });

  it('las de números siempre tienen una sola respuesta, y crecen de a poco', () => {
    const lines = getNumberLines().map(({ key }) => key);
    expect([0, 3, 4, 9, 10, 40].map(getReach)).toEqual([3, 3, 5, 5, 10, 10]);
    for (let turn = 0; turn < 400; turn++) {
      const solved = turn % 14;
      const { ask, answer, picture, cards, right } = makeNumberQuestion(turn, solved);
      expect(lines).toEqual(expect.arrayContaining([ask.key, answer.key]));
      expect(cards[right]).toBeDefined();
      expect(new Set(cards.map(card => JSON.stringify(card))).size).toBe(cards.length);
      const card = cards[right];
      if (card.kind === 'number') {
        expect(picture).toHaveLength(card.n);
        expect(card.n).toBeLessThanOrEqual(getReach(solved));
        expect(answer.key).toBe(`son${card.n}`);
      }
      if (card.kind === 'tower') {
        const floors = cards.map(each => (each.kind === 'tower' ? each.floors : 0));
        expect(card.floors).toBe(ask.key === 'taller' ? Math.max(...floors) : Math.min(...floors));
      }
      if (card.kind === 'group') expect(card.n).toBe(Math.max(...cards.map(each => (each.kind === 'group' ? each.n : 0))));
      if (card.kind === 'color') expect(card.colorId).toBe(picture![picture!.length - 2].colorId);
      if (card.kind === 'shape') expect(ask.text).toContain(card.shape);
    }
  });

  it('los juegos de la mesa se cumplen con lo que muestra su dibujo, y no con la mesa vacía', () => {
    TABLE_GAMES.forEach(({ id, goal, count, picture }) => {
      expect(count([]), id).toBe(0);
      expect(Math.min(goal, count(picture)), id).toBe(goal);
      expect(count(picture.slice(0, 1)), id).toBeLessThanOrEqual(1);
    });
  });

  const open = (kind: 'energy' | 'numbers') => {
    const onClose = vi.fn();
    function Window() { return <Quiz world={PORTAL_WORLDS[0]} kind={kind} narrator={useNarrator()} onClose={onClose} />; }
    render(<Window />);
    return onClose;
  };

  it('si no era esa, se aparta y se sigue probando; al acertar cuenta por qué y ofrece otra', () => {
    const onClose = open('energy');
    fireEvent.click(screen.getByLabelText('La lluvia'));
    expect((screen.getByLabelText('La lluvia') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByLabelText('Otra pregunta')).toBeNull();
    fireEvent.click(screen.getByLabelText('El Sol'));
    expect(screen.getByText(/Su luz viaja/)).toBeDefined();
    fireEvent.click(screen.getByLabelText('Otra pregunta'));
    fireEvent.click(screen.getByLabelText('La flor'));
    fireEvent.click(screen.getByLabelText('Otra pregunta'));
    fireEvent.click(screen.getByLabelText('El gorro'));
    expect(screen.queryByLabelText('Otra pregunta')).toBeNull();
    fireEvent.click(screen.getByLabelText('A construir'));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('El menú del héroe', () => {
  it('muestra seis cosas para hacer, sin tener que leer', () => {
    const pick = { onBuild: vi.fn(), onNumbers: vi.fn(), onQuiz: vi.fn(), onLesson: vi.fn(), onClose: vi.fn() };
    render(<HeroMenu world={PORTAL_WORLDS[0]} lesson={getLesson('foton')!} done={new Set(['foton/solar'])} {...pick} />);
    fireEvent.click(screen.getByText('Un girasol'));
    expect(pick.onBuild).toHaveBeenCalledWith(getBuilds('foton')[2]);
    ['Contar', 'Preguntas', 'Conoce a FOTON'].forEach(name => fireEvent.click(screen.getByText(name)));
    fireEvent.click(screen.getByLabelText('Cerrar'));
    [pick.onNumbers, pick.onQuiz, pick.onLesson, pick.onClose].forEach(call => expect(call).toHaveBeenCalledOnce());
    expect(screen.getAllByLabelText('Ya la hicimos')).toHaveLength(1);
  });

  it('el panel se puede oír otra vez, aceptar y cerrar', () => {
    const calls = { onAgain: vi.fn(), onClose: vi.fn(), onGo: vi.fn() };
    render(<GuidePanel voice="hydro" text="¿Hacemos un puente?" speaking={false} steps={{ done: 1, of: 3 }} count={1} {...calls} />);
    fireEvent.click(screen.getByText('¿Hacemos un puente?'));
    fireEvent.click(screen.getByLabelText('¡Vamos!'));
    fireEvent.click(screen.getByLabelText('Cerrar la guía'));
    Object.values(calls).forEach(call => expect(call).toHaveBeenCalledOnce());
    expect(screen.getByLabelText('Van 1 de 3')).toBeDefined();
  });
});

describe('Lo que se dice', () => {
  it('nada se repite de nombre, y cada color tiene quien lo presente', () => {
    const guide = getGuideLines().map(({ key }) => key);
    expect(new Set(guide).size).toBe(guide.length);
    PORTAL_WORLDS.forEach(({ id }) => {
      const keys = [...getAllLines(getLesson(id)!), ...getHeroGuideLines(id)].map(({ key }) => key);
      expect(new Set(keys).size, id).toBe(keys.length);
      if (id !== 'city') expect(getColorLine(id)!.text, id).toContain(getLesson(id)!.hero);
    });
    SKILLS.forEach(({ text }) => expect(words(text), text).toBeLessThanOrEqual(17));
  });
});

describe('Quien acompaña', () => {
  const EMPTY: PlayView = {
    blocks: [], holding: null, holdingFigure: false, colorId: null, selected: false, shelfOpen: false, playing: null, ride: null, rooms: 0, canUndo: false, looks: 0
  };
  const start = (first: Partial<PlayView> = {}, extra = {}) => {
    vi.useFakeTimers();
    // Los botones que señala la mano
    document.body.innerHTML = `<nav aria-label="Piezas"><button data-piece="block_2x2"></button></nav>
      <div role="group" aria-label="Colores"><button data-color="kinetrix"></button><button data-color="hydro"></button></div>
      <button aria-label="Figuras"></button><button data-guide="hero"></button><button data-guide="night"></button><button aria-label="Deshacer"></button><button aria-label="Pasear con ENERGY"></button>`;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 10, 60, 60));
    const hook = renderHook((props: { now: PlayView; busy?: boolean }) => useGuide({
      worldId: 'foton', now: props.now, ground: getGround('foton'), viewCenter: { current: { x: 40, y: 40 } }, isLittle: true, busy: props.busy ?? false, othersTalk: false, ...extra
    }), { initialProps: { now: { ...EMPTY, ...first } } });
    let now = { ...EMPTY, ...first };
    return {
      get guide() { return hook.result.current; },
      // De a poquito, para que la pantalla se ponga al día como en el juego
      wait: (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); },
      set: (change: Partial<PlayView>) => { now = { ...now, ...change }; hook.rerender({ now }); },
      hook
    };
  };
  const base = place(toBlocks(getBuilds('foton')[1])[0], { x: 40, y: 40, blockDefinitionId: 'block_2x2' });
  afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

  it('la primera vez enseña paso a paso, y avanza cuando el niño lo hace', () => {
    const play = start();
    expect(play.guide.view).toBeNull();
    play.wait(GUIDE_TIMES.first + 600);
    expect(play.guide.view?.text).toBe(FIRST_STEPS[0].text);
    expect(play.guide.view?.cue).toMatchObject({ gesture: 'drag', to: 'spot' });
    play.set({ blocks: [base] });
    expect(play.guide.view?.text).toBe(FIRST_STEPS[1].text);
    play.set({ colorId: 'hydro' });
    expect(play.guide.view?.text).toContain('HYDRO');
    play.wait(16_000);
    expect(play.guide.view?.text).toBe(FIRST_STEPS[2].text);
    expect(play.guide.ghost).toMatchObject({ x: 40, y: 40, z: 1, blockDefinitionId: 'block_2x2' });
    play.set({ blocks: [base, place(base, { z: 1 })] });
    expect(play.guide.view?.text).toBe(FIRST_STEPS[3].text);
    play.set({ looks: 1 });
    expect(play.guide.view?.text).toBe(FIRST_STEPS[4].text);
    act(() => { (document.querySelector('[aria-label="Figuras"]') as HTMLElement).click(); });
    expect([...knownSkills.read()]).toEqual(['piece', 'color', 'stack', 'look', 'figures']);
  });

  it('con la X se juega sin los primeros pasos, y no vuelven solos', () => {
    const play = start();
    play.wait(GUIDE_TIMES.first + 600);
    act(() => play.guide.close());
    expect(play.guide.view).toBeNull();
    expect(knownSkills.read().has(CALM)).toBe(true);
    play.wait(GUIDE_TIMES.calm + 10_000);
    expect(play.guide.view?.text).not.toBe(FIRST_STEPS[0].text);
  });

  it('si nadie le hace caso, lo repite dos veces y deja jugar', () => {
    const play = start();
    play.wait(GUIDE_TIMES.first + 600);
    play.wait(GUIDE_TIMES.again * 7);
    expect(play.guide.view).toBeNull();
  });

  it('mientras se construye no interrumpe: propone cuando las manos descansan', () => {
    knownSkills.add(CALM);
    SKILLS.forEach(({ id }) => knownSkills.add(id));
    const play = start({ blocks: [base] });
    for (let i = 0; i < 30; i++) {
      act(() => { window.dispatchEvent(new Event('pointerdown')); });
      play.wait(3000);
      expect(play.guide.view).toBeNull();
    }
    play.wait(GUIDE_TIMES.idle * 3 + 1000);
    expect(play.guide.view?.onGo).toBeDefined();
    expect(play.guide.view?.voice).toBe('foton');
    act(() => play.guide.view!.onGo!());
    expect(play.guide.view?.text).toBe(getBuilds('foton')[0].steps[0].text);
    expect(play.guide.view?.steps).toEqual({ done: 0, of: 4 });
  });

  it('una propuesta que nadie toma se va sola', () => {
    knownSkills.add(CALM);
    SKILLS.forEach(({ id }) => knownSkills.add(id));
    const play = start({ blocks: [base] });
    play.wait(GUIDE_TIMES.idle * 3 + 3000);
    expect(play.guide.view?.onGo).toBeDefined();
    play.wait(GUIDE_TIMES.offer * 2);
    expect(play.guide.view?.onGo).toBeUndefined();
    // Con la tableta sola en la mesa, calla
    play.wait(400_000);
    let offers = 0;
    for (let i = 0; i < 20; i++) { play.wait(10_000); if (play.guide.view) offers++; }
    expect(offers).toBe(0);
  });

  it('construye con él: señala el color, la pieza y el lugar, y celebra al terminar', () => {
    knownSkills.add(CALM);
    const play = start();
    const build = getBuilds('foton')[2];
    act(() => play.guide.startBuild(build, 'foton'));
    expect(play.guide.view?.cue?.at).toContain('data-color="aton"');
    play.set({ colorId: 'aton' });
    expect(play.guide.view?.cue).toMatchObject({ gesture: 'drag', to: 'spot' });
    play.set({ holding: 'block_2x2' });
    expect(play.guide.view?.cue).toEqual({ gesture: 'tap', at: 'spot' });
    let table: BlockInstance[] = [];
    build.steps.forEach((step, i) => {
      expect(play.guide.ghost?.blockDefinitionId).toBe(step.piece);
      expect(play.guide.reserved).toHaveLength(build.steps.length - i);
      // Con otro color también vale
      table = [...table, place(play.guide.ghost!, { colorId: 'magne' })];
      play.set({ blocks: table, holding: null });
    });
    expect(play.guide.party).toBe(true);
    expect(play.guide.ghost).toBeNull();
    expect(play.guide.view?.text).toBe(build.end);
    play.wait(60_000);
    expect(play.guide.active && play.guide.view?.text === build.end).toBe(false);
  });

  it('si tapa el lugar que faltaba, su idea va primero', () => {
    knownSkills.add(CALM);
    const play = start();
    const build = getBuilds('hydro')[0];
    act(() => play.guide.startBuild(build, 'hydro'));
    const first = play.guide.ghost!;
    // Antes de empezar, busca otro lugar
    play.set({ blocks: [place(first, { blockDefinitionId: 'orbi_rampa_2x2' })] });
    const second = play.guide.ghost!;
    expect([second.x, second.y]).not.toEqual([first.x, first.y]);
    const table = [place(second)];
    play.set({ blocks: table });
    const next = play.guide.ghost!;
    play.set({ blocks: [...table, place(next, { blockDefinitionId: 'orbi_rampa_2x2' })] });
    expect(play.guide.ghost).toBeNull();
    expect(play.guide.view?.text).toContain('Tu idea también');
  });

  it('cuenta lo nuevo de la mesa, no lo que ya estaba', () => {
    knownSkills.add(CALM);
    const play = start({ blocks: [base, place(base, { x: 50 }), place(base, { x: 60 })] });
    act(() => play.guide.startNumbers());
    expect(play.guide.view?.steps).toEqual({ done: 0, of: 3 });
    const more = [1, 2, 3].map(i => place(base, { y: 44 + i * 3 }));
    play.set({ blocks: [base, ...more.slice(0, 2)] });
    expect(play.guide.view?.count).toBe(2);
    play.set({ blocks: [base, ...more] });
    expect(play.guide.party).toBe(true);
    // La siguiente vez toca con dibujos, y después algo para armar
    act(() => play.guide.startNumbers());
    expect(play.guide.quiz).toBe('numbers');
  });

  it('lo que hay que descubrir se muestra solo si le cuesta', () => {
    knownSkills.add(CALM);
    // Ya hizo «tres», una pregunta y las mitades: toca buscar el rojo
    ['guia/three', 'suma/0', 'guia/halves'].forEach(id => doneTogether.add(id));
    const play = start();
    act(() => play.guide.startNumbers());
    expect(play.guide.view?.text).toContain('color rojo');
    expect([play.guide.view?.cue, play.guide.view?.picture]).toEqual([null, undefined]);
    play.wait(GUIDE_TIMES.again * 2 + 3000);
    expect(play.guide.view?.cue?.at).toContain('data-color="kinetrix"');
    expect(play.guide.view?.picture).toBeDefined();
  });

  it('paseando o con una ventana abierta, la guía de la mesa espera', () => {
    knownSkills.add(CALM);
    const play = start();
    act(() => play.guide.startBuild(getBuilds('foton')[0], 'foton'));
    play.set({ playing: 'walk' });
    expect([play.guide.view, play.guide.ghost]).toEqual([null, null]);
    play.set({ playing: null });
    expect(play.guide.ghost).not.toBeNull();
  });

  it('un adulto puede pedir que enseñe de nuevo, o que solo hable si le preguntan', () => {
    knownSkills.add('piece');
    render(<AdultsView onBack={() => {}} />);
    fireEvent.click(screen.getByText('Enseñar a jugar desde el principio'));
    expect(knownSkills.read().size).toBe(0);
    fireEvent.click(screen.getByRole('switch', { name: 'ENERGY enseña y propone' }));
    cleanup();
    const play = start({ blocks: [base] });
    play.wait(120_000);
    expect(play.guide.view).toBeNull();
    act(() => play.guide.help());
    expect(play.guide.view?.text).toBe(FIRST_STEPS[0].text);
    // Otra vez es «lo siguiente»
    act(() => play.guide.help());
    expect(play.guide.view?.text).toBe(FIRST_STEPS[1].text);
  });

  it('la voz que guía es una sola en todos los mundos', () => expect(GUIDE).toBe('guia'));
  it('las frases de cada construcción se nombran por su lugar', () => {
    const { invite, steps, end } = getBuildLines(getBuilds('kinetrix')[0]);
    expect([invite.key, steps[1].key, end.key]).toEqual(['car-invite', 'car-2', 'car-end']);
  });
});
