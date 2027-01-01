/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos que se repiten al conducir, volar y pasear: siempre iguales y en el mismo lugar.
 */

import React, { RefObject, useEffect, useRef } from 'react';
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

interface FingerWatch {
  onDrag?: (event: PointerEvent) => void;
  /** `event` falta si el aviso de soltar nunca llegó. */
  onRelease: (pointerId: number, event?: PointerEvent) => void;
}

/**
 * Dedos apoyados en un mando. Se siguen en toda la ventana, así no importa quién retenga el gesto, y
 * el primer dedo de un toque nuevo suelta a los anteriores: Android a veces corta uno sin avisar.
 */
export function useFingers(watch: FingerWatch): RefObject<Set<number>> {
  const fingers = useRef(new Set<number>());
  const latest = useRef(watch);
  latest.current = watch;
  useEffect(() => {
    const held = fingers.current;
    const release = (pointerId: number, event?: PointerEvent) => { if (held.delete(pointerId)) latest.current.onRelease(pointerId, event); };
    const onDown = (event: PointerEvent) => { if (event.pointerType === 'touch' && event.isPrimary) [...held].forEach(pointerId => release(pointerId)); };
    const onDrag = (event: PointerEvent) => { if (held.has(event.pointerId)) latest.current.onDrag?.(event); };
    const onUp = (event: PointerEvent) => release(event.pointerId, event);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onDrag, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointermove', onDrag, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
    };
  }, []);
  return fingers;
}

/** Con ratón, para no perder el arrastre al salir de la ventana. Un dedo que ya se levantó no se puede retener. */
function hold(event: React.PointerEvent): void {
  try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* ya no está */ }
}

const getKnobPlace = ({ x, y }: { x: number; y: number }) => ({ left: `${50 + x * 24}%`, top: `${50 + y * 24}%` });

/** Disco para el pulgar izquierdo. Manda el último dedo que lo tocó, y la perilla lo sigue sin esperar a React. */
export function ThumbPad({ label, knob, onMove }: ThumbPadProps) {
  const disc = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const report = (at: { x: number; y: number } | null) => {
    if (handle.current) Object.assign(handle.current.style, getKnobPlace(at ?? { x: 0, y: 0 }));
    onMove(at);
  };
  const move = (event: { clientX: number; clientY: number }) => {
    const box = disc.current!.getBoundingClientRect();
    const reach = box.width * 0.36 || 1;
    let x = (event.clientX - box.left - box.width / 2) / reach;
    let y = (event.clientY - box.top - box.height / 2) / reach;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    if (length < DEAD_ZONE) x = y = 0;
    report({ x, y });
  };
  const fingers = useFingers({
    onDrag: event => { if (pointer.current === event.pointerId) move(event); },
    onRelease: pointerId => {
      if (pointer.current !== pointerId) return;
      pointer.current = null;
      report(null);
    }
  });
  return (
    <div
      ref={disc}
      role="group"
      aria-label={label}
      className="pointer-events-auto absolute bottom-4 left-3 sm:left-6 size-40 sm:size-48 [@media(max-height:480px)]:size-36 rounded-full bg-indigo-500/75 border-4 border-white shadow-xl touch-none text-white"
      onPointerDown={event => {
        event.preventDefault();
        hold(event);
        fingers.current.add(event.pointerId);
        pointer.current = event.pointerId;
        move(event);
      }}
      onContextMenu={event => event.preventDefault()}
    >
      <ChevronUp size={40} strokeWidth={4} className="absolute top-0 left-1/2 -translate-x-1/2" aria-hidden />
      <ChevronDown size={40} strokeWidth={4} className="absolute bottom-0 left-1/2 -translate-x-1/2" aria-hidden />
      <ChevronLeft size={40} strokeWidth={4} className="absolute left-0 top-1/2 -translate-y-1/2" aria-hidden />
      <ChevronRight size={40} strokeWidth={4} className="absolute right-0 top-1/2 -translate-y-1/2" aria-hidden />
      <div
        ref={handle}
        className="absolute size-[42%] rounded-full bg-white shadow-lg -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={getKnobPlace(knob)}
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
  const fingers = useFingers({ onRelease: pointerId => onHold(pointerId, false) });
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onPointerDown={event => {
        event.preventDefault();
        hold(event);
        fingers.current.add(event.pointerId);
        onHold(event.pointerId, true);
      }}
      onContextMenu={event => event.preventDefault()}
      className={`pointer-events-auto border-4 border-white shadow-xl flex items-center justify-center text-white touch-none select-none ${className} ${pressed ? 'scale-95 brightness-90' : ''}`}
    >
      {children}
    </button>
  );
}
