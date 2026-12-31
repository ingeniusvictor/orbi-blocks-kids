/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La voz de los héroes. Cada uno tiene la suya, grabada en `public/voces`. Si a una frase le falta
 * su grabación la dice la voz del aparato, y solo una que funcione dentro de él: nada de lo que se
 * dice sale a internet.
 */

import { useEffect, useState } from 'react';
import { soundManager } from '../../shared/audio/SoundManager';
import { Line } from './lessons';

const FOLDER = 'voces';
/** Los vecinos comparten una grabación, más aguda o más grave según quién habla. */
export const NEIGHBOURS = 'vecinos';
/** ENERGY cuando enseña a jugar y cuenta: es la misma en todos los mundos. */
export const GUIDE = 'guia';
/** Frases listas a la vez: cada una ocupa memoria mientras no se suelta. */
const MOST_READY = 60;
const ACCENTS = ['es-cl', 'es-419', 'es-mx', 'es-us', 'es-ar', 'es-co', 'es-pe'];

const getSynth = (): SpeechSynthesis | undefined =>
  typeof window !== 'undefined' && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : undefined;

export function pickVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const accent = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace('_', '-');
  const spanish = voices.filter(voice => voice.localService && accent(voice).startsWith('es'));
  const rank = (voice: SpeechSynthesisVoice) => (ACCENTS.indexOf(accent(voice)) + ACCENTS.length + 1) % (ACCENTS.length + 1);
  return spanish.sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/** Qué frases hay grabadas, con el texto exacto que dice cada una. */
type Book = Record<string, Record<string, string>>;
let book: Promise<Book> | null = null;
const recordings = new Map<string, Promise<AudioBuffer>>();

const readBook = (): Promise<Book> => book ??= fetch(`${FOLDER}/frases.json`)
  .then(answer => answer.ok ? answer.json() as Promise<Book> : {})
  .catch(() => { book = null; return {}; });

/** Solo sirve si dice lo mismo que se lee: un texto que cambió y no se volvió a grabar no se usa. */
async function getRecording(heroId: string, { key, text }: Line): Promise<AudioBuffer | null> {
  if ((await readBook())[heroId]?.[key] !== text) return null;
  const voice = soundManager.openVoice();
  if (!voice) return null;
  const path = `${FOLDER}/${heroId}/${key}.mp3`;
  let recording = recordings.get(path);
  if (!recording) {
    recording = fetch(path).then(answer => {
      if (!answer.ok) throw new Error(`Falta la voz ${path}`);
      return answer.arrayBuffer();
    }).then(data => voice.ctx.decodeAudioData(data));
    recordings.set(path, recording);
    recording.catch(() => recordings.delete(path));
    if (recordings.size > MOST_READY) recordings.delete(recordings.keys().next().value!);
  }
  return recording.catch(() => null);
}

/** Trae de antemano lo que se va a oír, para que no haya espera. */
export function prepareVoices(heroId: string, lines: readonly Line[]): void {
  if (soundManager.getVoicesEnabled()) lines.forEach(line => { void getRecording(heroId, line); });
}

/** Al cambiar de mundo se suelta lo que decía el héroe anterior. */
export function forgetOtherVoices(heroId: string): void {
  const kept = [heroId, NEIGHBOURS, GUIDE].map(id => `${FOLDER}/${id}/`);
  recordings.forEach((_, path) => { if (!kept.some(start => path.startsWith(start))) recordings.delete(path); });
}

/** Lo que se tarda en leer en voz alta una frase, si nadie la dice. */
export const getReadingTime = (text: string): number => 2200 + text.split(' ').length * 420;

/** En mayúsculas, algunas voces deletrean los nombres. */
const SPOKEN: Record<string, string> = {
  FOTON: 'Fotón', HYDRO: 'Hidro', AERO: 'Aero', TERMO: 'Termo', MAGNE: 'Magne', ATON: 'Atón', KINETRIX: 'Kinétrix', H2NOVA: 'Hache dos Nova', QUANTUM: 'Cuántum', GAIA: 'Gaia', ENERGY: 'Énerlli'
};

