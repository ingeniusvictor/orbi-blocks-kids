/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que dice quien enseña, con su cara y un dibujo de lo que se está haciendo. Se toca para oírlo
 * otra vez y se cierra cuando se quiera.
 */

import { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { BuildThumbnail } from '../../components/BuildThumbnail';
import { BlockInstance } from '../../types';
import EnergyFace from '../explorer/EnergyFace';
import { WORLD_ICONS } from '../multiverse/worldIcons';
import { PORTAL_WORLDS } from '../multiverse/worlds';

export function SpeakerFace({ voice, size = 44 }: { voice: string; size?: number }) {
  const world = PORTAL_WORLDS.find(each => each.id === voice);
  const Icon = world && voice !== 'city' ? WORLD_ICONS[world.id] : null;
  return (
    <span className="shrink-0 rounded-full border-4 border-white shadow-md flex items-center justify-center" style={{ width: size + 8, height: size + 8, backgroundColor: Icon ? world!.hex : '#7C3AED', color: world?.textColor }}>
      {Icon ? <Icon size={size * 0.62} strokeWidth={3} aria-hidden /> : <EnergyFace size={size * 0.86} />}
    </span>
  );
}

interface GuidePanelProps {
  voice: string;
  text: string;
  speaking: boolean;
  /** Una foto, o piezas que dibujar. */
  picture?: string | BlockInstance[];
  steps?: { done: number; of: number };
  /** Se acaba de poner esta cantidad. */
  count?: number;
  onAgain: () => void;
  onClose: () => void;
  /** Hace lo que se propone. */
  onGo?: () => void;
  /** Toma la pieza que toca, si la bandeja no está a la vista. */
  piece?: ReactNode;
}

export function GuidePanel({ voice, text, speaking, picture, steps, count, onAgain, onClose, onGo, piece }: GuidePanelProps) {
  return (
    <section
      aria-label="Guía"
      data-testid="guide-panel"
      className="orbi-bubble absolute top-[5.25rem] inset-x-0 z-30 mx-auto w-max max-w-[min(27rem,calc(100%-11.5rem))] max-[480px]:left-3 max-[480px]:right-auto max-[480px]:mx-0 max-[480px]:max-w-[calc(100%-7rem)] rounded-3xl border-4 border-violet-400 bg-white/95 p-2 pr-5 shadow-2xl select-none"
    >
      <button type="button" aria-label={`${text} Tocar para escuchar otra vez`} onClick={onAgain} className="flex items-center gap-2 text-left cursor-pointer active:scale-[0.98] transition-transform">
        <span className={speaking ? 'orbi-speaking' : ''}><SpeakerFace voice={voice} /></span>
        {picture && (
          // En un teléfono parado la ventana es baja mientras se arma: el lugar que brilla ya muestra la pieza
          <span className={`block w-24 shrink-0 overflow-hidden rounded-xl bg-sky-50 max-[480px]:w-16 ${steps ? 'max-[480px]:hidden' : ''}`}>
            {typeof picture === 'string' ? <img src={picture} alt="" draggable={false} width={320} height={240} className="block w-full" /> : <BuildThumbnail blocks={picture} backgroundColor="#eaf6ff" />}
          </span>
        )}
        <span aria-live="polite" className="font-display text-base font-black leading-tight text-indigo-950 max-[480px]:text-sm">{text}</span>
      </button>
      {steps && (
        <span className="mt-1.5 flex justify-center gap-1.5" role="img" aria-label={`Van ${steps.done} de ${steps.of}`}>
          {Array.from({ length: steps.of }, (_, i) => (
            <span key={i} className={`size-4 rounded-full border-2 ${i < steps.done ? 'bg-emerald-500 border-emerald-600' : 'bg-slate-100 border-slate-300'}`} />
          ))}
        </span>
      )}
      {(onGo || piece) && (
        <span className="mt-1.5 flex items-center justify-center gap-3">
          {piece}
          {onGo && (
            <button type="button" aria-label="¡Vamos!" data-guide="go" onClick={onGo} className="orbi-guide-go h-16 pl-4 pr-6 rounded-full border-4 border-white bg-emerald-500 text-white shadow-xl font-display font-black text-xl flex items-center gap-2 cursor-pointer active:scale-95 transition-transform">
              <Check size={34} strokeWidth={4} aria-hidden />¡Vamos!
            </button>
          )}
        </span>
      )}
      <button type="button" aria-label="Cerrar la guía" onClick={onClose} className="absolute -top-6 -right-7 size-12 rounded-full border-4 border-white bg-rose-500 text-white shadow-lg flex items-center justify-center cursor-pointer active:scale-90 transition-transform">
        <X size={24} strokeWidth={4} aria-hidden />
      </button>
      {!!count && (
        <span key={count} className="orbi-guide-count absolute -left-7 -bottom-7 max-[480px]:left-2 max-[480px]:-bottom-14 max-[480px]:size-14 size-16 rounded-full border-4 border-white bg-amber-400 text-amber-950 shadow-xl flex items-center justify-center font-display font-black text-4xl" aria-hidden="true">{count}</span>
      )}
    </section>
  );
}
