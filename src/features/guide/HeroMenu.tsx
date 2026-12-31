/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * «¿Qué hacemos juntos?»: seis dibujos grandes para elegir. Tres cosas para construir, contar,
 * preguntas y lo que el héroe cuenta de su energía.
 */

import { ReactNode, useEffect } from 'react';
import { Star, X } from 'lucide-react';
import { soundManager } from '../../shared/audio/SoundManager';
import { LessonPicture } from '../heroTalk/LessonPicture';
import { Lesson } from '../heroTalk/lessons';
import { WORLD_ICONS } from '../multiverse/worldIcons';
import { PortalWorld } from '../multiverse/worlds';
import { getBuildPhoto, getBuilds, TogetherBuild } from './builds';

interface HeroMenuProps {
  world: PortalWorld;
  lesson: Lesson;
  /** Lo que ya hicieron juntos lleva una estrella. */
  done: ReadonlySet<string>;
  onBuild: (build: TogetherBuild) => void;
  onNumbers: () => void;
  onQuiz: () => void;
  onLesson: () => void;
  onClose: () => void;
}

const CARD = 'relative rounded-3xl border-4 bg-white p-1.5 shadow-lg flex flex-col items-center justify-between gap-1 cursor-pointer active:scale-95 transition-transform';

export function HeroMenu({ world, lesson, done, onBuild, onNumbers, onQuiz, onLesson, onClose }: HeroMenuProps) {
  const Icon = WORLD_ICONS[world.id];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' && event.key !== 'Enter' && event.key !== ' ') event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const choose = (go: () => void) => () => { soundManager.playPick(); go(); };
  const card = (name: string, picture: ReactNode, border: string, go: () => void) => (
    <button key={name} type="button" onClick={choose(go)} className={`${CARD} ${border}`}>
      <span className="flex w-full flex-1 min-h-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-50">{picture}</span>
      <span className="font-display font-black leading-none text-indigo-950 text-center text-sm sm:text-base py-0.5">{name}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/35 p-3 select-none">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`¿Qué hacemos con ${lesson.hero}?`}
        className="orbi-talk relative w-full max-w-2xl max-h-full rounded-[2rem] border-4 bg-white/95 p-3 pt-2 shadow-2xl flex flex-col"
        style={{ borderColor: world.hex }}
      >
        <header className="flex items-center gap-2 pb-2 pr-12 text-indigo-950">
          <span className="size-12 shrink-0 rounded-full flex items-center justify-center" style={{ backgroundColor: world.hex, color: world.textColor }}><Icon size={28} strokeWidth={3} aria-hidden /></span>
          <h2 className="font-display font-black text-xl leading-tight">¿Qué hacemos juntos?</h2>
        </header>
        <button type="button" aria-label="Cerrar" onClick={choose(onClose)} className="absolute -top-3 -right-2 size-16 rounded-full border-4 border-white bg-rose-500 text-white shadow-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform">
          <X size={32} strokeWidth={4} aria-hidden />
        </button>
        <div className="grid grid-cols-3 gap-2.5 min-h-0 auto-rows-[clamp(6.5rem,27vh,12rem)] portrait:max-sm:grid-cols-2">
          {getBuilds(world.id).map(build => (
            <button key={build.id} type="button" onClick={choose(() => onBuild(build))} className={`${CARD} border-emerald-400`}>
              <span className="flex w-full flex-1 min-h-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-50"><img src={getBuildPhoto(build)} alt="" draggable={false} width={320} height={240} className="h-full w-full object-contain" /></span>
              <span className="font-display font-black leading-none text-indigo-950 text-center text-sm sm:text-base py-0.5">{build.name}</span>
              {done.has(`${world.id}/${build.id}`) && <Star size={30} fill="#FFC21A" className="absolute -top-2 -left-2 text-amber-600" role="img" aria-label="Ya la hicimos" />}
            </button>
          ))}
          {card('Contar', (
            <span className="flex items-end gap-1 font-display font-black leading-none" aria-hidden="true">
              <span className="text-[clamp(1.5rem,6vh,2.4rem)] text-rose-500">1</span><span className="text-[clamp(2rem,8vh,3.1rem)] text-sky-500">2</span><span className="text-[clamp(2.5rem,10vh,3.8rem)] text-amber-500">3</span>
            </span>
          ), 'border-amber-400', onNumbers)}
          {card('Preguntas', <span className="text-[clamp(2.6rem,11vh,4rem)] leading-none" aria-hidden="true">🤔</span>, 'border-fuchsia-400', onQuiz)}
          {card(`Conoce a ${lesson.hero}`, typeof lesson.pages[0].picture === 'string' ? <LessonPicture name={lesson.pages[0].picture} /> : <Icon size={60} aria-hidden />, 'border-violet-400', onLesson)}
        </div>
      </section>
    </div>
  );
}
