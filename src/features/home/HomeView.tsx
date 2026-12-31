/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { Play, FolderOpen, Rocket, Shield } from 'lucide-react';
import VERSION from '../../../version.json';
import { OrbiKidsButton, OrbiKidsIconButton, OrbiKidsModal } from '../../components/OrbiKidsComponents';
import { soundManager } from '../../shared/audio/SoundManager';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { readLitWorlds } from '../missions/missionProgress';
import { readFoundSparks } from '../sparks/sparkProgress';
import { MultiverseBackdrop } from '../multiverse/MultiverseBackdrop';
import { MULTIVERSE_ENABLED } from '../multiverse/worlds';

interface HomeViewProps {
  onStartConstruction: () => void;
  onGoToGallery: () => void;
  onGoToAdults: () => void;
  /** Sin él, la portada no ofrece el multiverso. */
  onGoToMultiverse?: () => void;
}

const LOGO = [
  { letter: 'O', hex: '#FF315A', edge: '#B3123A' },
  { letter: 'R', hex: '#FFB800', edge: '#B87700' },
  { letter: 'B', hex: '#168BFF', edge: '#0A55A8' },
  { letter: 'I', hex: '#22C55E', edge: '#117A3A' }
];

type GateStep = 'none' | 'hold' | 'shape_test' | 'success';

