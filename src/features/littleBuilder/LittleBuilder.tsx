/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pequeño constructor: bandeja corta, colores y botones grandes alrededor de la mesa.
 * Nada tapa la mesa: en vertical va debajo de ella y en horizontal, a los lados.
 */

import React, { useRef } from 'react';
import {
  Atom, Castle, Check, Droplet, Flame, Heart, House, Infinity as InfinityIcon, LayoutGrid, Magnet, Play, RotateCw, Sparkles, Star, Sun, Trash2, Undo2, Wind, Zap
} from 'lucide-react';
import EnergyFace from '../explorer/EnergyFace';
import { ENERGY_COLORS } from '../../data/energyColorCatalog';
import { LITTLE_PIECES } from './builderLevel';

const ENERGY_ICONS: Record<string, typeof Sun> = {
  Sun, Droplet, Wind, Flame, Magnet, Atom, Zap, Sparkles, Infinity: InfinityIcon, Heart
};

const GAIA_RAINBOW = 'radial-gradient(circle, #F4FFF8 52%, transparent 56%), conic-gradient(#FFD60A, #168BFF, #00E5FF, #FF6A00, #FF2BD6, #A6FF00, #FF315A, #00FFC6, #8B5CFF, #FFD60A)';

/** Distancia a partir de la cual un toque pasa a ser arrastre. */
const DRAG_THRESHOLD_PX = 12;

interface LittleTrayProps {
  activePieceId: string | null;
  colorId: string | null;
  onPick: (definitionId: string) => void;
  /** La pieza se sacó de la bandeja con el dedo: el gesto sigue sobre la mesa. */
  onDragOut: (definitionId: string, pointerId: number) => void;
  renderPiece: (definitionId: string, colorId: string | null) => React.ReactNode;
  hidden?: boolean;
}

export function LittleTray({ activePieceId, colorId, onPick, onDragOut, renderPiece, hidden }: LittleTrayProps) {
  const press = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  return (
    <nav
      aria-label="Piezas"
      style={hidden ? { display: 'none' } : undefined}
      className="shrink-0 z-10 bg-white p-2 grid gap-2 portrait:order-2 portrait:grid-cols-4 portrait:auto-rows-[4.75rem] portrait:md:auto-rows-[7rem] landscape:h-full landscape:w-44 landscape:lg:w-56 landscape:grid-cols-2 landscape:grid-rows-4"
    >
      {LITTLE_PIECES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          data-piece={id}
          aria-label={label}
          aria-pressed={activePieceId === id}
          onClick={() => onPick(id)}
          onPointerDown={(event) => { press.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }; }}
          onPointerMove={(event) => {
            const start = press.current;
            if (!start || start.pointerId !== event.pointerId) return;
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_THRESHOLD_PX) return;
            press.current = null;
            onDragOut(id, event.pointerId);
          }}
          onPointerUp={() => { press.current = null; }}
          onPointerCancel={() => { press.current = null; }}
          className={`min-h-16 min-w-0 touch-none rounded-2xl border-4 p-1 flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
            activePieceId === id ? 'bg-amber-200 border-amber-500' : 'bg-sky-50 border-sky-100 hover:border-sky-300'
          }`}
        >
          <span className="block h-full max-h-28 aspect-square max-w-full pointer-events-none">{renderPiece(id, colorId)}</span>
        </button>
      ))}
    </nav>
  );
}

interface LittleColorsProps {
  colorId: string | null;
  onColor: (colorId: string) => void;
  hidden?: boolean;
}

