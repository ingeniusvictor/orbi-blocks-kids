/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Qué se busca en este paseo. Un toque pide una pista; al encontrarla, el botón se ilumina.
 */

import { useState } from 'react';
import { Search } from 'lucide-react';
import { Party } from '../../components/Party';
import { PortalWorld } from '../multiverse/worlds';
import { WORLD_ICONS } from '../multiverse/worldIcons';

interface SparkBadgeProps {
  world: PortalWorld;
  found: boolean;
  onHint: () => void;
}

/** La misma cara de la chispa 3D, en dibujo plano. */
export function SparkFace({ world, size }: { world: PortalWorld; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="21" fill={world.hex} stroke="#ffffff" strokeWidth="3" />
      <ellipse cx="17" cy="21" rx="3.4" ry="5" fill="#10131f" />
      <ellipse cx="31" cy="21" rx="3.4" ry="5" fill="#10131f" />
      <circle cx="18.2" cy="19" r="1.4" fill="#ffffff" />
      <circle cx="32.2" cy="19" r="1.4" fill="#ffffff" />
      <path d="M17 30 Q24 37 31 30" fill="none" stroke="#10131f" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SparkBadge({ world, found, onHint }: SparkBadgeProps) {
  const [celebrated, setCelebrated] = useState(false);
  const Icon = WORLD_ICONS[world.id];
  return (
    <>
      {found ? (
        <div role="img" aria-label={`Chispa de ${world.name}, encontrada`} className="absolute top-3 right-3 z-40 size-20 rounded-full bg-white border-4 border-amber-300 shadow-xl flex items-center justify-center">
          <SparkFace world={world} size={60} />
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Busca la chispa de ${world.name}. Toca para una pista`}
          onClick={onHint}
          className="absolute top-3 right-3 z-40 size-20 rounded-full bg-white border-4 border-white shadow-xl flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
        >
          <span style={{ backgroundColor: world.hex, color: world.textColor }} className="size-[60px] rounded-full opacity-60 flex items-center justify-center">
            <Icon size={34} aria-hidden />
          </span>
          <span className="absolute -bottom-1 -left-1 size-9 rounded-full bg-indigo-600 text-white border-2 border-white flex items-center justify-center">
            <Search size={20} strokeWidth={3.5} aria-hidden />
          </span>
        </button>
      )}
      {found && !celebrated && (
        <Party picture={<SparkFace world={world} size={140} />} onEnd={() => setCelebrated(true)}>¡Encontraste a {world.name}!</Party>
      )}
    </>
  );
}
