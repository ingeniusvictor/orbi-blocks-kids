/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos para conducir: grandes, sin texto obligatorio y usables con dos pulgares o con teclado.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBigDown, ArrowBigLeft, ArrowBigRight, ArrowBigUp } from 'lucide-react';
import { DriveInput } from './driveSimulation';

type Pedal = 'forward' | 'back' | 'left' | 'right';

const KEYS: Record<string, Pedal> = {
  ArrowUp: 'forward', KeyW: 'forward',
  ArrowDown: 'back', KeyS: 'back',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right'
};

interface DriveControlsProps {
  input: { current: DriveInput };
  onHorn: () => void;
  onExit: () => void;
}

/** Salida del juego hacia el taller, igual al conducir y al pasear. */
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

export default function DriveControls({ input, onHorn, onExit }: DriveControlsProps) {
  // Un mismo mando puede estar pulsado a la vez por un dedo y por una tecla
  const sources = useRef(new Map<string, Pedal>());
  const [pressed, setPressed] = useState<Pedal[]>([]);

  const refresh = useCallback(() => {
    const active = new Set(sources.current.values());
    input.current = {
      throttle: Number(active.has('forward')) - Number(active.has('back')),
      steer: Number(active.has('right')) - Number(active.has('left'))
    };
    setPressed([...active]);
  }, [input]);

  const callbacks = useRef({ onHorn, onExit });
  useEffect(() => { callbacks.current = { onHorn, onExit }; }, [onHorn, onExit]);

  useEffect(() => {
    const held = sources.current;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') callbacks.current.onExit();
      const pedal = KEYS[event.code];
      if (!pedal) return;
      event.preventDefault();
      held.set(event.code, pedal);
      refresh();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (held.delete(event.code)) refresh();
    };
    // Si se cambia de ventana no llega el aviso de soltar: el vehículo no debe seguir solo
    const release = () => { held.clear(); refresh(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', release);
      held.clear();
      input.current = { throttle: 0, steer: 0 };
    };
  }, [input, refresh]);

  const pedalButton = (pedal: Pedal, label: string, Icon: typeof ArrowBigUp, color: string) => {
    const press = (event: React.PointerEvent) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      sources.current.set(`p${event.pointerId}`, pedal);
      refresh();
    };
    const release = (event: React.PointerEvent) => {
      if (sources.current.delete(`p${event.pointerId}`)) refresh();
    };
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={pressed.includes(pedal)}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onContextMenu={event => event.preventDefault()}
        className={`pointer-events-auto w-[76px] h-[76px] sm:w-24 sm:h-24 rounded-3xl border-4 border-white shadow-xl flex items-center justify-center text-white touch-none select-none ${color} ${
          pressed.includes(pedal) ? 'scale-95 brightness-90' : ''
        }`}
      >
        <Icon size={48} fill="currentColor" aria-hidden />
      </button>
    );
  };

  return (
    <div className="absolute inset-0 z-30 pointer-events-none select-none" role="group" aria-label="Conducir">
      <div className="absolute top-3 left-3 right-3 flex justify-between">
        <BackToBuildButton onClick={onExit} />
        <button
          type="button"
          onPointerDown={onHorn}
          onKeyDown={event => { if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) onHorn(); }}
          aria-label="Bocina"
          className="pointer-events-auto w-16 h-16 rounded-3xl bg-sky-500 border-4 border-white shadow-xl text-3xl active:scale-95 touch-none"
        >
          <span aria-hidden>📣</span>
        </button>
      </div>
      <div className="absolute bottom-4 left-3 right-3 sm:left-6 sm:right-6 flex justify-between items-end">
        <div className="flex gap-2 sm:gap-3">
          {pedalButton('left', 'Doblar a la izquierda', ArrowBigLeft, 'bg-indigo-500')}
          {pedalButton('right', 'Doblar a la derecha', ArrowBigRight, 'bg-indigo-500')}
        </div>
        <div className="flex flex-col gap-2 sm:gap-3">
          {pedalButton('forward', 'Avanzar', ArrowBigUp, 'bg-emerald-500')}
          {pedalButton('back', 'Retroceder', ArrowBigDown, 'bg-rose-500')}
        </div>
      </div>
    </div>
  );
}
