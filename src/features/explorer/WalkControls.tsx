/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mandos para pasear con ENERGY: un disco para caminar y un botón para saltar. También se lo puede
 * llevar con el dedo o tocar el lugar adonde ir. Sin texto obligatorio, y además con teclado.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowBigUp } from 'lucide-react';
import { BackToBuildButton, HoldButton, RideButton, ThumbPad, useFingers } from '../livingBuilds/playControls';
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
/** Un toque más quieto y corto que esto es «ven aquí»; si no, es mirar alrededor o una mano apoyada. */
const STILL_PX = 14;
const TAP_MS = 1500;
/** ENERGY se toma aunque el dedo caiga un poco al lado. */
const GRAB_PX = 46;
const TAP_JUMP = -1;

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
  const touch = useRef<{ id: number; x: number; from: { x: number; y: number }; at: number; still: boolean; isEnergy: boolean } | null>(null);
  const world = useRef<HTMLDivElement>(null);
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
      touch.current = null;
      input.current.lead = null;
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

  const place = (event: { clientX: number; clientY: number }) => {
    const box = world.current!.getBoundingClientRect();
    return { box, x: (event.clientX - box.left) / (box.width || 1) * 2 - 1, y: 1 - (event.clientY - box.top) / (box.height || 1) * 2 };
  };
  const isOnEnergy = (event: { clientX: number; clientY: number }) => {
    const { seen } = input.current;
    const { box, x, y } = place(event);
    return !!seen && Math.hypot((x - seen.x) * box.width / 2, (y - seen.y) * box.height / 2) < Math.max(GRAB_PX, seen.reach * box.height / 2);
  };
  const fingers = useFingers({
    onDrag: event => {
      const finger = touch.current;
      if (finger?.id !== event.pointerId) return;
      finger.still &&= Math.hypot(event.clientX - finger.from.x, event.clientY - finger.from.y) < STILL_PX;
      if (finger.isEnergy) {
        const { x, y } = place(event);
        if (!finger.still) input.current.lead = { x, y };
      } else input.current.look += (event.clientX - finger.x) * LOOK_PER_PIXEL;
      finger.x = event.clientX;
    },
    onRelease: (pointerId, event) => {
      const finger = touch.current;
      if (finger?.id !== pointerId) return;
      touch.current = null;
      input.current.lead = null;
      if (event?.type !== 'pointerup' || !finger.still || event.timeStamp - finger.at > TAP_MS) return;
      if (!finger.isEnergy) {
        const { x, y } = place(event);
        input.current.goTo = { x, y };
        return;
      }
      // Tocarlo a él lo hace dar un salto
      jumpers.current.add(TAP_JUMP);
      refresh();
      setTimeout(() => { if (jumpers.current.delete(TAP_JUMP)) refresh(); }, 140);
    }
  });

  return (
    <div className="absolute inset-0 z-30 select-none" role="group" aria-label="Pasear con ENERGY">
      {/* Arrastrar a ENERGY lo lleva, tocar el suelo lo manda ahí y arrastrar lo demás mira alrededor */}
      <div
        ref={world}
        className="absolute inset-0 touch-none"
        data-testid="mirar"
        onPointerDown={event => {
          if (touch.current) return;
          fingers.current.add(event.pointerId);
          const { clientX: x, clientY: y } = event;
          touch.current = { id: event.pointerId, x, from: { x, y }, at: event.timeStamp, still: true, isEnergy: isOnEnergy(event) };
        }}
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
