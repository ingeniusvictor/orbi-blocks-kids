import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { soundManager } from './shared/audio/SoundManager';
import { startLight } from './shared/device/fluidity';
import { watchDevice } from './shared/device/health';
import { listenToAndroid } from './shared/device/nativeApp';

listenToAndroid();
watchDevice();
document.addEventListener('visibilitychange', () => soundManager.setAway(document.hidden));
// La app vuelve a abrir el juego así cuando el aparato se quedó sin memoria para dibujar
if (new URLSearchParams(window.location.search).has('ligero')) startLight();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
