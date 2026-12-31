/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Botón Atrás de Android: cierra lo último que se abrió. Si no hay nada abierto, la app decide.
 */

import { useEffect, useRef } from 'react';

const open: { current: () => void }[] = [];

/** Cierra lo de más arriba. `false` si ya se estaba en la portada. */
export function goBack(): boolean {
  const top = open[open.length - 1];
  top?.current();
  return !!top;
}

/** Mientras `isOpen`, Atrás llama a `onBack`. Lo que se abre después queda por encima. */
export function useBack(isOpen: boolean, onBack: () => void): void {
  const handler = useRef(onBack);
  handler.current = onBack;
  useEffect(() => {
    if (!isOpen) return;
    open.push(handler);
    return () => { open.splice(open.lastIndexOf(handler), 1); };
  }, [isOpen]);
}
