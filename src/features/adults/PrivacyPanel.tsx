/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La política de privacidad, dentro del juego y sin internet. El texto es uno solo: la página
 * `privacidad.html`, que también queda publicada en la web.
 */

import { useState } from 'react';
import { Info } from 'lucide-react';
import { OrbiKidsButton, OrbiKidsModal } from '../../components/OrbiKidsComponents';
import { soundManager } from '../../shared/audio/SoundManager';

export const PRIVACY_PAGE = '/privacidad.html';

/** Solo la parte en español: la página además trae la versión en inglés. */
export function readPolicy(page: string): string | null {
  return new DOMParser().parseFromString(page, 'text/html').getElementById('politica')?.innerHTML ?? null;
}

async function loadPolicy(): Promise<string | null> {
  try {
    const answer = await fetch(PRIVACY_PAGE);
    return answer.ok ? readPolicy(await answer.text()) : null;
  } catch {
    return null;
  }
}

export function PrivacyPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [policy, setPolicy] = useState<string | null>(null);

  const open = async () => {
    soundManager.playPick();
    setPolicy(await loadPolicy());
    setIsOpen(true);
  };

  return (
    <section aria-label="Privacidad" className="bg-amber-50 p-4 rounded-2xl border border-amber-100 text-sm">
      <h3 className="font-display font-bold text-amber-900 flex items-center gap-1.5 mb-2">
        <Info size={18} className="text-amber-500" />
        <span>Privacidad</span>
      </h3>
      <ul className="list-disc list-inside space-y-1.5 text-amber-800 text-xs">
        <li><strong>Todo queda aquí:</strong> las creaciones se guardan solo en este dispositivo.</li>
        <li><strong>Sin datos personales:</strong> no pedimos correo, nombre, fotos ni perfiles.</li>
        <li><strong>Sin sorpresas:</strong> no hay anuncios, compras, chat ni enlaces a otras páginas.</li>
      </ul>
      <OrbiKidsButton color="blanco" size="sm" className="mt-3" onClick={open}>Política de privacidad</OrbiKidsButton>
      <OrbiKidsModal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Privacidad">
        {policy
          ? <div className="orbi-policy max-h-[min(60vh,calc(100vh-15rem))] overflow-y-auto pr-2 text-left text-sm text-amber-950" dangerouslySetInnerHTML={{ __html: policy }} />
          : <p className="text-sm text-amber-950">No se pudo abrir el texto. También está en orbi-blocks-kids.vercel.app/privacidad.html</p>}
        <div className="mt-4 flex justify-center">
          <OrbiKidsButton color="verde_hoja" size="sm" onClick={() => setIsOpen(false)}>Cerrar</OrbiKidsButton>
        </div>
      </OrbiKidsModal>
    </section>
  );
}
