/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La mano que muestra cómo se hace: toca un botón, lleva una pieza a su lugar o pasa el dedo por el
 * suelo. Solo muestra: no recibe toques ni tapa los del niño.
 */

import { RefObject, useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Cue, Target } from './skills';

export interface ScreenSpot { x: number; y: number }

interface GuideHandProps {
  cue: Cue;
  /** Dónde se ve ahora el lugar de la mesa, en la pantalla. */
  spotRef: RefObject<ScreenSpot | null>;
}

interface Place { x: number; y: number; box?: DOMRect }

function find(target: Target, spotRef: RefObject<ScreenSpot | null>): Place | null {
  if (target === 'spot') return spotRef.current;
  for (const element of document.querySelectorAll(target)) {
    const box = element.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
  }
  return null;
}

/** ¿Hay algo que señalar ahora en la pantalla? */
export const canPoint = ({ at }: Cue): boolean => at === 'spot' || find(at, { current: null }) !== null;

const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

export function GuideHand({ cue, spotRef }: GuideHandProps) {
  const hand = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const { gesture, at, to } = cue;
  /** Con un dedo en la pantalla, la mano se aparta. */
  const awayUntil = useRef(0);
  useEffect(() => {
    const down = () => { awayUntil.current = Infinity; };
    const up = () => { awayUntil.current = performance.now() + 500; };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const from = performance.now() < awayUntil.current ? null : find(at, spotRef);
      const end = to ? find(to, spotRef) : null;
      if (!hand.current || !ring.current) return;
      hand.current.style.opacity = from ? '1' : '0';
      ring.current.style.opacity = from?.box ? '1' : '0';
      if (!from) return;
      if (from.box) {
        const { x, y, width, height } = from.box;
        Object.assign(ring.current.style, {
          transform: `translate(${x - 7}px, ${y - 7}px)`, width: `${width + 14}px`, height: `${height + 14}px`,
          borderRadius: Math.abs(width - height) < 6 && width < 200 ? '9999px' : '1.4rem'
        });
      }
      const time = (performance.now() - start) / 1000;
      let [x, y, press] = [from.x, from.y, 0];
      if (calm) {
        if (end) [x, y] = [(from.x + end.x) / 2, (from.y + end.y) / 2];
      } else if (gesture === 'drag' && end) {
        // Aprieta, lleva, suelta y vuelve a empezar
        const t = time % 2.9;
        const move = smooth((t - 0.45) / 1.35);
        x += (end.x - from.x) * move;
        y += (end.y - from.y) * move - Math.sin(move * Math.PI) * 26;
        press = t > 0.25 && t < 2 ? 1 : 0;
        hand.current.style.opacity = String(1 - smooth((t - 2.35) / 0.4));
      } else if (gesture === 'swipe') {
        const t = time % 3;
        x += Math.sin(t / 3 * Math.PI * 2) * Math.min(120, window.innerWidth * 0.16);
        press = 1;
      } else {
        press = smooth(Math.sin(time * 4.4) * 1.6);
        y += (1 - press) * 16;
        x += (1 - press) * 8;
      }
      hand.current.style.transform = `translate(${x}px, ${y}px) scale(${1 - press * 0.1})`;
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [gesture, at, to, calm, spotRef]);

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none" aria-hidden="true" data-testid="guide-hand">
      <div ref={ring} className="orbi-guide-ring absolute left-0 top-0 border-[5px] border-amber-400" style={{ opacity: 0 }} />
      <div ref={hand} className="absolute left-0 top-0 origin-top-left" style={{ opacity: 0 }}>
        <svg viewBox="0 0 64 72" width={74} height={83} className="-ml-[25px] -mt-[5px] drop-shadow-[0_5px_5px_#0007]">
          <path
            d="M16 9a6 6 0 0 1 12 0v22c1-2 9-2 10 2 2-2 9-1 9 3 3-2 9 0 9 5v11c0 11-7 17-18 17-9 0-13-4-17-11L9 42c-3-5 3-10 7-6z"
            fill="#fff" stroke="#312e81" strokeWidth="3.4" strokeLinejoin="round"
          />
          <path d="M28 31v9M38 33v8M47 36v6" stroke="#312e81" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    </div>
  );
}