let turns = 0;
let playing: { source: AudioBufferSourceNode; ear: AnalyserNode | null; heard: Uint8Array<ArrayBuffer> } | null = null;
let deviceSpeaking = false;

export function stopTalking(): void {
  turns++;
  getSynth()?.cancel();
  deviceSpeaking = false;
  const was = playing;
  playing = null;
  if (!was) return;
  was.source.onended = null;
  try { was.source.stop(); } catch { /* ya había terminado */ }
}

/** Qué tan fuerte suena la voz ahora mismo, de 0 a 1. Con ella brilla el héroe. */
export function getVoiceLevel(): number {
  if (deviceSpeaking) return 0.45 + Math.sin(performance.now() / 95) * 0.25;
  if (!playing?.ear) return 0;
  playing.ear.getByteTimeDomainData(playing.heard);
  let sum = 0;
  playing.heard.forEach(value => { sum += ((value - 128) / 128) ** 2; });
  return Math.min(1, Math.sqrt(sum / playing.heard.length) * 4.5);
}

/** Dice una frase. `onSpeaking` avisa cuándo empieza y cuándo termina, o `false` enseguida si nadie puede decirla. */
export async function say(heroId: string, line: Line, onSpeaking: (speaking: boolean) => void, pitch = 1): Promise<void> {
  stopTalking();
  if (!soundManager.getVoicesEnabled()) return onSpeaking(false);
  const turn = turns;
  const recording = await getRecording(heroId, line);
  // Mientras llegaba se cerró la ventana o se pidió otra frase
  if (turn !== turns) return;
  const voice = recording && soundManager.openVoice();
  if (!recording || !voice) return sayWithDevice(line.text, onSpeaking);
  const { ctx, output } = voice;
  const source = ctx.createBufferSource();
  source.buffer = recording;
  source.playbackRate.value = pitch;
  const ear = ctx.createAnalyser?.() ?? null;
  if (ear) {
    ear.fftSize = 512;
    source.connect(ear).connect(output);
  } else source.connect(output);
  playing = { source, ear, heard: new Uint8Array(ear?.fftSize ?? 0) };
  source.onended = () => { playing = null; onSpeaking(false); };
  source.start();
  onSpeaking(true);
}

function sayWithDevice(text: string, onSpeaking: (speaking: boolean) => void): void {
  const synth = getSynth();
  const voice = pickVoice(synth?.getVoices() ?? []);
  if (!synth || !voice) return onSpeaking(false);
  const line = new SpeechSynthesisUtterance(text.replace(/\b(H2NOVA|[A-Z]{4,})\b/g, name => SPOKEN[name] ?? name));
  line.voice = voice;
  line.lang = voice.lang;
  line.rate = 0.92;
  line.pitch = 1.15;
  line.onstart = () => { deviceSpeaking = true; onSpeaking(true); };
  line.onend = line.onerror = () => { deviceSpeaking = false; onSpeaking(false); };
  synth.speak(line);
}

/** ¿Este héroe puede hablar en este aparato? Las voces llegan un momento después de abrir la página. */
export function useCanSpeak(heroId: string): boolean {
  const [can, setCan] = useState(() => pickVoice(getSynth()?.getVoices() ?? []) !== null);
  useEffect(() => {
    let gone = false;
    const synth = getSynth();
    const refresh = () => { if (!gone && pickVoice(synth?.getVoices() ?? [])) setCan(true); };
    refresh();
    void readBook().then(voices => { if (!gone && voices[heroId]) setCan(true); });
    synth?.addEventListener?.('voiceschanged', refresh);
    return () => { gone = true; synth?.removeEventListener?.('voiceschanged', refresh); };
  }, [heroId]);
  return can && soundManager.getVoicesEnabled();
}
