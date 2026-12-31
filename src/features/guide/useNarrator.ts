/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dice varias frases seguidas, cada una con su voz, y avisa al terminar. Con las voces apagadas, o en
 * un aparato que no puede hablar, espera lo que se tarda en leerlas.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { getReadingTime, say, stopTalking } from '../heroTalk/heroVoice';
import { Line } from '../heroTalk/lessons';

export interface Said { voice: string; line: Line }

const BREATH_MS = 260;

export interface Narrator {
  speaking: boolean;
  /** Lo que se está diciendo, o lo último que se dijo. */
  said: Said | null;
  tell: (sayings: readonly Said[], then?: () => void) => void;
  hush: () => void;
  /** Todavía le quedan cosas por decir. */
  isTalking: () => boolean;
}

export function useNarrator(): Narrator {
  const [speaking, setSpeaking] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);
  const turn = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const talks = useRef(false);

  const hush = useCallback(() => {
    turn.current++;
    window.clearTimeout(timer.current);
    if (talks.current) stopTalking();
    talks.current = false;
    setSpeaking(false);
  }, []);

  const tell = useCallback((sayings: readonly Said[], then?: () => void) => {
    const mine = ++turn.current;
    window.clearTimeout(timer.current);
    talks.current = true;
    const next = (i: number) => {
      if (mine !== turn.current) return;
      const saying = sayings[i];
      if (!saying) {
        talks.current = false;
        setSpeaking(false);
        then?.();
        return;
      }
      setSaid(saying);
      const wait = (ms: number) => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => next(i + 1), ms);
      };
      // Si la voz se queda muda a medio camino, igual se sigue
      wait(getReadingTime(saying.line.text) + 6000);
      let heard = false;
      void say(saying.voice, saying.line, now => {
        if (mine !== turn.current) return;
        if (now) {
          heard = true;
          setSpeaking(true);
        } else wait(heard ? BREATH_MS : getReadingTime(saying.line.text));
      });
    };
    next(0);
  }, []);

  const isTalking = useCallback(() => talks.current, []);
  useEffect(() => hush, [hush]);
  return { speaking, said, tell, hush, isTalking };
}
