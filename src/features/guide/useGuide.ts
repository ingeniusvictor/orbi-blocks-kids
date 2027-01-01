/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Quien acompaña al niño: enseña a jugar, construye con él pieza por pieza, cuenta y propone. Nunca
 * frena: todo lo demás se puede seguir tocando, y hacerlo de otra manera también sirve. Si no le
 * hacen caso, se calla y deja jugar.
 */

import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundManager } from '../../shared/audio/SoundManager';
import { BlockInstance } from '../../types';
import { prepareVoices } from '../heroTalk/heroVoice';
import { Line } from '../heroTalk/lessons';
import { lightWorld } from '../missions/missionProgress';
import { getMission, getMissionProgress } from '../missions/missions';
import { getBuildLines, getBuildPhoto, getBuilds, NUMBER_BUILDS, toBlocks, TogetherBuild } from './builds';
import { canGo, findRoom, followBuild, Ground, moveBy, ViewCenter } from './followBuild';
import { canPoint } from './GuideHand';
import { getColorLine, GO_ON, GUIDE, MENU_LINE, NO_ROOM, NUMBERS_OFFER, QUIZ_OFFER } from './guideLines';
import { getCountLine, getTableLines, MOST_COUNTED, TABLE_GAMES, TableGame } from './maths';
import { QuizKind } from './Quiz';
import { CALM, Cue, doneTogether, FIRST_STEPS, getColorButton, getPieceButton, getSkillLine, isGuideQuiet, knownSkills, PlayView, Skill, SKILLS, TIPS } from './skills';
import { Said, useNarrator } from './useNarrator';

/** En `false`, el juego queda como antes: sin mano, propuestas ni preguntas. */
export const GUIDE_ENABLED = true;

/** Cuánto pasa entre una cosa y otra, en milisegundos. */
export const GUIDE_TIMES = {
  /** Al llegar a un mundo, antes de empezar a enseñar. */
  first: 1800,
  /** Entre un consejo o una propuesta y lo siguiente. */
  calm: 38_000,
  /** Sin tocar nada antes de hablarle: mientras construye no se interrumpe. */
  idle: 5000,
  /** Lo mismo, en los primeros pasos y con algo en la mano. */
  soon: 2200,
  /** Sin avanzar, antes de volver a decirlo. */
  again: 13_000,
  /** Lo que espera una propuesta o un consejo que nadie toma. */
  offer: 20_000
};
/** Veces que repite algo que nadie hace, antes de dejar jugar. */
const MOST_REPEATS = 2;
/** Veces que vuelve más tarde a lo mismo. Después se da por visto. */
const MOST_ROUNDS = 3;
/** Propuestas seguidas sin que nadie toque nada: después calla hasta que vuelvan a jugar. */
const MOST_ALONE = 3;

type Activity =
  | { kind: 'skill'; skill: Skill; before: PlayView; said: Said }
  | { kind: 'build'; build: TogetherBuild; voice: string; id: string; pieces: BlockInstance[]; placed: (string | null)[]; next: number; finished: boolean; said: Said }
  | { kind: 'table'; game: TableGame; old: ReadonlySet<string>; count: number; finished: boolean; needsHelp: boolean; said: Said }
  | { kind: 'offer'; go: () => void; picture?: string; said: Said }
  | { kind: 'word'; said: Said };

export interface GuideView {
  voice: string;
  text: string;
  speaking: boolean;
  cue: Cue | null;
  picture?: string | BlockInstance[];
  steps?: { done: number; of: number };
  count?: number;
  /** La pieza que toca, para tomarla desde el panel. */
  piece?: { definitionId: string; colorId: string };
  onGo?: () => void;
}

interface GuideRequest {
  /** Mundo del héroe. Sin él no hay guía. */
  worldId: string | undefined;
  now: PlayView;
  ground: Ground;
  /** Casilla al centro de la vista. */
  viewCenter: RefObject<ViewCenter | null>;
  /** Con la bandeja y los colores del Pequeño constructor a la vista. */
  isLittle: boolean;
  /** Hay otra cosa ocurriendo: se llega al mundo, el héroe da su lección o hay una ventana abierta. */
  busy: boolean;
  /** Alguien más está hablando. */
  othersTalk: boolean;
}

