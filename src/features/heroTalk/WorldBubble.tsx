/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El globo de palabras de un héroe o de un vecino. Con dibujo cuando propone algo: así se entiende
 * sin leer. El de un pedido se puede tocar para oírlo otra vez.
 */

import { ReactNode } from 'react';
import { BuildThumbnail } from '../../components/BuildThumbnail';
import { LessonPicture } from './LessonPicture';
import { LessonPage } from './lessons';

export interface Saying { text: string; picture?: LessonPage['picture']; /** Foto de una figura lista. */ photo?: string }

export function WorldBubble({ saying: { text, picture, photo }, hex, onAgain }: { saying: Saying; hex: string; onAgain?: () => void }) {
  const content: ReactNode = (
    <>
      {picture && (
        <span className="mx-auto mb-1 block h-20 aspect-[4/3] overflow-hidden rounded-xl bg-sky-50">
          {typeof picture === 'string' ? <LessonPicture name={picture} /> : <BuildThumbnail blocks={picture} backgroundColor="#eaf6ff" />}
        </span>
      )}
      {photo && <img src={photo} alt="" draggable={false} width={320} height={240} className="mx-auto mb-1 block h-20 w-auto rounded-xl bg-sky-50" />}
      <span className="block text-center font-display text-sm font-black leading-tight text-indigo-950">{text}</span>
      <span className="orbi-bubble-tail" style={{ borderColor: hex }} aria-hidden="true" />
    </>
  );
  const look = 'orbi-bubble relative block w-max max-w-[min(15rem,60vw)] rounded-3xl border-4 bg-white/95 px-3 py-2 shadow-xl';
  return onAgain
    ? <button key={text} type="button" data-testid="world-bubble" aria-label={`${text} Tocar para escuchar otra vez`} onClick={onAgain} className={`${look} pointer-events-auto cursor-pointer active:scale-95`} style={{ borderColor: hex }}>{content}</button>
    : <div key={text} role="status" data-testid="world-bubble" className={look} style={{ borderColor: hex }}>{content}</div>;
}
