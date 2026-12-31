/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Una pregunta, dos o tres dibujos grandes. Si no era, ese dibujo se aparta y se puede probar con
 * otro: no hay errores que cuenten. Al acertar se oye por qué, y otra pregunta solo si se quiere.
 */

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Volume2, X } from 'lucide-react';
import { BuildThumbnail } from '../../components/BuildThumbnail';
import { getColorById } from '../../data/colorCatalog';
import { soundManager } from '../../shared/audio/SoundManager';
import { Line } from '../heroTalk/lessons';
import { PortalWorld } from '../multiverse/worlds';
import { SpeakerFace } from './GuidePanel';
import { ALMOST, GUIDE } from './guideLines';
import { Card, makeNumberQuestion, Shape } from './maths';
import { getQuestionLines, getQuestions, PictureOption } from './questions';
import { doneTogether } from './skills';
import { Narrator } from './useNarrator';

export type QuizKind = 'energy' | 'numbers';

interface QuizProps {
  world: PortalWorld;
  kind: QuizKind;
  narrator: Narrator;
  onClose: () => void;
}

interface Asked { id: string; voice: string; ask: Line; answer: Line; picture?: ReactNode; cards: { face: ReactNode; label: string }[]; right: number }

const SHAPE_PATHS: Record<Shape, ReactNode> = {
  círculo: <circle cx="50" cy="50" r="38" />,
  triángulo: <path d="M50 12 90 84H10z" />,
  cuadrado: <rect x="15" y="15" width="70" height="70" />,
  rectángulo: <rect x="5" y="29" width="90" height="42" />
};
const COLOR_NAMES: Record<string, string> = {
  foton: 'Amarillo', hydro: 'Azul', aero: 'Celeste', termo: 'Naranjo', magne: 'Rosado', aton: 'Verde', kinetrix: 'Rojo', h2nova: 'Turquesa', quantum: 'Morado'
};
const SHAPE_COLORS: Record<Shape, string> = { círculo: '#FF6A00', triángulo: '#8B5CFF', cuadrado: '#168BFF', rectángulo: '#22C55E' };

/** El número con sus puntitos, para contarlos si todavía no se conoce la cifra. */
function NumberFace({ n }: { n: number }) {
  return (
    <span className="flex flex-col items-center gap-1">
      <span className="font-display font-black text-6xl leading-none text-indigo-900">{n}</span>
      <span className="flex flex-wrap justify-center gap-1 max-w-[5.2rem]">{Array.from({ length: n }, (_, i) => <span key={i} className="size-2.5 rounded-full bg-amber-500" />)}</span>
    </span>
  );
}

/** Bloques de frente y todos a la misma escala: así se compara cuál es más alta y dónde hay más. */
function Bricks({ hex, spots, apart }: { hex: string; spots: [number, number][]; apart?: boolean }) {
  return (
    <svg viewBox="0 0 120 140" className="h-[clamp(5.5rem,25vh,10rem)] w-full" aria-hidden>
      {spots.map(([side, row]) => {
        const [x, y] = [60 + side * 27 - 22, 112 - row * (apart ? 26 : 22)];
        return (
          <g key={`${side}-${row}`} fill={hex} stroke="#1e1b4b" strokeWidth="2.4" strokeLinejoin="round">
            <rect x={x + 6} y={y - 5} width="11" height="7" rx="1.5" /><rect x={x + 27} y={y - 5} width="11" height="7" rx="1.5" />
            <rect x={x} y={y} width="44" height={apart ? 17 : 22} rx="2" />
          </g>
        );
      })}
    </svg>
  );
}

function toFace(card: Card): { face: ReactNode; label: string } {
  switch (card.kind) {
    case 'number': return { face: <NumberFace n={card.n} />, label: String(card.n) };
    case 'tower': return { face: <Bricks hex={getColorById(card.colorId).hex} spots={Array.from({ length: card.floors }, (_, i) => [0, i])} />, label: `Torre de ${card.floors}` };
    case 'group': return { face: <Bricks hex={getColorById(card.colorId).hex} spots={Array.from({ length: card.n }, (_, i) => [i % 2 ? 1 : -1, Math.floor(i / 2)])} apart />, label: `Grupo de ${card.n}` };
    case 'color': {
      const color = getColorById(card.colorId);
      return { face: <span className="size-20 rounded-3xl border-4 border-slate-200" style={{ backgroundColor: color.hex }} />, label: COLOR_NAMES[card.colorId] };
    }
    case 'shape': return { face: <svg viewBox="0 0 100 100" className="size-24" fill={SHAPE_COLORS[card.shape]} aria-hidden>{SHAPE_PATHS[card.shape]}</svg>, label: card.shape };
  }
}

const shuffle = <T,>(list: readonly T[]): T[] => list.map(each => ({ each, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ each }) => each);

const SOLVED = 'suma/';
const countSolved = () => [...doneTogether.read()].filter(id => id.startsWith(SOLVED)).length;

/** La siguiente: de la energía, las que faltan primero; de números, una nueva cada vez. */
function pickQuestion(world: PortalWorld, kind: QuizKind, turn: number, before: number): Asked {
  const done = doneTogether.read();
  if (kind === 'energy') {
    const all = getQuestions(world.id);
    const fresh = all.filter(({ id }) => !done.has(`${world.id}/${id}`));
    const question = fresh.length > 0 ? fresh[0] : all[turn % all.length];
    const lines = getQuestionLines(question);
    const cards = shuffle<PictureOption>(question.options);
    return {
      id: `${world.id}/${question.id}`, voice: world.id, ask: lines.ask, answer: lines.answer, right: cards.indexOf(question.options[0]),
      cards: cards.map(({ picture, label }) => ({ label, face: <span className="text-[clamp(3rem,13vh,5.2rem)] max-sm:text-[3.4rem] leading-none" aria-hidden="true">{picture}</span> }))
    };
  }
  const solved = countSolved();
  const question = makeNumberQuestion(before + turn, solved);
  return {
    id: `${SOLVED}${Math.min(solved, 40)}`, voice: GUIDE, ask: question.ask, answer: question.answer, right: question.right, cards: question.cards.map(toFace),
    picture: question.picture && <BuildThumbnail blocks={question.picture} backgroundColor="#eaf6ff" />
  };
}