export default function HomeView({
  onStartConstruction,
  onGoToGallery,
  onGoToAdults,
  onGoToMultiverse,
}: HomeViewProps) {
  const isReducedMotion = useReducedMotion();
  const [lit] = useState(readLitWorlds);
  const [sparks] = useState(readFoundSparks);
  
  // Parent Gate States
  const [gateStep, setGateStep] = useState<GateStep>('none');
  const [holdProgress, setHoldProgress] = useState(0);
  const [selectedShapes, setSelectedShapes] = useState<string[]>([]);
  
  const holdTimer = useRef<number | null>(null);
  const progressInterval = useRef<number | null>(null);

  // Target shapes for parental lock verification
  const targetShapes = ['círculo', 'triángulo']; // Circle 🔴 and Triangle 🔺
  
  const availableShapes = [
    { id: 'círculo', icon: '🔴', label: 'Círculo Rojo' },
    { id: 'cuadrado', icon: '🟦', label: 'Cuadrado Azul' },
    { id: 'triángulo', icon: '🔺', label: 'Triángulo Rojo' },
    { id: 'estrella', icon: '⭐', label: 'Estrella Dorada' },
  ];

  // Sound manager lazy setup on first user click
  const handleBuildClick = () => {
    soundManager.playCelebration();
    onStartConstruction();
  };

  const handleGalleryClick = () => {
    soundManager.playPick();
    onGoToGallery();
  };

  const handleAdultsClick = () => {
    soundManager.playPick();
    setGateStep('hold');
    setHoldProgress(0);
    setSelectedShapes([]);
  };

  // Parental Gate Logic
  const startHold = () => {
    soundManager.init();
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (progressInterval.current) window.clearInterval(progressInterval.current);

    setHoldProgress(0);

    progressInterval.current = window.setInterval(() => {
      setHoldProgress((p) => {
        if (p >= 100) {
          if (progressInterval.current) window.clearInterval(progressInterval.current);
          return 100;
        }
        return p + 4; // increment progress
      });
    }, 100);

    holdTimer.current = window.setTimeout(() => {
      soundManager.playSave();
      setGateStep('shape_test');
      setSelectedShapes([]);
      if (progressInterval.current) window.clearInterval(progressInterval.current);
    }, 2500); // 2.5 seconds hold
  };

  const cancelHold = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (progressInterval.current) window.clearInterval(progressInterval.current);
    setHoldProgress(0);
  };

  const handleShapeSelect = (shapeId: string) => {
    soundManager.playPick();
    const newSelected = [...selectedShapes, shapeId];
    setSelectedShapes(newSelected);

    // Verify if we have pressed two shapes
    if (newSelected.length === 2) {
      if (newSelected[0] === targetShapes[0] && newSelected[1] === targetShapes[1]) {
        // Success!
        soundManager.playCelebration();
        setGateStep('none');
        onGoToAdults();
      } else {
        // Failed
        soundManager.playError();
        // Reset sequence
        setSelectedShapes([]);
        setGateStep('hold');
        setHoldProgress(0);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (holdTimer.current) window.clearTimeout(holdTimer.current);
      if (progressInterval.current) window.clearInterval(progressInterval.current);
    };
  }, []);

  return (
    <div className={`min-h-full h-full w-full relative overflow-hidden flex flex-col justify-between p-4 md:p-8 select-none ${
      MULTIVERSE_ENABLED ? 'bg-gradient-to-b from-[#0b1046] to-[#8a5cf0]' : 'bg-gradient-to-b from-sky-300 to-emerald-200'
    }`}>
      {MULTIVERSE_ENABLED && <MultiverseBackdrop calm={isReducedMotion} lit={lit} sparks={sparks} />}

      <header className="relative w-full flex justify-between items-start max-w-6xl mx-auto">
        <span className="font-display font-black text-xs md:text-sm text-white/90 tracking-[0.2em] uppercase pt-4 pl-2">
          ORBI Ecosystem
        </span>
        <OrbiKidsIconButton
          icon={<Shield size={22} />}
          color="blanco"
          onClick={handleAdultsClick}
          title="Zona de adultos"
          aria-label="Zona de adultos"
        />
      </header>

      <main className="relative flex-1 min-h-0 flex flex-col items-center justify-between text-center w-full max-w-5xl mx-auto">
        <div className="flex flex-col items-center gap-2 [@media(max-height:480px)]:gap-1">
          <div className="flex gap-1.5 md:gap-2" role="img" aria-label="ORBI">
            {LOGO.map(({ letter, hex, edge }) => (
              <span
                key={letter}
                aria-hidden="true"
                style={{ backgroundColor: hex, boxShadow: `inset 0 3px 0 rgb(255 255 255 / 0.55), 0 7px 0 ${edge}, 0 12px 18px rgb(8 10 40 / 0.45)` }}
                className="size-14 md:size-20 [@media(max-height:480px)]:size-11 rounded-2xl md:rounded-3xl [@media(max-height:480px)]:rounded-xl flex items-center justify-center font-display font-black text-4xl md:text-6xl [@media(max-height:480px)]:text-3xl text-white [text-shadow:0_2px_0_rgb(15_23_42_/_0.35)]"
              >
                {letter}
              </span>
            ))}
          </div>
          <h1 className="font-display font-black text-4xl md:text-6xl [@media(max-height:480px)]:text-3xl text-white tracking-tight leading-none uppercase mt-4 [@media(max-height:480px)]:mt-2 [text-shadow:0_4px_0_#4527a0,0_8px_22px_rgb(8_10_40_/_0.6)]">
            BLOCKS KIDS
          </h1>
        </div>

        <div className="flex flex-col items-center gap-3 w-full max-w-md landscape:max-w-none landscape:flex-row landscape:justify-center [&_button]:whitespace-nowrap landscape:[&_button]:w-auto">
          <OrbiKidsButton
            color="verde_hoja"
            size="xl"
            onClick={handleBuildClick}
            className="w-full md:w-auto py-5 shadow-xl"
          >
            <Play size={30} fill="currentColor" />
            <span>¡A CONSTRUIR!</span>
          </OrbiKidsButton>

          {MULTIVERSE_ENABLED && onGoToMultiverse && (
            <button
              type="button"
              onClick={() => { soundManager.playPick(); onGoToMultiverse(); }}
              className="w-full md:w-auto px-8 py-5 rounded-3xl bg-violet-600 hover:bg-violet-500 border-t-2 border-x-2 border-b-6 border-violet-900 text-white font-display font-black text-xl md:text-2xl shadow-xl flex items-center justify-center gap-3 cursor-pointer active:translate-y-1 transition-transform"
            >
              <Rocket size={30} aria-hidden />
              <span>MULTIVERSO</span>
            </button>
          )}

          <OrbiKidsButton
            color="amarillo"
            size="lg"
            onClick={handleGalleryClick}
            className="w-full md:w-auto py-5 shadow-lg flex items-center justify-center gap-2"
          >
            <FolderOpen size={24} />
            <span>Mis Creaciones</span>
          </OrbiKidsButton>
        </div>
      </main>

      <p className="absolute bottom-2 right-3 z-10 font-bold text-xs text-white/70">Versión {VERSION.code}</p>
      <footer className="relative w-full text-center pt-3 [@media(max-height:480px)]:hidden">
        <p className="font-display font-bold text-sm text-white/85">“Imagina. Construye. Juega.”</p>
      </footer>

      {/* ADULT LOCK GATES (Verified parental modal) */}
      <OrbiKidsModal
        isOpen={gateStep !== 'none'}
        onClose={() => setGateStep('none')}
        title="🔒 Entrada para Adultos"
      >
        {gateStep === 'hold' && (
          <div className="flex flex-col items-center gap-5 p-2">
            <p className="text-sm font-bold text-amber-900 text-center leading-relaxed">
              Para entrar a los ajustes de sonido, música y créditos, mantén presionado el candado de abajo hasta llenarlo.
            </p>
            
            <div className="relative w-28 h-28 flex items-center justify-center select-none">
              {/* Anillo de progreso: está dibujado sobre el candado y no debe quedarse con sus toques */}
              <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r="48"
                  fill="transparent"
                  stroke="#FED7AA"
                  strokeWidth="8"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="48"
                  fill="transparent"
                  stroke="#EA580C"
                  strokeWidth="8"
                  strokeDasharray={2 * Math.PI * 48}
                  strokeDashoffset={2 * Math.PI * 48 * (1 - holdProgress / 100)}
                  strokeLinecap="round"
                />
              </svg>

              {/* Padlock button */}
              <button
                onMouseDown={startHold}
                onMouseUp={cancelHold}
                onMouseLeave={cancelHold}
                onTouchStart={startHold}
                onTouchEnd={cancelHold}
                onTouchCancel={cancelHold}
                onContextMenu={(e) => e.preventDefault()}
                className="w-20 h-20 bg-amber-500 border-4 border-amber-600 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer select-none text-white font-extrabold text-4xl"
                aria-label="Mantener para desbloquear"
              >
                🔒
              </button>
            </div>
            
            <span className="text-xs font-black text-amber-800">
              {holdProgress > 0 ? '¡Sigue pulsando!' : 'Mantén presionado...'}
            </span>
          </div>
        )}

        {gateStep === 'shape_test' && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm font-extrabold text-amber-950 text-center bg-amber-100 p-3 rounded-2xl border-2 border-amber-200">
              Pregunta de Seguridad:<br />
              Toca el <strong className="text-red-500">Círculo Rojo 🔴</strong> y luego el <strong className="text-red-500">Triángulo Rojo 🔺</strong>.
            </p>

            <div className="grid grid-cols-2 gap-3 w-full max-w-xs my-2">
              {availableShapes.map((shape) => (
                <button
                  key={shape.id}
                  onClick={() => handleShapeSelect(shape.id)}
                  className="p-4 bg-white hover:bg-amber-100 border-3 border-amber-200 hover:border-amber-400 rounded-2xl flex flex-col items-center gap-1.5 transition-all active:scale-95 shadow-sm cursor-pointer"
                >
                  <span className="text-3xl">{shape.icon}</span>
                  <span className="text-xs font-black text-amber-900">{shape.label}</span>
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              {selectedShapes.map((id, index) => {
                const shape = availableShapes.find(s => s.id === id);
                return (
                  <span key={index} className="text-2xl animate-ping">
                    {shape?.icon}
                  </span>
                );
              })}
            </div>

            <OrbiKidsButton
              color="gris_suave"
              size="sm"
              onClick={() => setGateStep('none')}
              className="mt-2"
            >
              Cancelar
            </OrbiKidsButton>
          </div>
        )}
      </OrbiKidsModal>
    </div>
  );
}
