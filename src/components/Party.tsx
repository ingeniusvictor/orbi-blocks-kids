/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Celebración breve en el centro. No detiene el juego ni pide nada.
 */

import { ReactNode, useEffect, useRef } from 'react';

const PARTY_MS = 3600;

/** `low`: más abajo, si arriba alguien está hablando. */
export function Party({ picture, children, onEnd, low }: { picture: ReactNode; children: ReactNode; onEnd: () => void; low?: boolean }) {
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);
  useEffect(() => {
    const timer = setTimeout(() => end.current(), PARTY_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className={`absolute inset-0 z-30 flex flex-col items-center gap-1 pointer-events-none ${low ? 'justify-end pb-24' : 'justify-start pt-[14%]'}`}>
      <span className={`orbi-core-lit block text-amber-500 drop-shadow-xl ${low ? '[@media(max-height:480px)]:hidden max-[480px]:hidden' : ''}`}>{picture}</span>
      <span className={`px-6 py-2 rounded-full bg-white border-4 border-amber-300 shadow-xl font-display font-black text-2xl text-indigo-950 ${low ? '[@media(max-width:480px)_and_(max-height:700px)]:hidden' : ''}`}>{children}</span>
    </div>
  );
}
