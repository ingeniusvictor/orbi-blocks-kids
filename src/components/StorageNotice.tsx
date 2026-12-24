/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Aviso para el adulto cuando una creación no quedó guardada. No interrumpe el juego:
 * se puede seguir construyendo, y desaparece solo cuando el guardado vuelve a funcionar.
 */

import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { OrbiKidsButton, OrbiKidsModal } from './OrbiKidsComponents';

interface StorageNoticeProps {
  /** Vuelve a intentar; resuelve `true` si esta vez quedó guardado. */
  onRetry: () => Promise<boolean>;
  className?: string;
}

export function StorageNotice({ onRetry, className = '' }: StorageNoticeProps) {
  const [open, setOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [stillFailing, setStillFailing] = useState(false);

  const retry = async () => {
    setRetrying(true);
    const saved = await onRetry();
    setRetrying(false);
    setStillFailing(!saved);
    if (saved) setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        role="alert"
        onClick={() => { setStillFailing(false); setOpen(true); }}
        className={`h-12 px-4 rounded-full bg-rose-600 border-4 border-white shadow-xl text-white font-display font-black text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer active:scale-95 transition-transform ${className}`}
      >
        <TriangleAlert size={22} aria-hidden />
        <span>No se guardó</span>
      </button>

      <OrbiKidsModal isOpen={open} onClose={() => setOpen(false)} title="Esto no quedó guardado">
        <div className="flex flex-col gap-4 text-center">
          <p>
            Se puede seguir jugando, pero <strong>lo construido se perderá al cerrar el juego</strong>.
          </p>
          <p className="text-sm">
            Suele pasar en una ventana privada o cuando al dispositivo le queda poco espacio.
          </p>
          {stillFailing && <p role="status" className="font-bold text-rose-700">Todavía no se puede guardar.</p>}
          <div className="flex justify-center gap-3">
            <OrbiKidsButton color="verde_hoja" size="md" onClick={retry} disabled={retrying}>Intentar otra vez</OrbiKidsButton>
            <OrbiKidsButton color="gris_suave" size="md" onClick={() => setOpen(false)}>Seguir jugando</OrbiKidsButton>
          </div>
        </div>
      </OrbiKidsModal>
    </>
  );
}