export function LittleColors({ colorId, onColor, hidden }: LittleColorsProps) {
  return (
    <div
      role="group"
      aria-label="Colores"
      style={hidden ? { display: 'none' } : undefined}
      className="shrink-0 z-10 bg-white p-2 grid gap-2 place-items-center portrait:order-3 portrait:grid-cols-5 landscape:h-full landscape:w-36 landscape:lg:w-44 landscape:grid-cols-2 landscape:grid-rows-5"
    >
      {ENERGY_COLORS.map((energy) => {
        const Icon = ENERGY_ICONS[energy.iconKey] ?? Sparkles;
        const chosen = energy.id === colorId;
        return (
          <button
            key={energy.id}
            type="button"
            data-color={energy.id}
            aria-label={energy.accessibilityLabel}
            aria-pressed={chosen}
            onClick={() => onColor(energy.id)}
            style={energy.isGaia ? { background: GAIA_RAINBOW, color: '#334155' } : { backgroundColor: energy.hex, color: energy.textColor }}
            className={`size-[3.25rem] md:size-16 landscape:lg:size-[4.5rem] rounded-full border-4 shadow-md flex items-center justify-center active:scale-90 transition-transform cursor-pointer ${
              chosen ? 'border-slate-900 ring-4 ring-amber-300' : 'border-white'
            }`}
          >
            <Icon size={26} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

const ROUND = 'size-16 rounded-full border-4 border-white shadow-xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer disabled:opacity-35 disabled:cursor-default disabled:active:scale-100';

interface LittleActionsProps {
  placing: boolean;
  hasTarget: boolean;
  canUndo: boolean;
  canDrive: boolean;
  /** Dibujo de la nave, si lo que se va a usar vuela. */
  rideIcon?: string;
  onPlace: () => void;
  onTurn: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onDrive: () => void;
  /** Falta cuando no hay nada construido que visitar. */
  onWalk?: () => void;
  onExit: () => void;
  onMorePieces: () => void;
  onFigures?: () => void;
  /** ENERGY muestra cómo se hace algo. */
  onHelp?: () => void;
  /** Lleva lo tocado a «Mis figuras». Falta si no hay nada que guardar. */
  onKeep?: () => void;
}

export function LittleActions(props: LittleActionsProps) {
  return (
    <>
      <button type="button" aria-label="Volver" onClick={props.onExit} className={`${ROUND} absolute top-3 left-3 z-20 bg-white text-indigo-700`}>
        <House size={32} aria-hidden />
      </button>
      {props.onHelp && (
        <button type="button" aria-label="Enséñame a jugar" onClick={props.onHelp} className="absolute top-4 left-[5.25rem] z-20 size-14 rounded-full border-4 border-white bg-violet-600 text-white font-display font-black text-3xl leading-none shadow-xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer max-[420px]:size-12 max-[420px]:left-[4.75rem]">
          <span aria-hidden>?</span>
        </button>
      )}
      {props.onFigures && <button
        type="button"
        aria-label="Figuras"
        onClick={props.onFigures}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-20 h-14 px-4 rounded-full bg-amber-400 border-4 border-white shadow-xl text-amber-950 font-display font-black text-base flex items-center gap-2 active:scale-95 transition-transform cursor-pointer"
      >
        <Castle size={26} aria-hidden />
        <span>Figuras</span>
      </button>}
      <button
        type="button"
        aria-label="Más piezas"
        onClick={props.onMorePieces}
        className="absolute top-3 right-3 z-20 h-14 px-4 rounded-full bg-white/95 border-4 border-white shadow-xl text-indigo-900 font-display font-black text-base flex items-center gap-2 active:scale-95 transition-transform cursor-pointer"
      >
        <LayoutGrid size={24} aria-hidden />
        <span className="hidden sm:inline">Más piezas</span>
      </button>

      {props.onKeep && (
        <button type="button" aria-label="Guardar en mis figuras" onClick={props.onKeep} className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 h-14 px-4 rounded-full bg-yellow-300 border-4 border-white shadow-xl text-amber-950 font-display font-black text-base flex items-center gap-2 active:scale-95 transition-transform cursor-pointer">
          <Star size={26} fill="currentColor" aria-hidden />
          <span>Guardar</span>
        </button>
      )}

      {/* Los botones no cambian de sitio: así se aprenden con la mano, sin leer */}
      <div className="absolute bottom-3 inset-x-0 z-20 flex items-end justify-center gap-2.5 max-[400px]:gap-1 pointer-events-none [&>button]:pointer-events-auto [&>button]:shrink-0 max-[355px]:[&>button]:!size-14">
        <button type="button" aria-label="Deshacer" disabled={!props.canUndo} onClick={props.onUndo} className={`${ROUND} bg-amber-400 text-amber-950`}>
          <Undo2 size={32} aria-hidden />
        </button>
        <button type="button" aria-label="Girar" disabled={!props.hasTarget} onClick={props.onTurn} className={`${ROUND} bg-sky-500 text-white`}>
          <RotateCw size={32} aria-hidden />
        </button>
        <button type="button" aria-label="Borrar" disabled={!props.hasTarget} onClick={props.onDelete} className={`${ROUND} bg-rose-500 text-white`}>
          <Trash2 size={30} aria-hidden />
        </button>
        {props.onWalk && !props.placing && (
          <button type="button" aria-label="Pasear con ENERGY" onClick={props.onWalk} className={`${ROUND} bg-violet-600`}>
            <EnergyFace size={46} />
          </button>
        )}
        {props.canDrive && !props.placing ? (
          <button type="button" aria-label={props.rideIcon ? 'Volar mi nave' : 'Conducir mi vehículo'} onClick={props.onDrive} className={`${ROUND} !size-20 bg-emerald-500 text-white`}>
            {props.rideIcon ? <span className="text-4xl" aria-hidden>{props.rideIcon}</span> : <Play size={40} fill="currentColor" aria-hidden />}
          </button>
        ) : (
          <button type="button" aria-label="Poner la pieza" disabled={!props.placing} onClick={props.onPlace} className={`${ROUND} !size-20 bg-emerald-500 text-white`}>
            <Check size={44} strokeWidth={4} aria-hidden />
          </button>
        )}
      </div>
    </>
  );
}
