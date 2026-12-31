/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Estante de figuras: se eligen por su foto, sin necesidad de leer.
 */

import React from 'react';
import { X } from 'lucide-react';
import { Figure, FIGURE_THEMES, FIGURES, FigureTheme, getPhotoPath } from './figures';

export function FigurePhoto({ figure, className = '' }: { figure: Figure; className?: string }) {
  return <img src={getPhotoPath(figure)} alt="" loading="lazy" draggable={false} width={320} height={240} className={`w-full h-auto ${className}`} />;
}

interface ShelfProps {
  onPick: (figure: Figure) => void;
  /** Solo estos temas; sin él, todos. */
  themes?: FigureTheme[];
  /** Tarjetas más grandes, para la ventana del Pequeño constructor. */
  roomy?: boolean;
}

export function FigureShelf({ onPick, themes, roomy }: ShelfProps) {
  return (
    <div className="flex flex-col gap-4">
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
export function FigureWindow({ onPick, onClose }: { onPick: (figure: Figure) => void; onClose: () => void }) {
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
