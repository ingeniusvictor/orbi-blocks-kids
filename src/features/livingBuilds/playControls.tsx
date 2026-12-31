/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos que se repiten al conducir, volar y pasear: siempre iguales y en el mismo lugar.
 */

import React, { useRef } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

/** Salida del juego hacia el taller, igual en todos lados. */
export function BackToBuildButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Volver a construir"
      className="pointer-events-auto h-16 px-5 rounded-3xl bg-amber-400 border-4 border-white shadow-xl font-display font-black text-amber-950 text-lg flex items-center gap-2 active:scale-95"
    >
      <span className="text-3xl" aria-hidden>🧱</span>
      <span className="hidden sm:inline">Construir</span>
    </button>
  );
}

/** Subirse o bajarse. Va arriba al centro, donde no estorba a los pulgares. */
export function RideButton({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="pointer-events-auto h-16 pl-4 pr-5 rounded-full bg-violet-600 border-4 border-white shadow-2xl font-display font-black text-white text-lg flex items-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
    >
      <span className="text-3xl" aria-hidden>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

/** El dibujo muestra lo que viene: de día, la luna. */
export function NightButton({ night, onToggle, className }: { night: boolean; onToggle: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={night ? 'Hacer de día' : 'Hacer de noche'}
      data-guide="night"
      className={`absolute z-20 size-14 rounded-full border-4 border-white shadow-xl text-2xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer select-none ${night ? 'bg-sky-300' : 'bg-indigo-900'} ${className}`}
    >
      <span aria-hidden>{night ? '☀️' : '🌙'}</span>
    </button>
  );
}

/** Aparta los techos para ver y amoblar las casas por dentro, como en una casa de muñecas. */
export function HousesButton({ open, onToggle, className }: { open: boolean; onToggle: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={open ? 'Cerrar las casas' : 'Ver las casas por dentro'}
      data-guide="houses"
      aria-pressed={open}
      className={`absolute z-20 size-14 rounded-full border-4 border-white shadow-xl text-2xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer select-none ${open ? 'bg-amber-300' : 'bg-emerald-400'} ${className}`}
    >
      <span aria-hidden>{open ? '🏠' : '🛋️'}</span>
    </button>
  );
}

/** Cerca del centro del disco no pasa nada: apoyar el dedo no es pedir moverse. */
const DEAD_ZONE = 0.18;

interface ThumbPadProps {
  label: string;
  /** Hacia dónde se ve la perilla, de -1 a 1. `y` crece hacia abajo. */
  knob: { x: number; y: number };
  /** `null` al soltar. */
  onMove: (at: { x: number; y: number } | null) => void;
}

/** Disco para el pulgar izquierdo. */
export function ThumbPad({ label, knob, onMove }: ThumbPadProps) {
  const pointer = useRef<number | null>(null);
  const move = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const reach = box.width * 0.36 || 1;
    let x = (event.clientX - box.left - box.width / 2) / reach;
    let y = (event.clientY - box.top - box.height / 2) / reach;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    if (length < DEAD_ZONE) x = y = 0;
    onMove({ x, y });
  };
  const release = (event: React.PointerEvent) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    onMove(null);
  };
  return (
    <div
      role="group"
      aria-label={label}
      className="pointer-events-auto absolute bottom-4 left-3 sm:left-6 size-40 sm:size-48 [@media(max-height:480px)]:size-36 rounded-full bg-indigo-500/75 border-4 border-white shadow-xl touch-none text-white"
      onPointerDown={event => {
        if (pointer.current !== null) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        pointer.current = event.pointerId;
        move(event);
      }}
      onPointerMove={event => { if (pointer.current === event.pointerId) move(event); }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={event => event.preventDefault()}
    >
      <ChevronUp size={40} strokeWidth={4} className="absolute top-0 left-1/2 -translate-x-1/2" aria-hidden />
      <ChevronDown size={40} strokeWidth={4} className="absolute bottom-0 left-1/2 -translate-x-1/2" aria-hidden />
      <ChevronLeft size={40} strokeWidth={4} className="absolute left-0 top-1/2 -translate-y-1/2" aria-hidden />
      <ChevronRight size={40} strokeWidth={4} className="absolute right-0 top-1/2 -translate-y-1/2" aria-hidden />
      <div
        className="absolute size-[42%] rounded-full bg-white shadow-lg -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{ left: `${50 + knob.x * 24}%`, top: `${50 + knob.y * 24}%` }}
        aria-hidden
      />
    </div>
  );
}

interface HoldButtonProps {
  label: string;
  pressed: boolean;
  className: string;
  /** Un dedo se apoya o se levanta. Pueden ser varios a la vez. */
  onHold: (pointerId: number, down: boolean) => void;
  children: React.ReactNode;
}

/** Botón que funciona mientras se mantiene pulsado. */
export function HoldButton({ label, pressed, className, onHold, children }: HoldButtonProps) {
  const release = (event: React.PointerEvent) => onHold(event.pointerId, false);
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onPointerDown={event => {
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        onHold(event.pointerId, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={event => event.preventDefault()}
      className={`pointer-events-auto border-4 border-white shadow-xl flex items-center justify-center text-white touch-none select-none ${className} ${pressed ? 'scale-95 brightness-90' : ''}`}
    >
      {children}
    </button>
  );
}
