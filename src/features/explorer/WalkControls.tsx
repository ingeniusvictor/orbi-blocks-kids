/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos para pasear con ENERGY: un disco para caminar y un botón para saltar. Sin texto
 * obligatorio, con dos pulgares o con teclado.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBigUp, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { BackToBuildButton } from '../livingBuilds/DriveControls';
import { createWalkInput, WalkInput } from './walkRig';

type Key = 'forward' | 'back' | 'left' | 'right' | 'jump';

const KEYS: Record<string, Key> = {
  ArrowUp: 'forward', KeyW: 'forward',
  ArrowDown: 'back', KeyS: 'back',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'jump'
};

/** Cerca del centro del disco no se camina: apoyar el dedo no es pedir moverse. */
const DEAD_ZONE = 0.18;
/** Radianes que gira la cámara por cada píxel arrastrado. */
const LOOK_PER_PIXEL = 0.007;

interface WalkControlsProps {
  input: { current: WalkInput };
  onExit: () => void;
}

export default function WalkControls({ input, onExit }: WalkControlsProps) {
  const keys = useRef(new Map<string, Key>());
  const pad = useRef<{ id: number; x: number; y: number } | null>(null);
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

  const exit = useRef(onExit);
  useEffect(() => { exit.current = onExit; }, [onExit]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') exit.current();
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

  const movePad = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const reach = box.width * 0.36 || 1;
    let x = (event.clientX - box.left - box.width / 2) / reach;
    let y = (event.clientY - box.top - box.height / 2) / reach;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    if (length < DEAD_ZONE) x = y = 0;
    pad.current = { id: event.pointerId, x, y };
    refresh();
  };
  const releasePad = (event: React.PointerEvent) => {
    if (pad.current?.id !== event.pointerId) return;
    pad.current = null;
    refresh();
  };
  const releaseJump = (event: React.PointerEvent) => {
    if (jumpers.current.delete(event.pointerId)) refresh();
  };
  const releaseLook = (event: React.PointerEvent) => {
    if (look.current?.id === event.pointerId) look.current = null;
  };
  const stopMenu = (event: React.MouseEvent) => event.preventDefault();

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

      <div
        role="group"
        aria-label="Caminar"
        className="absolute bottom-4 left-3 sm:left-6 size-40 sm:size-48 [@media(max-height:480px)]:size-36 rounded-full bg-indigo-500/75 border-4 border-white shadow-xl touch-none text-white"
        onPointerDown={event => {
          if (pad.current) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture?.(event.pointerId);
          movePad(event);
        }}
        onPointerMove={event => { if (pad.current?.id === event.pointerId) movePad(event); }}
        onPointerUp={releasePad}
        onPointerCancel={releasePad}
        onLostPointerCapture={releasePad}
        onContextMenu={stopMenu}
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

      <button
        type="button"
        aria-label="Saltar. Mantén pulsado para flotar"
        aria-pressed={jumping}
        onPointerDown={event => {
          event.preventDefault();
          event.currentTarget.setPointerCapture?.(event.pointerId);
          jumpers.current.add(event.pointerId);
          refresh();
        }}
        onPointerUp={releaseJump}
        onPointerCancel={releaseJump}
        onLostPointerCapture={releaseJump}
        onContextMenu={stopMenu}
        className={`absolute bottom-6 right-4 sm:right-8 size-28 sm:size-32 rounded-full border-4 border-white shadow-xl bg-emerald-500 text-white flex items-center justify-center touch-none ${
          jumping ? 'scale-95 brightness-90' : ''
        }`}
      >
        <ArrowBigUp size={72} fill="currentColor" aria-hidden />
      </button>
    </div>
  );
}
