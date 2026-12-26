/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Voz de prueba: la que trae el aparato, hasta tener las grabadas. Solo usa voces que funcionan
 * dentro del aparato, para que nada de lo que se dice salga a internet.
 */

import { useEffect, useState } from 'react';

const ACCENTS = ['es-cl', 'es-419', 'es-mx', 'es-us', 'es-ar', 'es-co', 'es-pe'];

const getSynth = (): SpeechSynthesis | undefined =>
  typeof window !== 'undefined' && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : undefined;

export function pickVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const accent = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace('_', '-');
  const spanish = voices.filter(voice => voice.localService && accent(voice).startsWith('es'));
  const rank = (voice: SpeechSynthesisVoice) => (ACCENTS.indexOf(accent(voice)) + ACCENTS.length + 1) % (ACCENTS.length + 1);
  return spanish.sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/** Las voces llegan un momento después de abrir la página. `null` si el aparato no trae ninguna en español. */
export function useHeroVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState(() => pickVoice(getSynth()?.getVoices() ?? []));
  useEffect(() => {
    const synth = getSynth();
    const refresh = () => setVoice(pickVoice(synth?.getVoices() ?? []));
    refresh();
    synth?.addEventListener?.('voiceschanged', refresh);
    return () => synth?.removeEventListener?.('voiceschanged', refresh);
  }, []);
  return voice;
}

export function stopTalking(): void {
  getSynth()?.cancel();
}

export function talk(text: string, voice: SpeechSynthesisVoice, onSpeaking: (speaking: boolean) => void): void {
  const synth = getSynth();
  if (!synth) return;
  synth.cancel();
  // En mayúsculas, algunas voces lo deletrean
  const line = new SpeechSynthesisUtterance(text.replace(/FOTON/g, 'Fotón'));
  line.voice = voice;
  line.lang = voice.lang;
  line.rate = 0.92;
  line.pitch = 1.15;
  line.onstart = () => onSpeaking(true);
  line.onend = line.onerror = () => onSpeaking(false);
  synth.speak(line);
}
