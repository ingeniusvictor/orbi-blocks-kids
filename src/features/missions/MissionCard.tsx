/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La idea del mundo: un dibujo y un punto por cada paso. Se entiende sin leer y no tapa la mesa.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Star, X } from 'lucide-react';
import { BuildThumbnail } from '../../components/BuildThumbnail';
import { Party } from '../../components/Party';
import { soundManager } from '../../shared/audio/SoundManager';
import { BlockInstance } from '../../types';
import { lightWorld } from './missionProgress';
import { getMissionPicture, getMissionProgress, Mission } from './missions';

interface MissionCardProps {
  mission: Mission;
  blocks: BlockInstance[];
  className?: string;
  /** Hacerla con el héroe, paso a paso. */
  onTogether?: () => void;
}

export function MissionCard({ mission, blocks, className = '', onTogether }: MissionCardProps) {
  const [open, setOpen] = useState(false);
  const [party, setParty] = useState(false);
  const picture = useMemo(() => getMissionPicture(mission), [mission]);
  const progress = useMemo(() => getMissionProgress(mission, blocks), [mission, blocks]);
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
        <BuildThumbnail blocks={picture} backgroundColor="#eaf6ff" />
        {done ? <Star size={18} fill="#FFC21A" className="self-center text-amber-600" aria-hidden /> : dots}
      </button>

      {open && (
        <div role="dialog" aria-label={mission.title} className="absolute top-3 inset-x-0 z-30 mx-auto w-72 max-w-[calc(100%-1.5rem)] p-3 rounded-3xl bg-white border-4 border-amber-300 shadow-2xl flex flex-col gap-2">
          <BuildThumbnail blocks={picture} backgroundColor="#eaf6ff" />
          <p className="text-center font-display font-black text-lg leading-tight text-indigo-950">{mission.title}</p>
          {dots}
          {onTogether && (
            <button type="button" onClick={() => { soundManager.playSnap(); setOpen(false); onTogether(); }} className="mx-auto h-16 pl-4 pr-6 rounded-full border-4 border-white bg-emerald-500 text-white shadow-xl font-display font-black text-xl flex items-center gap-2 cursor-pointer active:scale-95 transition-transform">
              <Check size={34} strokeWidth={4} aria-hidden />¡Vamos!
            </button>
          )}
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
        <Party picture={<Star size={150} fill="#FFD83D" strokeWidth={1.2} aria-hidden />} onEnd={() => setParty(false)}>¡Lo lograste!</Party>
      )}
    </>
  );
}