export interface Guide {
  view: GuideView | null;
  /** Dónde va la pieza que toca. */
  ghost: BlockInstance | null;
  /** Lo que falta por poner: lo demás se acomoda alrededor. */
  reserved: readonly BlockInstance[];
  /** Todo lo que se está armando, puesto o no. */
  whole: readonly BlockInstance[];
  /** Punto de la mesa que señala la mano, si no hay una pieza que mostrar. */
  point: { x: number; y: number; z: number } | null;
  party: boolean;
  menu: boolean;
  quiz: QuizKind | null;
  /** Está enseñando o proponiendo algo: los demás esperan. */
  active: boolean;
  narrator: ReturnType<typeof useNarrator>;
  openMenu: () => void;
  closeWindows: () => void;
  startBuild: (build: TogetherBuild, voice: string) => void;
  startNumbers: () => void;
  startQuiz: (kind: QuizKind) => void;
  /** El héroe quiere proponer algo. */
  suggest: () => boolean;
  /** Botón «?»: enseña lo siguiente que no conoce. */
  help: () => void;
  again: () => void;
  close: () => void;
  endParty: () => void;
}

const NOTHING: readonly BlockInstance[] = [];
const isNumbers = (build: TogetherBuild) => NUMBER_BUILDS.includes(build);

