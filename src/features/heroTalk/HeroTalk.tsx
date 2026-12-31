/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Las ventanas donde un héroe cuenta su energía. La voz y el dibujo van primero: casi nadie lee
 * a los cuatro años. Nada avanza solo y se puede cerrar cuando se quiera.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Hammer, Volume2, X } from 'lucide-react';
import { BuildThumbnail } from '../../components/BuildThumbnail';
import { soundManager } from '../../shared/audio/SoundManager';
import { WORLD_ICONS } from '../multiverse/worldIcons';
import { PortalWorld } from '../multiverse/worlds';
import { prepareVoices, say, stopTalking, useCanSpeak } from './heroVoice';
import { LessonPicture } from './LessonPicture';
import { getPageSpeech, Lesson } from './lessons';

interface HeroTalkProps {
  world: Pick<PortalWorld, 'id' | 'hex' | 'textColor'>;
  lesson: Lesson;
  onClose: () => void;
  /** Empieza la idea de la última ventana, paso a paso. */
  onBuild?: () => void;
  /** Qué ventana se ve: el héroe acompaña con sus gestos. */
  onPage?: (page: number) => void;
}

const ROUND = 'shrink-0 size-16 rounded-full border-4 border-white shadow-xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer';

export function HeroTalk({ world, lesson, onClose, onBuild, onPage }: HeroTalkProps) {
  const [index, setIndex] = useState(0);
  const [showMore, setShowMore] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const canSpeak = useCanSpeak(world.id);
  const page = lesson.pages[index];
  const isLast = index === lesson.pages.length - 1;
  const Icon = WORLD_ICONS[world.id];

  const tell = useCallback(() => {
    void say(world.id, { key: `p${index + 1}`, text: getPageSpeech(page) }, setSpeaking);
  }, [world.id, index, page]);

  useEffect(() => prepareVoices(world.id, lesson.pages.map((each, i) => ({ key: `p${i + 1}`, text: getPageSpeech(each) }))), [world.id, lesson]);
  useEffect(() => onPage?.(index), [index, onPage]);

  useEffect(() => {
    if (canSpeak) tell();
    return () => { stopTalking(); setSpeaking(false); };
  }, [tell, canSpeak]);

  useEffect(() => nextRef.current?.focus({ preventScroll: true }), [index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      // Las flechas y «Suprimir» del taller no deben tocar la creación mientras el héroe habla
      if (event.key !== 'Tab' && event.key !== 'Enter' && event.key !== ' ') event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const goTo = (to: number) => {
    soundManager.playPick();
    setShowMore(false);
    setIndex(to);
  };

  return (
    <div className="orbi-talk-stage absolute inset-0 z-40 flex items-end justify-center p-3 select-none">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`${lesson.hero} cuenta su energía`}
        className="orbi-talk relative w-full max-w-lg rounded-[2rem] border-4 bg-white/95 shadow-2xl"
        style={{ borderColor: world.hex, boxShadow: `0 0 0 5px ${world.hex}55, 0 18px 50px #0006` }}
      >
        <header className="flex items-center gap-2 rounded-t-[1.6rem] py-1.5 pl-4 pr-16" style={{ backgroundColor: world.hex, color: world.textColor }}>
          <Icon size={26} strokeWidth={3} aria-hidden />
          <h2 className="font-display font-black text-xl leading-tight">{page.title}</h2>
        </header>
        <button type="button" aria-label="Cerrar" onClick={() => { soundManager.playPick(); onClose(); }} className={`${ROUND} absolute -top-5 -right-2 bg-rose-500 text-white`}>
          <X size={32} strokeWidth={4} aria-hidden />
        </button>

        <div className="orbi-talk-body px-4 pt-2">
          {showMore ? (
            <p className="py-2 text-base font-semibold leading-snug text-indigo-950">
              <strong className="block font-display font-black">Para leer con un adulto</strong>{lesson.more}
            </p>
          ) : (
            <>
              <div className="orbi-talk-picture mx-auto flex items-center justify-center rounded-2xl bg-sky-50 overflow-hidden">
                {typeof page.picture === 'string'
                  ? <LessonPicture name={page.picture} />
                  : <div className="h-full aspect-[4/3]"><BuildThumbnail blocks={page.picture} backgroundColor="#eaf6ff" /></div>}
              </div>
              <p aria-live="polite" className="py-2 text-center text-lg font-bold leading-snug text-indigo-950">{page.text}</p>
            </>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 px-3 pb-3">
          {index > 0
            ? <button type="button" aria-label="Volver" onClick={() => goTo(index - 1)} className={`${ROUND} bg-slate-200 text-indigo-900`}><ArrowLeft size={30} strokeWidth={4} aria-hidden /></button>
            : <button type="button" aria-label="Saber más, con un adulto" aria-pressed={showMore} onClick={() => { soundManager.playPick(); stopTalking(); setShowMore(!showMore); }} className={`${ROUND} bg-slate-200 text-indigo-900`}><BookOpen size={26} strokeWidth={3} aria-hidden /></button>}
          <div className="flex flex-col items-center gap-1.5">
            {canSpeak && (
              <button type="button" aria-label="Escuchar otra vez" onClick={() => { setShowMore(false); tell(); }} className={`h-12 px-5 rounded-full border-4 border-white shadow-lg bg-violet-600 text-white flex items-center active:scale-90 transition-transform cursor-pointer ${speaking ? 'orbi-speaking' : ''}`}>
                <Volume2 size={26} strokeWidth={3} aria-hidden />
              </button>
            )}
            <span className="flex gap-1.5" role="img" aria-label={`Ventana ${index + 1} de ${lesson.pages.length}`}>
              {lesson.pages.map((_, i) => <span key={i} className={`size-3 rounded-full ${i === index ? 'bg-violet-600' : 'bg-slate-300'}`} />)}
            </span>
          </div>
          <button
            ref={nextRef}
            type="button"
            aria-label={isLast ? '¡A construir!' : 'Seguir'}
            onClick={() => { if (isLast) { soundManager.playSnap(); (onBuild ?? onClose)(); } else goTo(index + 1); }}
            className={`${ROUND} bg-emerald-500 text-white`}
          >
            {isLast ? <Hammer size={28} strokeWidth={3} aria-hidden /> : <ArrowRight size={32} strokeWidth={4} aria-hidden />}
          </button>
        </footer>
      </section>
    </div>
  );
}
