/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos para volar: un disco para dirigir y dos botones para subir y bajar. Sin texto
 * obligatorio, con dos pulgares o con teclado.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { BackToBuildButton, HoldButton, RideButton, ThumbPad } from '../livingBuilds/playControls';
import { createFlightInput } from './flightSimulation';
import { FlightSession } from './flightRig';

type Key = 'forward' | 'back' | 'left' | 'right' | 'up' | 'down' | 'smoke';

const KEYS: Record<string, Key> = {
  ArrowUp: 'forward', KeyW: 'forward',
  ArrowDown: 'back', KeyS: 'back',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'up',
  ShiftLeft: 'down', ShiftRight: 'down', KeyX: 'down',
  KeyC: 'smoke'
};

interface FlightControlsProps {
  input: FlightSession['input'];
  onExit: () => void;
  /** Solo cuando está en el suelo. */
  onGetOff?: () => void;
}

export default function FlightControls({ input, onExit, onGetOff }: FlightControlsProps) {
  // Un mismo mando puede estar pulsado a la vez por un dedo y por una tecla
  const sources = useRef(new Map<string, Key>());
  const pad = useRef<{ x: number; y: number } | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, held: [] as Key[] });

  const refresh = useCallback(() => {
    const active = new Set(sources.current.values());
    const axis = (value: number, more: Key, less: Key) =>
      Math.max(-1, Math.min(1, value + Number(active.has(more)) - Number(active.has(less))));
    const turn = axis(pad.current?.x ?? 0, 'right', 'left');
    const forward = axis(-(pad.current?.y ?? 0), 'forward', 'back');
    input.current = { turn, forward, climb: axis(0, 'up', 'down'), smoke: active.has('smoke') };
    setView({ x: turn, y: -forward, held: [...active] });
  }, [input]);

  const exit = useRef(onExit);
  useEffect(() => { exit.current = onExit; }, [onExit]);

  useEffect(() => {
    const held = sources.current;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') exit.current();
      const key = KEYS[event.code];
      if (!key) return;
      // La barra espaciadora también pulsaría el botón que tenga el foco
      event.preventDefault();
      held.set(event.code, key);
      refresh();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') event.preventDefault();
      if (held.delete(event.code)) refresh();
    };
    // Si se cambia de ventana no llega el aviso de soltar: la nave no debe seguir subiendo
    const release = () => { held.clear(); pad.current = null; refresh(); };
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
      input.current = createFlightInput();
    };
  }, [input, refresh]);

  const holdButton = (key: Key, label: string, className: string, children: React.ReactNode) => (
    <HoldButton
      label={label}
      pressed={view.held.includes(key)}
      className={className}
      onHold={(pointerId, down) => {
        if (down) sources.current.set(`p${pointerId}`, key);
        else if (!sources.current.delete(`p${pointerId}`)) return;
        refresh();
      }}
    >
      {children}
    </HoldButton>
  );

  return (
    <div className="absolute inset-0 z-30 pointer-events-none select-none" role="group" aria-label="Volar">
      <div className="absolute top-3 left-3 right-3 flex justify-between items-start">
        <BackToBuildButton onClick={onExit} />
        {onGetOff && <RideButton icon="🚶" label="Bajarse" onClick={onGetOff} />}
        {holdButton('smoke', 'Humo de colores', 'w-16 h-16 rounded-3xl bg-sky-500 text-3xl', <span aria-hidden>🌈</span>)}
      </div>
      <ThumbPad label="Dirigir" knob={view} onMove={at => { pad.current = at; refresh(); }} />
      <div className="absolute bottom-4 right-3 sm:right-6 flex flex-col gap-2 sm:gap-3 [@media(max-height:480px)]:flex-row-reverse">
        {holdButton('up', 'Subir', 'size-24 sm:size-28 rounded-full bg-emerald-500', <ArrowBigUp size={60} fill="currentColor" aria-hidden />)}
        {holdButton('down', 'Bajar', 'size-20 sm:size-24 rounded-full bg-rose-500 self-center', <ArrowBigDown size={48} fill="currentColor" aria-hidden />)}
      </div>
    </div>
  );
}
