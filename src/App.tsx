/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import HomeView from './features/home/HomeView';
import GalleryView from './features/gallery/GalleryView';
import AdultsView from './features/adults/AdultsView';
import WorkstationView from './features/builder/WorkstationView';
import MultiverseView from './features/multiverse/MultiverseView';
import { getPortalByWorldId } from './features/multiverse/worlds';
import { useReducedMotion } from './hooks/useReducedMotion';
import { readBuilderLevel } from './features/littleBuilder/builderLevel';
import { soundManager } from './shared/audio/SoundManager';
import { useBack } from './shared/device/back';
import { readStorage } from './shared/persistence/safeStorage';

type ViewState = 'home' | 'gallery' | 'adults' | 'multiverse' | 'builder';

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [navigationOrigin, setNavigationOrigin] = useState<'home' | 'gallery' | 'multiverse'>('home');
  // Mundo elegido en el multiverso; `null` abre la mesa de siempre
  const [worldId, setWorldId] = useState<string | null>(null);
  const isReducedMotion = useReducedMotion();

  // Load parent audio/music settings on launch
  useEffect(() => {
    const settingsStr = readStorage('orbi_blocks_adult_settings');
    if (settingsStr) {
      try {
        const settings = JSON.parse(settingsStr);
        soundManager.setSoundEnabled(settings.soundEnabled !== false);
        soundManager.setMusicEnabled(settings.musicEnabled === true);
        soundManager.setVoicesEnabled(settings.heroVoices !== false);
      } catch (e) {
        // use default settings
        soundManager.setSoundEnabled(true);
        soundManager.setMusicEnabled(false);
      }
    } else {
      // Default: Sound FX ON, Ambient loops OFF
      soundManager.setSoundEnabled(true);
      soundManager.setMusicEnabled(false);
    }

  }, []);

  // Simple transition helpers
  const handleStartNewProject = () => {
    setSelectedProjectId(null);
    setWorldId(null);
    setNavigationOrigin(view === 'gallery' ? 'gallery' : 'home');
    setView('builder');
  };

  const handleTravel = (destination: string) => {
    setSelectedProjectId(null);
    setWorldId(destination);
    setNavigationOrigin('multiverse');
    setView('builder');
  };

  const handleOpenExistingProject = (projectId: string) => {
    setWorldId(null);
    setSelectedProjectId(projectId);
    setNavigationOrigin('gallery');
    setView('builder');
  };

  const handleBackFromBuilder = () => {
    soundManager.playPick();
    setView(navigationOrigin);
  };

  useBack(view !== 'home', () => (view === 'builder' ? handleBackFromBuilder() : setView('home')));

  return (
    <div className="w-full h-full select-none">
      {view === 'home' && (
        <HomeView
          onStartConstruction={handleStartNewProject}
          onGoToGallery={() => setView('gallery')}
          onGoToAdults={() => setView('adults')}
          onGoToMultiverse={() => {
            setWorldId(null);
            setView('multiverse');
          }}
        />
      )}

      {view === 'gallery' && (
        <GalleryView
          onBack={() => setView('home')}
          onNewProject={handleStartNewProject}
          onOpenProject={handleOpenExistingProject}
        />
      )}

      {view === 'adults' && (
        <AdultsView onBack={() => setView('home')} />
      )}

      {view === 'multiverse' && (
        <MultiverseView startWorldId={worldId} onTravel={handleTravel} onBack={() => setView('home')} />
      )}

      {view === 'builder' && (
        <WorkstationView
          projectId={selectedProjectId}
          onBack={handleBackFromBuilder}
          initialLevel={readBuilderLevel()}
          initialWorldId={worldId}
        />
      )}

      {/* Llegada: el color del portal se aparta y deja ver el mundo */}
      {view === 'builder' && worldId && !isReducedMotion && (
        <div
          aria-hidden="true"
          className="orbi-arrival fixed inset-0 z-50 pointer-events-none"
          style={{ backgroundColor: getPortalByWorldId(worldId)?.hex }}
        />
      )}
    </div>
  );
}