export function useGuide({ worldId, now, ground, viewCenter, isLittle, busy, othersTalk }: GuideRequest): Guide {
  const [activity, setActivity] = useState<Activity | null>(null);
  const [menu, setMenu] = useState(false);
  const [quiz, setQuiz] = useState<QuizKind | null>(null);
  const [party, setParty] = useState(false);
  const narrator = useNarrator();
  const { tell, hush, isTalking } = narrator;
  const latest = useRef({ now, ground, busy, othersTalk, isLittle, worldId, activity, windowOpen: menu || !!quiz });
  latest.current = { now, ground, busy, othersTalk, isLittle, worldId, activity, windowOpen: menu || !!quiz };
  /** Momento desde el que se le puede hablar otra vez por iniciativa propia. */
  const freeAt = useRef(0);
  const touchedAt = useRef(0);
  const progressAt = useRef(0);
  const repeats = useRef(0);
  const suggested = useRef(0);
  const alone = useRef(0);
  const [isQuiet] = useState(isGuideQuiet);
  const metColors = useRef(new Set<string>());
  const rounds = useRef<Record<string, number>>({});

  const rest = useCallback((ms: number = GUIDE_TIMES.calm) => { freeAt.current = Date.now() + ms; }, []);
  const finish = useCallback((ms?: number) => {
    setActivity(null);
    rest(ms);
  }, [rest]);
  const speak = useCallback((sayings: Said[], then?: () => void) => {
    progressAt.current = Date.now();
    tell(sayings, () => { progressAt.current = Date.now(); then?.(); });
  }, [tell]);

  const close = useCallback(() => {
    const { activity: was } = latest.current;
    hush();
    if (was?.kind === 'skill') knownSkills.add(FIRST_STEPS.includes(was.skill) ? CALM : was.skill.id);
    finish();
  }, [finish, hush]);

  // Otro mundo, otra historia
  useEffect(() => {
    freeAt.current = Date.now() + GUIDE_TIMES.first;
    touchedAt.current = 0;
    return () => {
      hush();
      setActivity(null);
      setMenu(false);
      setQuiz(null);
      setParty(false);
    };
  }, [worldId, hush]);

  /* ——— Enseñar a jugar ——— */

  const teach = useCallback((skill: Skill, before: Said[] = []) => {
    const said = { voice: GUIDE, line: getSkillLine(skill) };
    repeats.current = 0;
    setActivity({ kind: 'skill', skill, before: latest.current.now, said });
    speak([...before, said]);
  }, [speak]);

  const getNextStep = useCallback((): Skill | undefined => {
    const known = knownSkills.read();
    return known.has(CALM) ? undefined : FIRST_STEPS.find(skill => !known.has(skill.id));
  }, []);

  const learned = useCallback((skill: Skill) => {
    knownSkills.add(skill.id);
    const isStep = FIRST_STEPS.includes(skill);
    const next = isStep ? getNextStep() : undefined;
    const color = skill.id === 'color' ? latest.current.now.colorId : null;
    const line = color && getColorLine(color);
    if (color) metColors.current.add(color);
    if (next && !next.isUseful && !isQuiet) return teach(next, line ? [{ voice: color!, line }] : []);
    // El último paso espera a que las manos estén libres
    hush();
    finish(next ? 1500 : 9000);
  }, [finish, getNextStep, hush, isQuiet, teach]);

  // Lo que se usa sin que nadie lo enseñe también queda aprendido
  useEffect(() => {
    if (!GUIDE_ENABLED) return;
    const notice = (event: Event, by: 'button' | 'control') => {
      const target = event.target instanceof Element ? event.target : null;
      const used = target && SKILLS.find(skill => skill[by] && target.closest(skill[by]));
      if (!used) return;
      const { activity: was } = latest.current;
      if (was?.kind === 'skill' && was.skill === used) learned(used);
      else knownSkills.add(used.id);
    };
    const onClick = (event: Event) => notice(event, 'button');
    const onPress = (event: Event) => notice(event, 'control');
    const onTouch = () => {
      touchedAt.current = Date.now();
      alone.current = 0;
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('pointerdown', onPress, true);
    // Arrastrar con calma también es estar jugando
    const touches = ['pointerdown', 'pointermove', 'pointerup'] as const;
    touches.forEach(type => window.addEventListener(type, onTouch, { capture: true, passive: true }));
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('pointerdown', onPress, true);
      touches.forEach(type => window.removeEventListener(type, onTouch, { capture: true }));
    };
  }, [learned]);

  /* ——— Construir juntos ——— */

  const startBuild = useCallback((build: TogetherBuild, voice: string) => {
    const { now: at, ground: place, worldId: world } = latest.current;
    setMenu(false);
    setQuiz(null);
    repeats.current = 0;
    const pieces = toBlocks(build);
    const room = findRoom(pieces, at.blocks, viewCenter.current ?? { x: place.columns / 2, y: place.rows / 2 }, place);
    if (!room) {
      const said = { voice: GUIDE, line: NO_ROOM };
      setActivity({ kind: 'word', said });
      return speak([said], () => finish());
    }
    const said = { voice, line: getBuildLines(build).steps[0] };
    prepareVoices(voice, getBuildLines(build).steps);
    setActivity({
      kind: 'build', build, voice, id: `${isNumbers(build) ? GUIDE : world}/${build.id}`, pieces: moveBy(pieces, room.x, room.y),
      placed: pieces.map(() => null), next: 0, finished: false, said
    });
    speak([said]);
  }, [finish, speak, viewCenter]);

  const startTable = useCallback((game: TableGame) => {
    setMenu(false);
    setQuiz(null);
    repeats.current = 0;
    const said = { voice: GUIDE, line: getTableLines(game).ask };
    setActivity({ kind: 'table', game, old: new Set(latest.current.now.blocks.map(block => block.instanceId)), count: 0, finished: false, needsHelp: !game.isSearch, said });
    speak([said]);
  }, [speak]);

  const startQuiz = useCallback((kind: QuizKind) => {
    setActivity(null);
    setMenu(false);
    setQuiz(kind);
  }, []);

  /** Lo que sigue de números: se alternan la mesa, los dibujos y lo que se arma con guía. */
  const startNumbers = useCallback(() => {
    const done = doneTogether.read();
    const turn = [...done].filter(id => id.startsWith(`${GUIDE}/`) || id.startsWith('suma/')).length;
    const game = TABLE_GAMES.find(({ id }) => !done.has(`${GUIDE}/${id}`)) ?? TABLE_GAMES[turn % TABLE_GAMES.length];
    const build = NUMBER_BUILDS.find(({ id }) => !done.has(`${GUIDE}/${id}`)) ?? NUMBER_BUILDS[turn % NUMBER_BUILDS.length];
    if (turn % 3 === 0) startTable(game);
    else if (turn % 3 === 1) startQuiz('numbers');
    else startBuild(build, GUIDE);
  }, [startBuild, startQuiz, startTable]);

  /* ——— Seguir lo que pasa en la mesa ——— */

  useEffect(() => {
    if (!activity) return;
    if (activity.kind === 'skill') {
      if (activity.skill.isDone?.(now, activity.before)) learned(activity.skill);
      return;
    }
    if (activity.kind === 'table') {
      if (activity.finished) return;
      const fresh = now.blocks.filter(block => !activity.old.has(block.instanceId));
      const count = Math.min(activity.game.goal, activity.game.count(fresh));
      if (count === activity.count) return;
      const finished = count >= activity.game.goal;
      const said = finished ? { voice: GUIDE, line: getTableLines(activity.game).end } : activity.said;
      const numbers = count > activity.count ? [{ voice: GUIDE, line: getCountLine(count) }] : [];
      setActivity({ ...activity, count, finished, said });
      repeats.current = 0;
      if (!finished) { if (numbers.length) speak(numbers); return; }
      doneTogether.add(`${GUIDE}/${activity.game.id}`);
      soundManager.playCelebration();
      setParty(true);
      speak([...(activity.game.goal > 1 ? numbers : []), said], () => finish());
      return;
    }
    if (activity.kind !== 'build' || activity.finished) return;
    const progress = followBuild(activity.pieces, activity.placed, now.blocks);
    const before = activity.placed.filter(Boolean).length;
    const done = progress.placed.filter(Boolean).length;
    const { build, voice } = activity;
    const lines = getBuildLines(build);
    if (progress.next === -1) {
      const said = { voice, line: lines.end };
      setActivity({ ...activity, ...progress, finished: true, said });
      doneTogether.add(activity.id);
      const mission = getMission(worldId);
      if (mission && getMissionProgress(mission, now.blocks) >= mission.goal) lightWorld(mission.id);
      soundManager.playCelebration();
      setParty(true);
      speak([{ voice: GUIDE, line: getCountLine(done) }, said], () => finish());
      return;
    }
    // Si taparon el lugar que faltaba, su idea va primero
    if (!canGo(progress.pieces[progress.next], now.blocks, ground)) {
      const room = done === 0 ? findRoom(progress.pieces, now.blocks, progress.pieces[0], ground) : null;
      if (room) return setActivity({ ...activity, pieces: moveBy(progress.pieces, room.x, room.y) });
      const said = { voice: GUIDE, line: GO_ON };
      setActivity({ kind: 'word', said });
      return speak([said], () => finish());
    }
    if (progress.next === activity.next && done === before && progress.pieces === activity.pieces) return;
    const said = { voice, line: lines.steps[progress.next] };
    setActivity({ ...activity, ...progress, said });
    repeats.current = 0;
    if (done !== before) speak([...(done > before && done <= MOST_COUNTED ? [{ voice: GUIDE, line: getCountLine(done) }] : []), said]);
  }, [activity, now, ground, worldId, learned, speak, finish]);

  /* ——— Presentar los colores ——— */

  const { colorId } = now;
  const lastColor = useRef(colorId);
  useEffect(() => {
    const was = lastColor.current;
    lastColor.current = colorId;
    if (!GUIDE_ENABLED || !colorId || colorId === was || metColors.current.has(colorId)) return;
    const line = getColorLine(colorId);
    const { activity: doing, busy: isBusy, isLittle: little, windowOpen, worldId: world } = latest.current;
    if (!line || isQuiet || !world || !little || isBusy || windowOpen || doing) return;
    metColors.current.add(colorId);
    const said = { voice: colorId, line };
    setActivity({ kind: 'word', said });
    speak([said], () => finish(Math.max(6000, freeAt.current - Date.now())));
  }, [colorId, finish, isQuiet, speak]);

  /* ——— Proponer ——— */

  const offer = useCallback((said: Said, go: () => void, picture?: string) => {
    repeats.current = MOST_REPEATS;
    setActivity({ kind: 'offer', said, go, picture });
    speak([said]);
  }, [speak]);

  /** Una idea distinta cada vez. Primero lo que todavía no han hecho juntos. */
  const suggest = useCallback((): boolean => {
    const { activity: doing, busy: isBusy, windowOpen, now: at, worldId: world, isLittle: little } = latest.current;
    if (!GUIDE_ENABLED || isQuiet || !world || doing || isBusy || windowOpen || at.playing || at.holding || at.holdingFigure || at.shelfOpen) return false;
    if (little && getNextStep()) return false;
    if (Date.now() < freeAt.current || alone.current >= MOST_ALONE) return false;
    alone.current++;
    const turn = suggested.current++;
    const done = doneTogether.read();
    if (turn % 4 === 1) offer({ voice: GUIDE, line: NUMBERS_OFFER }, startNumbers);
    else if (turn % 4 === 3) offer({ voice: world, line: QUIZ_OFFER }, () => startQuiz('energy'));
    else {
      const builds = getBuilds(world);
      const build = builds.find(({ id }) => !done.has(`${world}/${id}`)) ?? builds[(turn / 2) % builds.length];
      offer({ voice: world, line: getBuildLines(build).invite }, () => startBuild(build, world), getBuildPhoto(build));
    }
    return true;
  }, [getNextStep, isQuiet, offer, startBuild, startNumbers, startQuiz]);

  /* ——— El paso del tiempo ——— */

  const tipTurn = useRef(0);
  useEffect(() => {
    if (!GUIDE_ENABLED || !worldId) return;
    const beat = window.setInterval(() => {
      if (document.hidden) return;
      const { activity: doing, busy: isBusy, windowOpen, now: at, isLittle: little, othersTalk: others } = latest.current;
      const time = Date.now();
      if (isBusy || windowOpen || others || (at.playing && doing && doing.kind !== 'skill')) { freeAt.current = Math.max(freeAt.current, time + 1200); return; }
      if (doing) {
        // Se terminó de hablar hace rato y nada cambió
        if (doing.kind === 'word' || (doing.kind !== 'skill' && doing.kind !== 'offer' && doing.finished)) return;
        if (isTalking()) return;
        const quietFor = time - Math.max(progressAt.current, doing.kind === 'offer' ? 0 : touchedAt.current);
        const isGone = doing.kind === 'skill' && !canPoint(doing.skill.cue(at));
        if (isGone && quietFor > 2500) return finish(6000);
        if (doing.kind === 'offer') { if (quietFor > GUIDE_TIMES.offer) finish(); return; }
        if (quietFor < GUIDE_TIMES.again) return;
        if (repeats.current >= (doing.kind === 'skill' && !FIRST_STEPS.includes(doing.skill) ? 1 : MOST_REPEATS)) {
          // La mano se queda en lo que construyen juntos; un consejo se guarda para después
          if (doing.kind !== 'skill') return;
          const { id } = doing.skill;
          if ((rounds.current[id] = (rounds.current[id] ?? 0) + 1) >= MOST_ROUNDS) knownSkills.add(id);
          finish();
          return;
        }
        repeats.current++;
        if (doing.kind === 'table') setActivity({ ...doing, needsHelp: true });
        return speak([doing.said]);
      }
      if (isQuiet) return;
      const stillFor = time - touchedAt.current;
      const known = knownSkills.read();
      if (little && stillFor > GUIDE_TIMES.soon) {
        const urgent = TIPS.find(skill => skill.isUrgent && !known.has(skill.id) && skill.isUseful!(at));
        if (urgent) return teach(urgent);
      }
      if (time < freeAt.current || at.holdingFigure || at.shelfOpen) return;
      if (little) {
        const step = getNextStep();
        if (step) {
          if (stillFor > GUIDE_TIMES.soon && (step.isUseful?.(at) ?? !at.playing) && canPoint(step.cue(at))) teach(step);
          return;
        }
        if (stillFor < GUIDE_TIMES.idle) return;
        const tip = TIPS.find(skill => !known.has(skill.id) && skill.isUseful?.(at) && canPoint(skill.cue(at)));
        if (tip && tipTurn.current++ % 2 === 0) return teach(tip);
      }
      // Con las manos ocupadas o paseando, las ideas esperan
      if (stillFor > GUIDE_TIMES.idle * 3) suggest();
    }, 500);
    return () => window.clearInterval(beat);
  }, [worldId, finish, getNextStep, isQuiet, isTalking, speak, suggest, teach]);

  // Mientras hay una ventana o el héroe habla, la mano no señala nada
  useEffect(() => {
    if (busy && activity && activity.kind !== 'build' && activity.kind !== 'table') { hush(); setActivity(null); }
  }, [busy, activity, hush]);

  /* ——— Ventanas y botones ——— */

  const openMenu = useCallback(() => {
    const { worldId: world } = latest.current;
    if (!world) return;
    knownSkills.add('hero');
    setActivity(null);
    setMenu(true);
    speak([{ voice: world, line: MENU_LINE }]);
  }, [speak]);

  const closeWindows = useCallback(() => {
    hush();
    setMenu(false);
    setQuiz(null);
    rest();
  }, [hush, rest]);

  const helpTurn = useRef(0);
  const help = useCallback(() => {
    const { activity: doing, now: at } = latest.current;
    if (doing?.kind === 'build' || doing?.kind === 'table') { repeats.current = 0; return speak([doing.said]); }
    // Pedir otra vez es «ya lo vi»: se pasa a lo siguiente
    if (doing?.kind === 'skill') knownSkills.add(doing.skill.id);
    const known = knownSkills.read();
    const useful = SKILLS.filter(skill => (skill.isUseful?.(at) ?? true) && canPoint(skill.cue(at)));
    const skill = useful.find(each => !known.has(each.id)) ?? useful[helpTurn.current++ % Math.max(1, useful.length)];
    if (skill) teach(skill);
  }, [speak, teach]);

  const again = useCallback(() => {
    const doing = latest.current.activity;
    if (doing) speak([doing.said], doing.kind === 'word' || (doing.kind !== 'skill' && doing.kind !== 'offer' && doing.finished) ? () => finish() : undefined);
  }, [finish, speak]);

  /* ——— Lo que se ve ——— */

  const lastPlaced = useMemo(() => now.blocks.reduce<BlockInstance | null>((last, block) => (!last || (block.zIndex ?? 0) >= (last.zIndex ?? 0) ? block : last), null), [now.blocks]);

  const ghost = useMemo((): BlockInstance | null => {
    if (activity?.kind === 'build' && !activity.finished) return activity.pieces[activity.next];
    if (activity?.kind !== 'skill' || !activity.skill.stacks) return null;
    // Encima de lo último que puso, o de lo que tenga lugar arriba
    for (const under of [...now.blocks].sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0)).slice(0, 12)) {
      for (let z = (under.z || 0) + 1; z <= (under.z || 0) + 2; z++) {
        const piece: BlockInstance = { ...under, instanceId: 'guide-stack', blockDefinitionId: 'block_2x2', colorId: now.colorId ?? 'hydro', z, rotation: 0, rotationX: 0, rotationY: 0 };
        if (canGo(piece, now.blocks, ground)) return piece;
      }
    }
    return null;
  }, [activity, now.blocks, now.colorId, ground]);

  const reserved = useMemo(() => (activity?.kind === 'build' && !activity.finished ? activity.pieces.filter((_, i) => !activity.placed[i]) : NOTHING), [activity]);

  const whole = useMemo(() => (activity?.kind === 'build' ? activity.pieces : ghost ? [ghost] : NOTHING), [activity, ghost]);

  const point = useMemo(() => {
    if (activity?.kind !== 'skill' || !activity.skill.pointsAtLast || !lastPlaced) return null;
    return { x: lastPlaced.x + 1, y: lastPlaced.y + 1, z: (lastPlaced.z || 0) + 1 };
  }, [activity, lastPlaced]);

  // Paseando o manejando, lo que se construye espera en la mesa
  const isAway = busy || (!!now.playing && activity?.kind !== 'skill');
  const { said } = narrator;
  const view = useMemo((): GuideView | null => {
    if (!activity || isAway) return null;
    // El héroe de un color se presenta antes de seguir
    const { voice, line } = said?.line.key === 'color' ? said : activity.said;
    const base = { voice, text: line.text, speaking: narrator.speaking, cue: null };
    switch (activity.kind) {
      case 'word': return base;
      case 'offer': return { ...base, picture: activity.picture, onGo: () => { soundManager.playPick(); hush(); activity.go(); } };
      case 'skill': return { ...base, cue: activity.skill.cue(now) };
      case 'table': {
        const { game, count, finished, needsHelp } = activity;
        const cue: Cue | null = finished || now.holding || !needsHelp ? null : game.color && now.colorId !== game.color && count === 0
          ? { gesture: 'tap', at: getColorButton(game.color) }
          : game.piece && count === 0 ? { gesture: 'drag', at: getPieceButton(game.piece), to: 'spot' } : null;
        return { ...base, picture: needsHelp || finished ? game.picture : undefined, steps: { done: count, of: game.goal }, count, cue: isLittle ? cue : null };
      }
      case 'build': {
        const { build, next, finished, placed } = activity;
        const done = placed.filter(Boolean).length;
        const shown = { ...base, picture: getBuildPhoto(build), steps: { done, of: build.steps.length }, count: done };
        if (finished) return shown;
        const { piece, color } = build.steps[next];
        const cue: Cue = now.holding === piece ? { gesture: 'tap', at: 'spot' }
          : !isLittle ? { gesture: 'tap', at: '[data-guide="piece"]' }
          : now.colorId !== color ? { gesture: 'tap', at: getColorButton(color) }
          : { gesture: 'drag', at: getPieceButton(piece), to: 'spot' };
        return { ...shown, cue, piece: isLittle ? undefined : { definitionId: piece, colorId: color } };
      }
    }
  }, [activity, isAway, said, narrator.speaking, now, isLittle, hush]);

  return {
    view, reserved, whole, ghost: isAway ? null : ghost, point: isAway ? null : point, party, menu, quiz, active: !!activity || menu || !!quiz, narrator,
    openMenu, closeWindows, startBuild, startNumbers, startQuiz, suggest, help, again, close, endParty: useCallback(() => setParty(false), [])
  };
}
