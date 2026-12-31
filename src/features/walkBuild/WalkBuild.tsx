/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Construir sin dejar de pasear: ENERGY lleva algo en las manos y lo pone delante de él. Un botón
 * saca las piezas y el mismo botón las guarda; mientras tanto se sigue caminando y saltando.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Hammer, RotateCw, Undo2, X } from 'lucide-react';
import { ENERGY_COLORS } from '../../data/energyColorCatalog';
import { soundManager } from '../../shared/audio/SoundManager';
import { WalkSession } from '../explorer/walkRig';
import { FigurePhoto } from '../figures/FigureShelf';
import { LITTLE_PIECES } from '../littleBuilder/builderLevel';
import { FIRST_FURNITURE, FIRST_PIECE, getHand, HOME_FIGURES, Tool } from './tools';

type Shelf = 'pieces' | 'home' | 'colors';

const SHELVES: { id: Shelf; name: string; emoji: string }[] = [
  { id: 'pieces', name: 'Piezas', emoji: '🧱' },
  { id: 'home', name: 'Muebles', emoji: '🛋️' },
  { id: 'colors', name: 'Colores', emoji: '🎨' }
];

const ROUND = 'pointer-events-auto rounded-full border-4 border-white shadow-xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer select-none touch-manipulation';
const SLOT = 'shrink-0 size-16 rounded-2xl border-4 bg-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer';

interface WalkBuildProps {
  walking: WalkSession;
  /** ¿Lo que lleva cabe donde está mirando? */
  canBuild: boolean;
  /** Dentro de una casa se ofrecen primero los muebles. */
  indoors: boolean;
  colorId: string | null;
  onColor: (colorId: string) => void;
  /** Cuántas cosas puso en este paseo: solo eso se puede deshacer. */
  built: number;
  onUndo: () => void;
  isOpen: boolean;
  onOpen: (open: boolean) => void;
  /** Avisa qué lleva, para que lo puesto se recuerde como esa figura. */
  onTool: (tool: Tool | null) => void;
  renderPiece: (definitionId: string, colorId: string | null) => React.ReactNode;
}

