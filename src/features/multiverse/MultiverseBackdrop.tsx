/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { MultiverseScene } from './MultiverseScene';

/** El multiverso girando detrás de la portada. Sin WebGL queda el cielo pintado. */
export function MultiverseBackdrop({ calm, lit }: { calm: boolean; lit: ReadonlySet<string> }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [initialLit] = useState(lit);

  useEffect(() => {
    if (!hostRef.current) return;
    let scene: MultiverseScene;
    try {
      scene = new MultiverseScene(hostRef.current, { calm, lit: initialLit, showcase: true });
    } catch {
      return;
    }
    return () => scene.dispose();
  }, [calm, initialLit]);

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0 pointer-events-none" />;
}
