/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Estante de figuras: se eligen por su foto, sin necesidad de leer.
 */

import React, { useState } from 'react';
import { Check, Star, Trash2, X } from 'lucide-react';
import { soundManager } from '../../shared/audio/SoundManager';
import { Figure, FIGURE_THEMES, FIGURES, FigureTheme, getPhotoPath } from './figures';
import { forgetFigure, OwnFigure, useOwnFigures } from './ownFigures';

export function FigurePhoto({ figure, className = '' }: { figure: Figure; className?: string }) {
  return <img src={getPhotoPath(figure)} alt="" loading="lazy" draggable={false} width={320} height={240} className={`w-full h-auto ${className}`} />;
}

/** Lo inventado por el niño. Sacar algo del estante se pregunta, y no toca lo que ya está en el mundo. */
function OwnShelf({ figures, onPick, roomy }: { figures: OwnFigure[]; onPick: (figure: OwnFigure) => void; roomy?: boolean }) {
  const [leaving, setLeaving] = useState<string | null>(null);
  return (
    <section aria-label="Mis figuras" className="flex flex-col gap-2 rounded-3xl bg-amber-50 border-2 border-amber-300 p-2">
      <h3 className={`font-display font-black text-amber-950 text-left flex items-center gap-1.5 ${roomy ? 'text-xl' : 'text-sm'}`}>
        <Star size={roomy ? 24 : 16} fill="#FFC21A" className="text-amber-600" aria-hidden /> Mis figuras
      </h3>
      <div className={roomy ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3' : 'grid grid-cols-2 gap-2'}>
        {figures.map(figure => (
          <div key={figure.id} className="relative min-w-0">
            <button type="button" onClick={() => onPick(figure)} className="w-full bg-white border-2 border-b-4 border-amber-300 hover:border-amber-500 rounded-2xl p-1.5 flex flex-col items-center active:scale-95 transition-transform cursor-pointer min-w-0">
              <img src={figure.photo} alt="" loading="lazy" draggable={false} width={320} height={240} className="w-full h-auto" />
              <span className={`font-display font-black text-indigo-950 leading-tight truncate max-w-full ${roomy ? 'text-lg' : 'text-xs'}`}>{figure.name}</span>
            </button>
            <button type="button" aria-label={`Sacar «${figure.name}» del estante`} onClick={() => { soundManager.playPick(); setLeaving(figure.id); }} className="absolute top-0 right-0 size-10 rounded-full bg-white/90 text-slate-500 flex items-center justify-center cursor-pointer active:scale-90">
              <Trash2 size={18} aria-hidden />
            </button>
            {leaving === figure.id && (
              <div role="alertdialog" aria-label={`¿Sacar «${figure.name}»?`} className="absolute inset-0 rounded-2xl bg-white/95 border-2 border-rose-300 flex flex-col items-center justify-center gap-2 p-1">
                <p className="font-display font-black text-sm text-rose-700 text-center leading-tight">¿La sacamos del estante?</p>
                <div className="flex gap-2">
                  <button type="button" aria-label="No, dejarla" onClick={() => setLeaving(null)} className="size-12 rounded-full bg-emerald-500 text-white flex items-center justify-center cursor-pointer active:scale-90"><X size={24} strokeWidth={4} aria-hidden /></button>
                  <button type="button" aria-label="Sí, sacarla" onClick={() => { soundManager.playDelete(); setLeaving(null); void forgetFigure(figure.id); }} className="size-12 rounded-full bg-rose-500 text-white flex items-center justify-center cursor-pointer active:scale-90"><Check size={24} strokeWidth={4} aria-hidden /></button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Lo que se elige del estante: una figura lista, o una propia. */
export type ShelfFigure = Pick<Figure, 'id' | 'name' | 'pieces'> & { own?: boolean };

interface ShelfProps {
  onPick: (figure: ShelfFigure) => void;
  /** Solo estos temas; sin él, todos. */
  themes?: FigureTheme[];
  /** Tarjetas más grandes, para la ventana del Pequeño constructor. */
  roomy?: boolean;
}

export function FigureShelf({ onPick, themes, roomy }: ShelfProps) {
  const own = useOwnFigures();
  return (
    <div className="flex flex-col gap-4">
      {!themes && own.length > 0 && <OwnShelf figures={own} onPick={figure => onPick({ ...figure, own: true })} roomy={roomy} />}
      {FIGURE_THEMES.filter(theme => !themes || themes.includes(theme.id)).map(theme => (
        <section key={theme.id} aria-label={theme.name} className="flex flex-col gap-2">
          <h3 className={`font-display font-black text-indigo-950 text-left ${roomy ? 'text-xl' : 'text-sm'}`}>
            <span aria-hidden>{theme.emoji}</span> {theme.name}
          </h3>
          <div className={roomy ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3' : 'grid grid-cols-2 gap-2'}>
            {FIGURES.filter(figure => figure.theme === theme.id).map(figure => (
              <button
                key={figure.id}
                type="button"
                onClick={() => onPick(figure)}
                className="bg-sky-50 border-2 border-b-4 border-sky-200 hover:border-amber-400 rounded-2xl p-1.5 flex flex-col items-center active:scale-95 transition-transform cursor-pointer min-w-0"
              >
                <FigurePhoto figure={figure} />
                <span className={`font-display font-black text-indigo-950 leading-tight truncate max-w-full ${roomy ? 'text-lg' : 'text-xs'}`}>{figure.name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** El estante a pantalla completa, para quien usa la bandeja corta. */
export function FigureWindow({ onPick, onClose }: { onPick: (figure: ShelfFigure) => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-indigo-950/40 flex items-center justify-center p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Figuras"
        onClick={event => event.stopPropagation()}
        className="bg-white rounded-3xl border-4 border-amber-300 shadow-2xl w-full max-w-4xl max-h-full flex flex-col overflow-hidden"
      >
        <header className="flex items-center justify-between gap-3 px-5 py-3 bg-amber-100 shrink-0">
          <h2 className="font-display font-black text-2xl text-amber-950">¿Qué ponemos en tu mundo?</h2>
          <button type="button" aria-label="Cerrar" onClick={onClose} className="size-14 rounded-full bg-white text-indigo-900 shadow flex items-center justify-center active:scale-90 transition-transform cursor-pointer">
            <X size={30} aria-hidden />
          </button>
        </header>
        <div className="overflow-y-auto p-4"><FigureShelf onPick={onPick} roomy /></div>
      </div>
    </div>
  );
}
