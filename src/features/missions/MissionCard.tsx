/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La idea del mundo: un dibujo y un punto por cada paso. Se entiende sin leer y no tapa la mesa.
 */

import { useEffect, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import { BuildThumbnail } from '../../components/BuildThumbnail';
import { soundManager } from '../../shared/audio/SoundManager';
import { BlockInstance } from '../../types';
import { lightWorld } from './missionProgress';
import { getMissionProgress, Mission } from './missions';

const PARTY_MS = 3600;

interface MissionCardProps {
  mission: Mission;
  blocks: BlockInstance[];
  className?: string;
}

export function MissionCard({ mission, blocks, className = '' }: MissionCardProps) {
  const [open, setOpen] = useState(false);
  const [party, setParty] = useState(false);
  const progress = getMissionProgress(mission, blocks);
  const done = progress >= mission.goal;
  const before = useRef({ pieces: blocks.length, done });

  useEffect(() => {
    const { pieces, done: wasDone } = before.current;
    before.current = { pieces: blocks.length, done };
    if (!done || wasDone) return;
    lightWorld(mission.id);
    // Solo se celebra lo que se acaba de construir, no una creación que se abre ya terminada
    if (blocks.length !== pieces + 1) return;
    soundManager.playCelebration();
    setOpen(false);
    setParty(true);
  }, [blocks, done, mission.id]);

  useEffect(() => {
    if (!party) return;
    const timer = setTimeout(() => setParty(false), PARTY_MS);
    return () => clearTimeout(timer);
  }, [party]);

  const dots = (
    <span className="flex justify-center gap-1" aria-hidden="true">
      {Array.from({ length: mission.goal }, (_, i) => (
        <span key={i} className={`size-2.5 rounded-full border ${i < progress ? 'bg-emerald-500 border-emerald-600' : 'bg-slate-200 border-slate-300'}`} />
      ))}
    </span>
  );

  return (
    <>
      <button
        type="button"
        aria-label={`Idea: ${mission.title}. ${done ? '¡Lista!' : `Van ${progress} de ${mission.goal}`}`}
        aria-expanded={open}
        onClick={() => { soundManager.playPick(); setOpen(!open); }}
        className={`${className} z-20 w-24 p-1.5 rounded-2xl border-4 shadow-xl flex flex-col gap-1 cursor-pointer active:scale-95 transition-transform ${done ? 'bg-amber-100 border-amber-400' : 'bg-white border-white'}`}
      >
        <BuildThumbnail blocks={mission.example} backgroundColor="#eaf6ff" />
        {done ? <Star size={18} fill="#FFC21A" className="self-center text-amber-600" aria-hidden /> : dots}
      </button>

      {open && (
        <div role="dialog" aria-label={mission.title} className="absolute top-3 inset-x-0 z-30 mx-auto w-72 max-w-[calc(100%-1.5rem)] p-3 rounded-3xl bg-white border-4 border-amber-300 shadow-2xl flex flex-col gap-2">
          <BuildThumbnail blocks={mission.example} backgroundColor="#eaf6ff" />
          <p className="text-center font-display font-black text-lg leading-tight text-indigo-950">{mission.title}</p>
          {dots}
          <button
            type="button"
            aria-label="Cerrar idea"
            onClick={() => setOpen(false)}
            className="absolute -top-3 -right-3 size-14 rounded-full bg-rose-500 text-white border-4 border-white shadow-lg flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <X size={30} strokeWidth={4} aria-hidden />
          </button>
        </div>
      )}

      {party && (
        <div role="status" className="absolute inset-0 z-30 flex flex-col items-center justify-start pt-[14%] gap-1 pointer-events-none">
          <span className="orbi-core-lit block text-amber-500 drop-shadow-xl">
            <Star size={150} fill="#FFD83D" strokeWidth={1.2} aria-hidden />
          </span>
          <span className="px-6 py-2 rounded-full bg-white border-4 border-amber-300 shadow-xl font-display font-black text-2xl text-indigo-950">¡Lo lograste!</span>
        </div>
      )}
    </>
  );
}
