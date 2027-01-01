/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cómo se ve el juego en este aparato, y sus datos para pedir ayuda con una foto de la pantalla.
 */

import { useMemo, useState } from 'react';
import { Tablet } from 'lucide-react';
import { soundManager } from '../../shared/audio/SoundManager';
import { choosePicture, getPictureStep, PictureMode, PICTURE_STEPS, readFluidity } from '../../shared/device/fluidity';
import { readLastError, readTouches } from '../../shared/device/health';
import { isNativeApp } from '../../shared/device/nativeApp';
import VERSION from '../../../version.json';

const MODES: { id: PictureMode; name: string; help: string }[] = [
  { id: 'auto', name: 'Automática', help: 'Empieza con la mejor imagen y la aligera sola si hace falta.' },
  { id: 'nice', name: 'Más bonita', help: 'Siempre la mejor imagen, aunque vaya más lento.' },
  { id: 'fast', name: 'Más rápida', help: 'Imagen simple y sin sombras, para tabletas sencillas.' }
];

function getChip(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const chip = gl && String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return chip || 'sin 3D';
  } catch {
    return 'sin 3D';
  }
}

export function DevicePanel() {
  const [mode, setMode] = useState(() => readFluidity().mode);
  const chip = useMemo(getChip, []);
  const { fps } = readFluidity();
  const touches = readTouches();
  const agent = navigator.userAgent;
  const data = [
    ['Versión', `${VERSION.code} (${VERSION.name}) · ${isNativeApp() ? 'app' : 'web'}`],
    ['Pantalla', `${window.innerWidth} × ${window.innerHeight} · densidad ${Number((window.devicePixelRatio || 1).toFixed(2))}`],
    ['Chip gráfico', chip],
    ['Sistema', /Android [\d.]+/.exec(agent)?.[0] ?? navigator.platform],
    ['Motor web', /Chrome\/(\d+)/.exec(agent)?.[1] ?? 'otro'],
    ['Imagen', `paso ${getPictureStep() + 1} de ${PICTURE_STEPS.length}`],
    ['Fluidez', fps ? `${fps} cuadros por segundo` : 'se mide al construir'],
    ['Toques', `${touches.all} · ${touches.cut} cortados por el sistema · hasta ${touches.fingers} dedos`],
    ['Último error', readLastError() ?? 'ninguno']
  ];

  return (
    <section aria-label="Este aparato">
      <h2 className="font-display font-bold text-xl text-amber-900 border-b-2 border-amber-100 pb-2 mb-4 flex items-center gap-2">
        <Tablet size={20} className="text-sky-600" />
        <span>Este Aparato</span>
      </h2>
      <div role="radiogroup" aria-label="Calidad de imagen" className="grid gap-2 sm:grid-cols-3">
        {MODES.map(({ id, name, help }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mode === id}
            onClick={() => { soundManager.playPick(); choosePicture(id); setMode(id); }}
            className={`min-h-12 p-3 rounded-2xl border-2 text-left cursor-pointer ${mode === id ? 'bg-sky-100 border-sky-500' : 'bg-white border-amber-100'}`}
          >
            <span className="block font-display font-bold text-sm text-sky-950">{name}</span>
            <span className="block text-xs text-sky-900">{help}</span>
          </button>
        ))}
      </div>
      <dl className="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {data.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="font-bold">{name}</dt>
            <dd className="break-words min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-amber-800">Si algo se ve mal o va lento, una foto de este cuadro ayuda a arreglarlo. Estos datos no se envían a ninguna parte.</p>
    </section>
  );
}