export default function WalkBuild({ walking, canBuild, indoors, colorId, onColor, built, onUndo, isOpen, onOpen, onTool, renderPiece }: WalkBuildProps) {
  const [tool, setTool] = useState<Tool>(FIRST_PIECE);
  const [shelf, setShelf] = useState<Shelf>('pieces');
  const [turns, setTurns] = useState(0);
  const hand = useMemo(() => getHand(tool, colorId, turns), [tool, colorId, turns]);
  const { input } = walking;

  useEffect(() => {
    input.current.hand = isOpen ? hand : null;
    onTool(isOpen ? tool : null);
  }, [input, isOpen, hand, tool, onTool]);

  const open = () => {
    soundManager.playPick();
    const next: Shelf = indoors ? 'home' : 'pieces';
    if (tool.kind !== (indoors ? 'figure' : 'piece')) take(indoors ? FIRST_FURNITURE : FIRST_PIECE);
    setShelf(next);
    onOpen(true);
  };
  const take = (next: Tool) => {
    soundManager.playPick();
    setTool(next);
    setTurns(0);
  };
  const place = () => {
    if (canBuild) input.current.place = true;
    else soundManager.playError();
  };

  // Enter o F ponen, R gira y B saca o guarda las piezas
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey) return;
      if (event.code === 'KeyB') { if (isOpen) onOpen(false); else open(); }
      else if (!isOpen) return;
      else if (event.code === 'Enter' || event.code === 'KeyF') place();
      else if (event.code === 'KeyR') { soundManager.playRotate(); setTurns(count => count + 1); }
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!isOpen) {
    return (
      <button type="button" aria-label="Construir aquí" onClick={open} className={`${ROUND} absolute z-40 right-6 sm:right-12 bottom-36 sm:bottom-44 size-20 bg-amber-400 text-amber-950`}>
        <Hammer size={42} strokeWidth={2.5} aria-hidden />
      </button>
    );
  }

  const chosen = ENERGY_COLORS.find(color => color.id === colorId);
  return (
    <div role="group" aria-label="Construir paseando" className="absolute inset-0 z-40 pointer-events-none">
      {/* A la derecha, sobre el salto: poner es el más grande */}
      <div className="absolute right-3 sm:right-7 bottom-36 sm:bottom-44 flex flex-col items-end gap-3">
        <div className="flex items-end gap-2.5">
          <div className="flex flex-col gap-2.5">
            <button type="button" aria-label="Quitar lo último" disabled={built === 0} onClick={onUndo} className={`${ROUND} size-16 bg-amber-400 text-amber-950 disabled:opacity-35`}>
              <Undo2 size={32} aria-hidden />
            </button>
            <button type="button" aria-label="Girar" onClick={() => { soundManager.playRotate(); setTurns(count => count + 1); }} className={`${ROUND} size-16 bg-sky-500 text-white`}>
              <RotateCw size={32} aria-hidden />
            </button>
          </div>
          <button type="button" aria-label="Poner aquí" aria-disabled={!canBuild} onClick={place} className={`${ROUND} size-28 bg-orange-500 text-white ${canBuild ? '' : 'opacity-40'}`}>
            <Check size={60} strokeWidth={4} aria-hidden />
          </button>
        </div>
      </div>

      {/* Lo que se puede llevar: abajo si cabe entre los pulgares, y si no, arriba de ellos */}
      <div className="absolute bottom-[21rem] inset-x-2 landscape:bottom-3 landscape:left-[14rem] landscape:right-[10.5rem] flex flex-col items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/95 border-4 border-white shadow-xl p-1">
          {SHELVES.map(({ id, name, emoji }) => (
            <button key={id} type="button" aria-label={name} aria-pressed={shelf === id} onClick={() => { soundManager.playPick(); setShelf(id); }}
              className={`h-12 w-14 rounded-full text-2xl flex items-center justify-center cursor-pointer active:scale-90 ${shelf === id ? 'bg-amber-300' : ''}`}>
              {id === 'colors' && chosen ? <span className="size-8 rounded-full border-2 border-white shadow" style={{ backgroundColor: chosen.hex }} aria-hidden /> : <span aria-hidden>{emoji}</span>}
            </button>
          ))}
          <button type="button" aria-label="Guardar las piezas" onClick={() => { soundManager.playPick(); onOpen(false); }} className="size-12 rounded-full bg-indigo-900 text-white flex items-center justify-center cursor-pointer active:scale-90">
            <X size={26} strokeWidth={3} aria-hidden />
          </button>
        </div>
        <div className="pointer-events-auto max-w-full flex gap-1.5 overflow-x-auto overscroll-contain rounded-3xl bg-white/80 p-1.5 shadow-xl [scrollbar-width:none]">
          {shelf === 'pieces' && LITTLE_PIECES.map(({ id, label }) => (
            <button key={id} type="button" aria-label={label} aria-pressed={tool.id === id} onClick={() => take({ kind: 'piece', id })} className={`${SLOT} p-1 ${tool.id === id ? 'border-amber-500 !bg-amber-200' : 'border-sky-100'}`}>
              <span className="block size-full pointer-events-none">{renderPiece(id, colorId)}</span>
            </button>
          ))}
          {shelf === 'home' && HOME_FIGURES.map(figure => (
            <button key={figure.id} type="button" aria-label={figure.name} aria-pressed={tool.id === figure.id} onClick={() => take({ kind: 'figure', id: figure.id })} className={`${SLOT} !w-20 ${tool.id === figure.id ? 'border-amber-500 !bg-amber-200' : 'border-sky-100'}`}>
              <FigurePhoto figure={figure} className="pointer-events-none" />
            </button>
          ))}
          {shelf === 'colors' && ENERGY_COLORS.filter(color => !color.isGaia).map(color => (
            <button key={color.id} type="button" aria-label={color.accessibilityLabel} aria-pressed={color.id === colorId} onClick={() => { onColor(color.id); if (tool.kind === 'figure') take(FIRST_PIECE); }}
              className={`shrink-0 size-14 rounded-full border-4 cursor-pointer active:scale-90 ${color.id === colorId ? 'border-slate-900' : 'border-white'}`} style={{ backgroundColor: color.hex }} />
          ))}
        </div>
      </div>
    </div>
  );
}
