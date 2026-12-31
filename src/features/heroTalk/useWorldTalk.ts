/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que comentan el héroe y los vecinos mientras se construye: se oye, y se lee en un globo sobre
 * su cabeza. Son frases sueltas, espaciadas y sin respuesta, y nunca hablan dos a la vez.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BlockInstance } from '../../types';
import { HeroMoment } from '../heroes/livingHero';
import { getMission, getMissionProgress } from '../missions/missions';
import { NeighbourSaying } from '../neighbours/NeighbourTown';
import { getNeighbourLines, getWishPhoto } from '../neighbours/wishes';
import { NEIGHBOURS, prepareVoices, say, stopTalking } from './heroVoice';
import { getAllLines, getLine, getLesson, Line } from './lessons';
import { Saying } from './WorldBubble';

export interface WorldSaying extends Saying { who: 'hero' | 'neighbour'; /** Un pedido se queda hasta que se cumple o pasa. */ again?: () => void }

/** Lo que se tarda en leer en voz alta un globo, si nadie lo dice. */
const getReadingTime = (text: string) => 2200 + text.split(' ').length * 420;

export function useWorldTalk(worldId: string | undefined, blocks: BlockInstance[], quiet: boolean): {
  saying: WorldSaying | null;
  onHeroMoment: (moment: HeroMoment) => void;
  onNeighbourSays: (saying: NeighbourSaying | null) => void;
} {
  const [hero, setHero] = useState<WorldSaying | null>(null);
  const [neighbour, setNeighbour] = useState<WorldSaying | null>(null);
  const turn = useRef(0);
  const timers = useRef<{ hero?: number; neighbour?: number }>({});
  const speaking = useRef(false);
  const latest = useRef({ blocks, quiet });
  latest.current = { blocks, quiet };

  const hush = useCallback(() => {
    window.clearTimeout(timers.current.hero);
    window.clearTimeout(timers.current.neighbour);
    speaking.current = false;
    setHero(null);
    setNeighbour(null);
  }, []);

  useEffect(() => {
    const lesson = getLesson(worldId);
    if (worldId && lesson) {
      prepareVoices(worldId, getAllLines(lesson).filter(({ key }) => !/^p\d/.test(key)));
      prepareVoices(NEIGHBOURS, getNeighbourLines());
    }
    return () => { hush(); stopTalking(); };
  }, [worldId, hush]);

  // Al abrir la lección, o al empezar otra cosa, los globos se van
  useEffect(() => { if (quiet) hush(); }, [quiet, hush]);

  /** Lo dice y deja el globo hasta que termine. `stay`: el globo no se va solo. */
  const tell = useCallback((voice: string, line: Line, who: 'hero' | 'neighbour', clear: () => void, stay = false, pitch = 1) => {
    const leave = (wait: number) => {
      window.clearTimeout(timers.current[who]);
      if (!stay) timers.current[who] = window.setTimeout(clear, wait);
    };
    leave(getReadingTime(line.text));
    let spoken = false;
    void say(voice, line, now => {
      speaking.current = now;
      if (now) { spoken = true; leave(30_000); } else if (spoken) leave(1300);
    }, pitch);
  }, []);

  const onHeroMoment = useCallback((moment: HeroMoment) => {
    const lesson = getLesson(worldId);
    if (!worldId || !lesson || latest.current.quiet || speaking.current) return;
    const mission = getMission(worldId);
    // Si la idea del mundo ya está hecha, cuenta algo en vez de proponerla
    const done = !!mission && getMissionProgress(mission, latest.current.blocks) >= mission.goal;
    const what = moment === 'invite' && done ? 'fact' : moment;
    const line = getLine(lesson, what, turn.current++);
    setHero({ who: 'hero', text: line.text, picture: what === 'invite' ? lesson.pages.at(-1)!.picture : undefined });
    tell(worldId, line, 'hero', () => setHero(null));
  }, [worldId, tell]);

  const onNeighbourSays = useCallback((said: NeighbourSaying | null) => {
    window.clearTimeout(timers.current.neighbour);
    if (!said || latest.current.quiet) return setNeighbour(null);
    const { kind, key, text, wish, voice } = said;
    const clear = () => setNeighbour(null);
    const speak = () => tell(NEIGHBOURS, { key, text }, 'neighbour', clear, kind === 'wish', voice);
    setHero(null);
    setNeighbour({ who: 'neighbour', text, photo: wish && getWishPhoto(wish), again: kind === 'wish' ? speak : undefined });
    speak();
  }, [tell]);

  return { saying: hero ?? neighbour, onHeroMoment, onNeighbourSays };
}