export function Quiz({ world, kind, narrator, onClose }: QuizProps) {
  const [turn, setTurn] = useState(0);
  const [before] = useState(countSolved);
  const asked = useMemo(() => pickQuestion(world, kind, turn, before), [world, kind, turn, before]);
  const [wrong, setWrong] = useState<readonly number[]>([]);
  const [solved, setSolved] = useState(false);
  const { tell, hush, speaking } = narrator;
  const misses = useRef(0);
  const isLastOfWorld = kind === 'energy' && turn >= getQuestions(world.id).length - 1;

  const ask = useCallback(() => tell([{ voice: asked.voice, line: solved ? asked.answer : asked.ask }]), [tell, asked, solved]);
  useEffect(() => { tell([{ voice: asked.voice, line: asked.ask }]); }, [asked, tell]);
  useEffect(() => hush, [hush]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' && event.key !== 'Enter' && event.key !== ' ') event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const choose = (i: number) => {
    if (solved) return ask();
    if (i === asked.right) {
      soundManager.playCelebration();
      doneTogether.add(asked.id);
      setSolved(true);
      tell([{ voice: asked.voice, line: asked.answer }]);
      return;
    }
    soundManager.playGiggle();
    setWrong([...wrong, i]);
    tell([{ voice: GUIDE, line: ALMOST[misses.current++ % ALMOST.length] }]);
  };

  const goOn = () => {
    soundManager.playPick();
    setWrong([]);
    setSolved(false);
    setTurn(turn + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/35 p-3 select-none">
      <section role="dialog" aria-modal="true" aria-label="Pregunta" className="orbi-talk relative w-full max-w-2xl max-h-full rounded-[2rem] border-4 bg-white/95 p-3 shadow-2xl flex flex-col gap-2.5" style={{ borderColor: kind === 'energy' ? world.hex : '#FBBF24' }}>
        <button type="button" aria-label={`${solved ? asked.answer.text : asked.ask.text} Tocar para escuchar otra vez`} onClick={ask} className="flex items-center gap-3 pr-12 text-left cursor-pointer active:scale-[0.98] transition-transform">
          <span className={speaking ? 'orbi-speaking' : ''}><SpeakerFace voice={asked.voice} /></span>
          <span aria-live="polite" className="font-display font-black text-lg sm:text-xl leading-tight text-indigo-950">{solved ? asked.answer.text : asked.ask.text}</span>
          <Volume2 size={24} className="shrink-0 text-violet-600" aria-hidden />
        </button>
        <button type="button" aria-label="Cerrar" onClick={() => { soundManager.playPick(); onClose(); }} className="absolute -top-3 -right-2 size-16 rounded-full border-4 border-white bg-rose-500 text-white shadow-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform">
          <X size={32} strokeWidth={4} aria-hidden />
        </button>
        <div className="flex flex-col items-center gap-2.5 [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:justify-center">
          {asked.picture && <div className="w-full max-w-[min(20rem,38vh)] [@media(max-height:480px)]:max-w-[30%]">{asked.picture}</div>}
          <div className="flex w-full justify-center gap-3">
            {asked.cards.map(({ face, label }, i) => {
              const [isOut, isRight] = [wrong.includes(i), solved && i === asked.right];
              return (
                <button
                  key={`${turn}-${label}-${i}`}
                  type="button"
                  aria-label={label}
                  disabled={isOut || (solved && !isRight)}
                  onClick={() => choose(i)}
                  className={`min-w-0 flex-1 max-w-48 min-h-[clamp(6.5rem,28vh,11rem)] rounded-3xl border-[6px] bg-white p-2 shadow-lg flex flex-col items-center justify-center gap-2 cursor-pointer transition-[transform,opacity] active:scale-95 ${isRight ? 'border-emerald-500 scale-105 orbi-guide-right' : isOut ? 'border-slate-200 opacity-30 scale-90' : solved ? 'border-slate-200 opacity-40' : 'border-sky-300'}`}
                >
                  {face}
                  {kind === 'energy' && <span className="font-display font-black text-xs sm:text-base leading-none text-indigo-950 text-center">{label}</span>}
                </button>
              );
            })}
          </div>
        </div>
        {/* Siempre en su sitio, para que la ventana no salte al acertar */}
        <div className="flex h-16 shrink-0 items-center justify-center">
          {solved && !isLastOfWorld && (
            <button type="button" aria-label="Otra pregunta" onClick={goOn} className="h-16 pl-7 pr-5 rounded-full border-4 border-white bg-emerald-500 text-white shadow-xl font-display font-black text-xl flex items-center gap-2 cursor-pointer active:scale-95 transition-transform">
              Otra <ArrowRight size={32} strokeWidth={4} aria-hidden />
            </button>
          )}
          {solved && isLastOfWorld && (
            <button type="button" aria-label="A construir" onClick={() => { soundManager.playSnap(); onClose(); }} className="h-16 px-7 rounded-full border-4 border-white bg-emerald-500 text-white shadow-xl font-display font-black text-xl cursor-pointer active:scale-95 transition-transform">¡A construir!</button>
          )}
        </div>
      </section>
    </div>
  );
}
