/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos para pasear con ENERGY: un disco para caminar y un botón para saltar. Sin texto
 * obligatorio, con dos pulgares o con teclado.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBigUp } from 'lucide-react';
import { BackToBuildButton, HoldButton, RideButton, ThumbPad } from '../livingBuilds/playControls';
import { createWalkInput, WalkInput } from './walkRig';

type Key = 'forward' | 'back' | 'left' | 'right' | 'jump';

const KEYS: Record<string, Key> = {
  ArrowUp: 'forward', KeyW: 'forward',
  ArrowDown: 'back', KeyS: 'back',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'jump'
};

/** Radianes que gira la cámara por cada píxel arrastrado. */
const LOOK_PER_PIXEL = 0.007;

interface WalkControlsProps {
  input: { current: WalkInput };
  onExit: () => void;
  /** Vehículo o nave que ENERGY tiene al lado. */
  ride?: { icon: string; onBoard: () => void };
}

export default function WalkControls({ input, onExit, ride }: WalkControlsProps) {
  const keys = useRef(new Map<string, Key>());
  const pad = useRef<{ x: number; y: number } | null>(null);
  const jumpers = useRef(new Set<number>());
  const look = useRef<{ id: number; x: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [jumping, setJumping] = useState(false);

  const refresh = useCallback(() => {
    const active = new Set(keys.current.values());
    const x = pad.current?.x ?? 0;
    const y = pad.current?.y ?? 0;
    const jump = active.has('jump') || jumpers.current.size > 0;
    const right = Math.max(-1, Math.min(1, x + Number(active.has('right')) - Number(active.has('left'))));
    const forward = Math.max(-1, Math.min(1, -y + Number(active.has('forward')) - Number(active.has('back'))));
    Object.assign(input.current, { right, forward, jump });
    setKnob({ x: right, y: -forward });
    setJumping(jump);
  }, [input]);

  const actions = useRef({ exit: onExit, board: ride?.onBoard });
  useEffect(() => { actions.current = { exit: onExit, board: ride?.onBoard }; }, [onExit, ride]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') actions.current.exit();
      if (event.code === 'KeyE' && !event.repeat) actions.current.board?.();
      const key = KEYS[event.code];
      if (!key) return;
      // La barra espaciadora también pulsaría el botón que tenga el foco
      event.preventDefault();
      keys.current.set(event.code, key);
      refresh();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') event.preventDefault();
      if (keys.current.delete(event.code)) refresh();
    };
    // Si se cambia de ventana no llega el aviso de soltar: ENERGY no debe seguir caminando solo
    const release = () => {
      keys.current.clear();
      jumpers.current.clear();
      pad.current = null;
      look.current = null;
      refresh();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', release);
      input.current = createWalkInput();
    };
  }, [input, refresh]);

  const releaseLook = (event: React.PointerEvent) => {
    if (look.current?.id === event.pointerId) look.current = null;
  };

  return (
    <div className="absolute inset-0 z-30 select-none" role="group" aria-label="Pasear con ENERGY">
      {/* Arrastrar en cualquier otra parte mira alrededor */}
      <div
        className="absolute inset-0 touch-none"
        data-testid="mirar"
        onPointerDown={event => {
          if (look.current) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          look.current = { id: event.pointerId, x: event.clientX };
        }}
        onPointerMove={event => {
          if (look.current?.id !== event.pointerId) return;
          input.current.look += (event.clientX - look.current.x) * LOOK_PER_PIXEL;
          look.current.x = event.clientX;
        }}
        onPointerUp={releaseLook}
        onPointerCancel={releaseLook}
        onLostPointerCapture={releaseLook}
      />
      <div className="absolute top-3 left-3"><BackToBuildButton onClick={onExit} /></div>
      {ride && (
        <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none">
          <RideButton icon={ride.icon} label="¡Subirse!" onClick={ride.onBoard} />
        </div>
      )}

      <ThumbPad label="Caminar" knob={knob} onMove={at => { pad.current = at; refresh(); }} />

      <HoldButton
        label="Saltar. Mantén pulsado para flotar"
        pressed={jumping}
        className="absolute bottom-6 right-4 sm:right-8 size-28 sm:size-32 rounded-full bg-emerald-500"
        onHold={(pointerId, down) => {
          if (down) jumpers.current.add(pointerId);
          else if (!jumpers.current.delete(pointerId)) return;
          refresh();
        }}
      >
        <ArrowBigUp size={72} fill="currentColor" aria-hidden />
      </HoldButton>
    </div>
  );
}
