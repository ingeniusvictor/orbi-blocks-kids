/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Shield, Volume2, VolumeX, Eye, ArrowLeft, Trash2, Heart, Info, HelpCircle } from 'lucide-react';
import { OrbiKidsButton, OrbiKidsIconButton, OrbiKidsCard } from '../../components/OrbiKidsComponents';
import { soundManager } from '../../shared/audio/SoundManager';
import { clearAllProjects } from '../../shared/persistence/indexedDb';
import { readStorage, writeStorage } from '../../shared/persistence/safeStorage';
import { areDevToolsEnabled } from '../../shared/devTools';
import { LITTLE_BUILDER_ENABLED, readBuilderLevel, writeBuilderLevel } from '../littleBuilder/builderLevel';
import { GUIDE_ENABLED } from '../guide/useGuide';
import { isGuideQuiet, setGuideQuiet, teachAgain } from '../guide/skills';
import { BLOCKS } from '../../data/blockCatalog';
import { forgetAllFigures } from '../figures/ownFigures';
import { BackupPanel } from './BackupPanel';
import { DevicePanel } from './DevicePanel';
import VERSION from '../../../version.json';

interface AdultsViewProps {
  onBack: () => void;
}

export default function AdultsView({ onBack }: AdultsViewProps) {
  const [soundEnabled, setSoundEnabled] = useState(soundManager.getSoundEnabled());
  const [musicEnabled, setMusicEnabled] = useState(soundManager.getMusicEnabled());
  const [heroVoices, setHeroVoices] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [devTools, setDevTools] = useState(areDevToolsEnabled);
  const [littleBuilder, setLittleBuilder] = useState(() => readBuilderLevel() === 'little');
  const [guideSpeaks, setGuideSpeaks] = useState(() => !isGuideQuiet());
  const [willTeach, setWillTeach] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showClearedToast, setShowClearedToast] = useState(false);
  const [clearFailed, setClearFailed] = useState(false);

  // Load settings on mount
  useEffect(() => {
    const settingsStr = readStorage('orbi_blocks_adult_settings');
    if (settingsStr) {
      try {
        const settings = JSON.parse(settingsStr);
        setReducedMotion(!!settings.reducedMotion);
        setHeroVoices(settings.heroVoices !== false);
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const handleToggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    soundManager.setSoundEnabled(nextVal);
    if (nextVal) {
      soundManager.playPick();
    }
    saveSettings(nextVal, musicEnabled, reducedMotion);
  };

  const handleToggleMusic = () => {
    const nextVal = !musicEnabled;
    setMusicEnabled(nextVal);
    soundManager.setMusicEnabled(nextVal);
    saveSettings(soundEnabled, nextVal, reducedMotion);
  };

  const handleToggleVoices = () => {
    const nextVal = !heroVoices;
    setHeroVoices(nextVal);
    soundManager.setVoicesEnabled(nextVal);
    saveSettings(soundEnabled, musicEnabled, reducedMotion, nextVal);
  };

  const handleToggleReducedMotion = () => {
    const nextVal = !reducedMotion;
    setReducedMotion(nextVal);
    saveSettings(soundEnabled, musicEnabled, nextVal);
    
    // Trigger custom window events to update global reduced-motion hooks instantly
    window.dispatchEvent(new Event('orbi_settings_changed'));
  };

  const handleToggleLittleBuilder = () => {
    writeBuilderLevel(littleBuilder ? 'explorer' : 'little');
    setLittleBuilder(readBuilderLevel() === 'little');
  };

  const handleToggleGuide = () => {
    setGuideQuiet(guideSpeaks);
    setGuideSpeaks(!isGuideQuiet());
  };

  const handleToggleDevTools = () => {
    const nextVal = !devTools;
    if (writeStorage('orbi_dev_tools', nextVal ? '1' : '0')) setDevTools(nextVal);
  };

  const saveSettings = (s: boolean, m: boolean, rm: boolean, voices = heroVoices) => {
    const settings = { soundEnabled: s, musicEnabled: m, reducedMotion: rm, heroVoices: voices };
    writeStorage('orbi_blocks_adult_settings', JSON.stringify(settings));
  };

  const handleResetData = async () => {
    soundManager.playDelete();
    const cleared = await clearAllProjects() && await forgetAllFigures();
    setShowClearConfirm(false);
    setClearFailed(!cleared);
    setShowClearedToast(true);
    setTimeout(() => {
      setShowClearedToast(false);
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-sky-50 to-emerald-50 p-6 md:p-12 flex flex-col font-sans text-amber-950">
      {/* Top Bar */}
      <div className="max-w-4xl mx-auto w-full flex items-center justify-between mb-8">
        <OrbiKidsIconButton
          icon={<ArrowLeft size={24} />}
          color="crema"
          onClick={() => {
            soundManager.playPick();
            onBack();
          }}
          aria-label="Volver al menú"
        />
        <h1 className="font-display font-black text-3xl md:text-4xl text-amber-900 flex items-center gap-2">
          <Shield size={32} className="text-amber-500" />
          <span>Zona de Padres y Educadores</span>
        </h1>
        <div className="w-14" /> {/* Spacer */}
      </div>

      {/* Main Content Card */}
      <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col gap-6">
        <OrbiKidsCard color="blanco" className="flex-1 flex flex-col gap-6 border-amber-200">
          
          {/* Settings Section */}
          <div>
            <h2 className="font-display font-bold text-xl text-amber-900 border-b-2 border-amber-100 pb-2 mb-4 flex items-center gap-2">
              <Volume2 size={22} className="text-sky-500" />
              <span>Ajustes del Juego</span>
            </h2>
            
            <div className="grid gap-4">
              {/* Sound Effects */}
              <div className="flex items-center justify-between p-3.5 bg-sky-50 rounded-2xl border border-sky-100">
                <div>
                  <h3 className="font-display font-bold text-base text-sky-950">Efectos de Sonido</h3>
                  <p className="text-xs text-sky-800">Cliquidos y sonidos táctiles al encajar piezas.</p>
                </div>
                <button
                  onClick={handleToggleSound}
                  className={`w-14 h-8 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                    soundEnabled ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                  }`}
                >
                  <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                </button>
              </div>

              {/* Hero voices */}
              <div className="flex items-center justify-between p-3.5 bg-violet-50 rounded-2xl border border-violet-100">
                <div>
                  <h3 className="font-display font-bold text-base text-violet-950">Voces de los Héroes</h3>
                  <p className="text-xs text-violet-800">Cuentan su energía y comentan lo que se construye. Están grabadas: nada sale a internet.</p>
                </div>
                <button
                  onClick={handleToggleVoices}
                  aria-label="Voces de los héroes"
                  aria-pressed={heroVoices}
                  className={`w-14 h-8 shrink-0 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                    heroVoices ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                  }`}
                >
                  <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                </button>
              </div>

              {/* Ambient Music */}
              <div className="flex items-center justify-between p-3.5 bg-indigo-50 rounded-2xl border border-indigo-100">
                <div>
                  <h3 className="font-display font-bold text-base text-indigo-950">Música de Viento</h3>
                  <p className="text-xs text-indigo-800">Sonidos de carillón de viento suaves y relajantes.</p>
                </div>
                <button
                  onClick={handleToggleMusic}
                  className={`w-14 h-8 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                    musicEnabled ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                  }`}
                >
                  <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                </button>
              </div>

              {/* Reduced Motion */}
              <div className="flex items-center justify-between p-3.5 bg-emerald-50 rounded-2xl border border-emerald-100">
                <div>
                  <h3 className="font-display font-bold text-base text-emerald-950">Movimiento Reducido</h3>
                  <p className="text-xs text-emerald-800">Desactiva animaciones flotantes para evitar fatiga visual.</p>
                </div>
                <button
                  onClick={handleToggleReducedMotion}
                  className={`w-14 h-8 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                    reducedMotion ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                  }`}
                >
                  <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                </button>
              </div>

              {LITTLE_BUILDER_ENABLED && (
                <div className="flex items-center justify-between p-3.5 bg-amber-50 rounded-2xl border border-amber-100">
                  <div className="flex flex-col">
                    <span className="font-display font-bold text-base text-amber-950">Pequeño constructor</span>
                    <span className="text-xs text-amber-800">El taller abre con ocho piezas y botones grandes. Apagado, abre con todas las piezas. En el taller también se cambia con un toque.</span>
                  </div>
                  <button
                    onClick={handleToggleLittleBuilder}
                    role="switch"
                    aria-checked={littleBuilder}
                    aria-label="Pequeño constructor"
                    className={`shrink-0 w-14 h-8 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                      littleBuilder ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                    }`}
                  >
                    <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                  </button>
                </div>
              )}

              {GUIDE_ENABLED && (
                <div className="flex flex-col gap-2.5 p-3.5 bg-violet-50 rounded-2xl border border-violet-100">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="font-display font-bold text-base text-violet-950">ENERGY enseña y propone</span>
                      <span className="text-xs text-violet-900">Muestra cómo se juega y propone cosas para construir, contar y descubrir. Apagado, solo habla si el niño toca «?» o al héroe.</span>
                    </div>
                    <button
                      onClick={handleToggleGuide}
                      role="switch"
                      aria-checked={guideSpeaks}
                      aria-label="ENERGY enseña y propone"
                      className={`shrink-0 w-14 h-8 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                        guideSpeaks ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                      }`}
                    >
                      <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={willTeach}
                    onClick={() => { soundManager.playPick(); setWillTeach(teachAgain()); }}
                    className="self-start min-h-12 px-4 rounded-full bg-violet-600 text-white font-display font-black text-sm cursor-pointer active:scale-95 transition-transform disabled:bg-emerald-600 disabled:cursor-default"
                  >
                    {willTeach ? 'Listo: la próxima vez empieza a enseñar' : 'Enseñar a jugar desde el principio'}
                  </button>
                </div>
              )}

              {/* Advanced tools: hidden from children by default */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex flex-col">
                  <span className="font-display font-bold text-base text-slate-900">Herramientas avanzadas</span>
                  <span className="text-xs text-slate-600">Muestra la calidad gráfica, los diagnósticos y el calibrador en el taller.</span>
                </div>
                <button
                  onClick={handleToggleDevTools}
                  role="switch"
                  aria-checked={devTools}
                  aria-label="Herramientas avanzadas"
                  className={`w-14 h-8 rounded-full transition-colors flex items-center p-1 cursor-pointer ${
                    devTools ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                  }`}
                >
                  <span className="w-6 h-6 bg-white rounded-full shadow-md" />
                </button>
              </div>
            </div>
          </div>

          {/* Privacy & Safety Information */}
          <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 text-sm">
            <h3 className="font-display font-bold text-amber-900 flex items-center gap-1.5 mb-2">
              <Info size={18} className="text-amber-500" />
              <span>Privacidad Segura Infantil</span>
            </h3>
            <ul className="list-disc list-inside space-y-1.5 text-amber-800 text-xs">
              <li><strong>Sin internet:</strong> Las creaciones se guardan localmente en el dispositivo.</li>
              <li><strong>Privacidad total:</strong> No requerimos correo, nombre, fotos ni perfiles.</li>
              <li><strong>Libre de anuncios:</strong> No incluye compras integradas, anuncios, chat ni enlaces nocivos.</li>
            </ul>
          </div>

          {/* ORBI MOTION INTEGRITY Diagnostic Module */}
          {devTools && <div className="bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-800 font-mono text-xs">
            <h2 className="font-display font-bold text-base text-amber-400 border-b border-slate-800 pb-2 mb-3 flex items-center justify-between">
              <span>⚙️ DIAGNÓSTICO DEV: ORBI MOTION INTEGRITY</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                BLOCKS.filter(b => b.constructionFamily === 'motion').length === 12 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-red-500/20 text-red-400 border border-red-500/40'
              }`}>
                {BLOCKS.filter(b => b.constructionFamily === 'motion').length === 12 ? 'PASS 🟢' : 'FAIL 🔴'}
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80 flex flex-col gap-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Piezas MOTION Registradas</span>
                <span className="text-lg font-bold text-amber-300">
                  {BLOCKS.filter(b => b.constructionFamily === 'motion').length} / 12
                </span>
                <span className="text-[9px] text-slate-500">ID Range: MOTION-01 a MOTION-12</span>
              </div>

              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80 flex flex-col gap-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Familias Activas</span>
                <span className="text-xs font-bold text-emerald-400">
                  {Array.from(new Set(BLOCKS.map(b => b.constructionFamily))).length} Familias (Core, Soft, Flow, Learn, Shapes, Special, Motion)
                </span>
                <span className="text-[9px] text-slate-500">Familia 'motion' integrada</span>
              </div>

              <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/80 flex flex-col gap-1 col-span-1 md:col-span-2">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Piezas con Ruedas & Acoplamientos</span>
                <div className="text-[10px] text-slate-300 flex flex-wrap gap-2 mt-1">
                  {BLOCKS.filter(b => b.constructionFamily === 'motion').map(b => (
                    <span key={b.id} className="bg-slate-800/80 px-1.5 py-0.5 rounded border border-slate-700">
                      {b.id}: 🎡{b.wheelSystem?.wheelCount || 0} w, 🔗{b.couplingPoints?.length || 0} cp
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>}

          <BackupPanel />
          <DevicePanel />

          {/* Reset Storage */}
          <div>
            <h2 className="font-display font-bold text-xl text-amber-900 border-b-2 border-amber-100 pb-2 mb-4 flex items-center gap-2">
              <Trash2 size={20} className="text-red-500" />
              <span>Mantenimiento</span>
            </h2>
            
            {showClearConfirm ? (
              <div className="bg-red-50 p-4 rounded-2xl border border-red-200">
                <p className="font-bold text-red-950 text-sm mb-3">
                  ⚠️ ¿Seguro que deseas borrar todas las creaciones y figuras propias del dispositivo? Esta acción no se puede deshacer.
                </p>
                <div className="flex gap-2.5">
                  <OrbiKidsButton color="coral_rojo" size="sm" onClick={handleResetData}>
                    Sí, Borrar Todo
                  </OrbiKidsButton>
                  <OrbiKidsButton color="blanco" size="sm" onClick={() => setShowClearConfirm(false)}>
                    Cancelar
                  </OrbiKidsButton>
                </div>
              </div>
            ) : (
              <OrbiKidsButton color="coral_rojo" size="md" onClick={() => setShowClearConfirm(true)}>
                <Trash2 size={18} />
                Restablecer Datos Locales
              </OrbiKidsButton>
            )}
          </div>

          {/* Credits and Version info */}
          <div className="mt-auto pt-6 border-t-2 border-amber-100 text-center text-xs text-amber-700/80">
            <p className="font-display font-bold flex items-center justify-center gap-1.5 mb-1.5">
              <Heart size={14} className="text-rose-500 fill-rose-500" />
              <span>ORBI BLOCKS KIDS · Versión {VERSION.code} ({VERSION.name})</span>
            </p>
            <p className="leading-relaxed">
              Dirección creativa y universo: <strong>Víctor M. León / ORBI Ecosystem</strong>.<br />
              QA y Arquitectura funcional: <strong>ChatGPT / OpenAI</strong>.<br />
              Implementación asistida en container: <strong>Google AI Studio</strong>.
            </p>
            <p className="mt-3 text-[10px] opacity-70">
              © 2026 ORBI Ecosystem. Todos los derechos reservados. Las creaciones se almacenan localmente.
            </p>
          </div>

        </OrbiKidsCard>
      </div>

      {/* Floating Cleared Toast */}
      {showClearedToast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-red-600 text-white px-6 py-3 rounded-2xl font-bold shadow-2xl z-50 animate-bounce">
          {clearFailed ? 'No se pudieron borrar. Siguen en este dispositivo.' : '¡Creaciones borradas con éxito!'}
        </div>
      )}
    </div>
  );
}
