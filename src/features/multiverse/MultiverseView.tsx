/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Elegir un mundo sin leer: se arrastra o se tocan las flechas, y el botón verde viaja.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, House, Rocket, Star } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { soundManager } from '../../shared/audio/SoundManager';
import { readLitWorlds } from '../missions/missionProgress';
import { SparkFace } from '../sparks/SparkBadge';
import { readFoundSparks } from '../sparks/sparkProgress';
import { MultiverseScene } from './MultiverseScene';
import { WORLD_ICONS } from './worldIcons';
import { PORTAL_WORLDS } from './worlds';

const ROUND = 'rounded-full border-4 border-white shadow-xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer';

interface MultiverseViewProps {
  /** Mundo del taller desde el que se vuelve, para encontrarlo adelante. */
  startWorldId?: string | null;
  onTravel: (worldId: string) => void;
  onBack: () => void;
}

export default function MultiverseView({ startWorldId, onTravel, onBack }: MultiverseViewProps) {
  const calm = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<MultiverseScene | null>(null);
  const [lit] = useState(readLitWorlds);
  const [sparks] = useState(readFoundSparks);
  const [index, setIndex] = useState(() => Math.max(0, PORTAL_WORLDS.findIndex(world => world.worldId === startWorldId)));
  const [leaving, setLeaving] = useState(false);
  const world = PORTAL_WORLDS[index];
  const Icon = WORLD_ICONS[world.id];

  const goTo = useCallback((next: number) => {
    soundManager.playPick();
    setIndex(next);
    sceneRef.current?.focus(next);
  }, []);

  const travel = useCallback((to: number) => {
    soundManager.playCelebration();
    setLeaving(true);
    const arrive = () => onTravel(PORTAL_WORLDS[to].worldId);
    if (sceneRef.current) sceneRef.current.travel(arrive);
    else arrive();
  }, [onTravel]);

  // La escena se crea una vez y usa siempre lo último que se eligió
  const latest = useRef({ index, goTo, travel });
  useEffect(() => { latest.current = { index, goTo, travel }; });

  useEffect(() => {
    if (!hostRef.current) return;
    try {
      sceneRef.current = new MultiverseScene(hostRef.current, {
        calm,
        lit,
        sparks,
        start: latest.current.index,
        onFocus: setIndex,
        // Tocar la isla de adelante viaja; tocar otra, la acerca
        onEnter: touched => touched === latest.current.index ? latest.current.travel(touched) : latest.current.goTo(touched)
      });
    } catch {
      sceneRef.current = null; // Sin WebGL se elige con los botones
    }
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [calm, lit, sparks]);

  const step = (by: number) => goTo((index + by + PORTAL_WORLDS.length) % PORTAL_WORLDS.length);

  return (
    <div className="fixed inset-0 overflow-hidden bg-gradient-to-b from-[#0b1046] to-[#8a5cf0] select-none">
      <div ref={hostRef} className="absolute inset-0" />

      <div className={`absolute inset-0 pointer-events-none [&_button]:pointer-events-auto transition-opacity ${leaving ? 'opacity-0' : ''}`}>
        <button type="button" aria-label="Volver" onClick={onBack} className={`${ROUND} absolute top-3 left-3 size-16 bg-white text-indigo-700`}>
          <House size={32} aria-hidden />
        </button>

        <button type="button" aria-label="Mundo anterior" onClick={() => step(-1)} className={`${ROUND} absolute left-3 top-[42%] size-16 md:size-20 bg-white/90 text-indigo-700`}>
          <ChevronLeft size={48} strokeWidth={3.5} aria-hidden />
        </button>
        <button type="button" aria-label="Mundo siguiente" onClick={() => step(1)} className={`${ROUND} absolute right-3 top-[42%] size-16 md:size-20 bg-white/90 text-indigo-700`}>
          <ChevronRight size={48} strokeWidth={3.5} aria-hidden />
        </button>

        <div className="absolute inset-x-0 bottom-0 pb-4 px-3 flex flex-col items-center gap-3">
          <div className="flex flex-col [@media(max-height:480px)]:flex-row items-center gap-3">
            <h1
              aria-live="polite"
              style={{ backgroundColor: world.hex, color: world.textColor }}
              className="px-6 py-2 rounded-full border-4 border-white shadow-xl font-display font-black text-2xl md:text-4xl tracking-wide flex items-center gap-3"
            >
              <Icon size={32} aria-hidden />
              {world.name}
              {lit.has(world.id) && <Star size={30} fill="#FFFFFF" role="img" aria-label="Núcleo encendido" />}
              {sparks.has(world.id) && <span role="img" aria-label="Chispa encontrada"><SparkFace world={world} size={36} /></span>}
            </h1>

            <button
              type="button"
              aria-label={`Viajar a ${world.name}`}
              disabled={leaving}
              onClick={() => travel(index)}
              className={`${ROUND} h-20 [@media(max-height:480px)]:h-16 px-10 gap-3 bg-emerald-500 text-white font-display font-black text-2xl md:text-3xl`}
            >
              <Rocket size={40} aria-hidden />
              ¡VIAJAR!
            </button>
          </div>

          <div role="group" aria-label="Todos los mundos" className="flex flex-wrap justify-center gap-1.5 max-w-[22rem] md:max-w-none">
            {PORTAL_WORLDS.map((option, i) => {
              const OptionIcon = WORLD_ICONS[option.id];
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-label={option.name}
                  aria-pressed={i === index}
                  onClick={() => goTo(i)}
                  style={{ backgroundColor: option.hex, color: option.textColor }}
                  className={`relative size-12 rounded-full border-4 flex items-center justify-center cursor-pointer transition-transform active:scale-90 ${i === index ? 'border-white scale-110' : 'border-white/40'}`}
                >
                  <OptionIcon size={22} aria-hidden />
                  {lit.has(option.id) && <Star size={18} fill="#FFE04A" className="absolute -top-2 -right-2 text-amber-600" aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Destello del color del mundo: crece despacio y lo continúa la llegada al taller */}
      {!calm && (
        <div
          aria-hidden="true"
          style={{ backgroundColor: world.hex }}
          className={`absolute left-1/2 top-[42%] size-[250vmax] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-transform duration-[650ms] delay-[450ms] ease-in ${leaving ? 'scale-100' : 'scale-0'}`}
        />
      )}
    </div>
  );
}
