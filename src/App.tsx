/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import HomeView from './features/home/HomeView';
import GalleryView from './features/gallery/GalleryView';
import AdultsView from './features/adults/AdultsView';
import WorkstationView from './features/builder/WorkstationView';
import { readBuilderLevel } from './features/littleBuilder/builderLevel';
import { soundManager } from './shared/audio/SoundManager';
import { readStorage } from './shared/persistence/safeStorage';

type ViewState = 'home' | 'gallery' | 'adults' | 'builder';

export default function App() {
  const [view, setView] = useState<ViewState>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [navigationOrigin, setNavigationOrigin] = useState<'home' | 'gallery'>('home');

  // Load parent audio/music settings on launch
  useEffect(() => {
    const settingsStr = readStorage('orbi_blocks_adult_settings');
    if (settingsStr) {
      try {
        const settings = JSON.parse(settingsStr);
        soundManager.setSoundEnabled(settings.soundEnabled !== false);
        soundManager.setMusicEnabled(settings.musicEnabled === true);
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
    setNavigationOrigin(view === 'gallery' ? 'gallery' : 'home');
    setView('builder');
  };

  const handleOpenExistingProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setNavigationOrigin('gallery');
    setView('builder');
  };

  const handleBackFromBuilder = () => {
    soundManager.playPick();
    if (navigationOrigin === 'gallery') {
      setView('gallery');
    } else {
      setView('home');
    }
  };

  return (
    <div className="w-full h-full select-none">
      {view === 'home' && (
        <HomeView
          onStartConstruction={handleStartNewProject}
          onGoToGallery={() => setView('gallery')}
          onGoToAdults={() => setView('adults')}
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

      {view === 'builder' && (
        <WorkstationView
          projectId={selectedProjectId}
          onBack={handleBackFromBuilder}
          initialLevel={readBuilderLevel()}
        />
      )}
    </div>
  );
}
