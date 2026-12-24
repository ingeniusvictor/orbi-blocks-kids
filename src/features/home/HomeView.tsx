/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { Play, FolderOpen, Shield, Sparkles, Circle, Triangle, Square, Star, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { OrbiKidsButton, OrbiKidsIconButton, OrbiKidsModal } from '../../components/OrbiKidsComponents';
import { soundManager } from '../../shared/audio/SoundManager';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface HomeViewProps {
  onStartConstruction: () => void;
  onGoToGallery: () => void;
  onGoToAdults: () => void;
}

type GateStep = 'none' | 'hold' | 'shape_test' | 'success';

export default function HomeView({
  onStartConstruction,
  onGoToGallery,
  onGoToAdults,
}: HomeViewProps) {
  const isReducedMotion = useReducedMotion();
  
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
    <div className="min-h-screen w-full relative overflow-hidden bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-100 flex flex-col justify-between p-6 md:p-10 select-none">
      
      {/* Decorative Floating Toy Bricks in background */}
      {!isReducedMotion && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{ y: [0, -12, 0], rotate: [5, 12, 5] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-12 left-10 text-6xl opacity-35"
          >
            🧱
          </motion.div>
          <motion.div
            animate={{ y: [0, 15, 0], rotate: [-8, -2, -8] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-24 right-16 text-5xl opacity-35"
          >
            🎨
          </motion.div>
          <motion.div
            animate={{ y: [0, -10, 0], rotate: [0, -10, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-20 left-20 text-6xl opacity-35"
          >
            🚁
          </motion.div>
          <motion.div
            animate={{ y: [0, 18, 0], rotate: [12, -2, 12] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-16 right-24 text-7xl opacity-30"
          >
            🏰
          </motion.div>
        </div>
      )}

      {/* Top Banner with adults portal link */}
      <header className="w-full flex justify-between items-center max-w-5xl mx-auto">
        <div className="flex items-center gap-1.5 bg-white/70 backdrop-blur-md px-4 py-2.5 rounded-full border border-white shadow-sm">
          <span className="text-xl">🌟</span>
          <span className="font-display font-black text-xs md:text-sm text-sky-800 tracking-wider uppercase">
            ORBI Ecosystem
          </span>
        </div>
        
        {/* Protected Parent Portal button */}
        <OrbiKidsIconButton
          icon={<Shield size={22} />}
          color="blanco"
          onClick={handleAdultsClick}
          title="Zona de adultos"
          aria-label="Zona de adultos"
        />
      </header>

      {/* Centerpiece Hero */}
      <main className="flex-1 flex flex-col items-center justify-center text-center max-w-2xl mx-auto gap-8 my-8">
        
        {/* Logotipo */}
        <div className="flex flex-col items-center gap-2">
          {/* Visual logo stack */}
          <div className="flex gap-2 mb-2 animate-bounce">
            <span className="w-12 h-12 bg-rose-400 rounded-2xl border-t-2 border-x-2 border-b-6 border-rose-500 shadow-md flex items-center justify-center text-2xl font-black text-white">O</span>
            <span className="w-12 h-12 bg-amber-400 rounded-2xl border-t-2 border-x-2 border-b-6 border-amber-500 shadow-md flex items-center justify-center text-2xl font-black text-white">R</span>
            <span className="w-12 h-12 bg-sky-400 rounded-2xl border-t-2 border-x-2 border-b-6 border-sky-500 shadow-md flex items-center justify-center text-2xl font-black text-white">B</span>
            <span className="w-12 h-12 bg-emerald-400 rounded-2xl border-t-2 border-x-2 border-b-6 border-emerald-500 shadow-md flex items-center justify-center text-2xl font-black text-white">I</span>
          </div>

          <h1 className="font-display font-black text-5xl md:text-7xl text-indigo-950 tracking-tight leading-none uppercase drop-shadow-sm select-none">
            BLOCKS KIDS
          </h1>
          <p className="font-display font-extrabold text-lg md:text-xl text-indigo-900/80 tracking-wide mt-2">
            “Imagina. Construye. Juega.”
          </p>
        </div>

        {/* Major Action Launchers */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full px-6">
          <OrbiKidsButton
            color="verde_hoja"
            size="xl"
            onClick={handleBuildClick}
            className="w-full sm:w-auto flex-1 py-6 shadow-xl"
          >
            <Play size={28} fill="currentColor" />
            <span>¡A CONSTRUIR!</span>
          </OrbiKidsButton>

          <OrbiKidsButton
            color="amarillo"
            size="lg"
            onClick={handleGalleryClick}
            className="w-full sm:w-auto py-5 shadow-lg flex items-center justify-center gap-2"
          >
            <FolderOpen size={22} />
            <span>Mis Creaciones</span>
          </OrbiKidsButton>
        </div>
      </main>

      {/* Footer message */}
      <footer className="w-full text-center max-w-md mx-auto">
        <p className="font-display font-extrabold text-sm text-indigo-900/60 flex items-center justify-center gap-1">
          <Sparkles size={16} className="text-amber-500 fill-amber-400" />
          <span>Todos los niños deberían poder construir aquello que imaginan.</span>
        </p>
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
