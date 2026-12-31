/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { LifeSound } from '../../features/livingBuilds/figureLife';

/** Cómo es la pieza que encaja: cuántos botones cubre y a qué altura queda (0 es la mesa). */
export interface SnapFeel { cells: number; level: number }

/** Pequeñas diferencias de tono: el mismo juguete nunca suena dos veces igual. */
const VARIATIONS = [1, 1.035, 0.965, 1.018, 0.982];
const MAX_VOICES = 8;
/** Escala pentatónica: una torre sube cantando y ninguna nota choca con otra. */
const LEVEL_NOTES = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

/** Tono del cuerpo del encaje: las piezas grandes suenan más graves y las altas más agudas. */
export function getSnapPitch({ cells, level }: SnapFeel): number {
  const note = LEVEL_NOTES[Math.min(LEVEL_NOTES.length - 1, Math.max(0, Math.round(level)))];
  return 430 * Math.max(1, cells) ** -0.2 * note;
}

/** Hasta 0.5 no cambia nada; por encima se curva y nunca pasa de 0.8. */
export function limitLevel(level: number): number {
  const size = Math.abs(level);
  return size <= 0.5 ? level : Math.sign(level) * (0.5 + 0.3 * Math.tanh((size - 0.5) / 0.3));
}

function createCeilingCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(2049);
  curve.forEach((_, i) => { curve[i] = limitLevel(i / 1024 - 1); });
  return curve;
}

/** Espera, forma de onda, tono inicial y final, duración y volumen de cada nota. */
type Note = [wait: number, type: OscillatorType, from: number, to: number, seconds: number, volume: number];
const LIFE_NOTES: Record<LifeSound, Note[]> = {
  quack: [[0, 'sawtooth', 520, 300, 0.13, 0.05], [0.2, 'sawtooth', 500, 280, 0.16, 0.05]],
  bark: [[0, 'square', 330, 150, 0.1, 0.05], [0.24, 'square', 360, 160, 0.12, 0.05]],
  roar: [[0, 'sawtooth', 120, 190, 0.3, 0.06], [0.28, 'sawtooth', 190, 70, 0.6, 0.06]],
  robot: [[0, 'square', 520, 520, 0.08, 0.035], [0.12, 'square', 780, 780, 0.08, 0.035], [0.24, 'square', 650, 980, 0.14, 0.035]],
  giggle: [[0, 'sine', 880, 985, 0.09, 0.05], [0.09, 'sine', 1046, 1170, 0.09, 0.05], [0.18, 'sine', 988, 1106, 0.09, 0.05]],
  splash: [[0, 'sine', 700, 1500, 0.12, 0.04], [0.14, 'sine', 900, 1700, 0.12, 0.04], [0.3, 'sine', 640, 1300, 0.14, 0.04], [0.5, 'sine', 980, 1800, 0.12, 0.03], [0.75, 'sine', 760, 1500, 0.14, 0.03]],
  bell: [[0, 'sine', 659, 659, 0.45, 0.09], [0.32, 'sine', 523, 523, 0.6, 0.09]],
  horn: [[0, 'triangle', 392, 392, 0.16, 0.08], [0.22, 'triangle', 392, 392, 0.22, 0.08]],
  whistle: [[0, 'triangle', 740, 880, 0.18, 0.06], [0.24, 'triangle', 880, 820, 0.5, 0.06], [0.24, 'sine', 1108, 1040, 0.5, 0.03]],
  siren: [[0, 'sine', 587, 587, 0.24, 0.07], [0.27, 'sine', 440, 440, 0.24, 0.07], [0.54, 'sine', 587, 587, 0.24, 0.07], [0.81, 'sine', 440, 440, 0.3, 0.07]],
  ship: [[0, 'triangle', 165, 160, 0.8, 0.1], [0, 'sine', 247, 240, 0.8, 0.06]],
  rustle: [[0, 'triangle', 1500, 900, 0.07, 0.02], [0.09, 'triangle', 1700, 1000, 0.08, 0.02], [0.2, 'triangle', 1300, 800, 0.1, 0.02]],
  chime: [[0, 'sine', 784, 784, 0.35, 0.06], [0.12, 'sine', 988, 988, 0.35, 0.06], [0.24, 'sine', 1175, 1175, 0.5, 0.06]],
  whirr: [[0, 'triangle', 90, 210, 0.7, 0.06], [0.7, 'triangle', 210, 200, 0.9, 0.05], [1.6, 'triangle', 200, 80, 0.8, 0.05]],
  whoosh: [[0, 'triangle', 80, 240, 0.7, 0.08], [0.3, 'sine', 300, 900, 0.7, 0.04]],
  boing: [[0, 'sine', 180, 420, 0.12, 0.1], [0.12, 'sine', 420, 230, 0.2, 0.08]],
  beep: [[0, 'sine', 784, 784, 0.1, 0.05], [1.05, 'sine', 659, 659, 0.1, 0.05], [2.1, 'sine', 523, 523, 0.14, 0.05]]
};

class SoundManager {
  private ctx: AudioContext | null = null;
  private ceiling: WaveShaperNode | null = null;
  private click: AudioBuffer | null = null;
  private voiceEnds: number[] = [];
  private lastVariation = -1;
  private soundEnabled = true;
  private voicesEnabled = true;
  /** Con el juego fuera de la vista no suena nada, ni siquiera lo que ya estaba programado. */
  private isAway = false;
  private musicEnabled = false; // default music off, toggleable in adults panel
  private ambientInterval: number | null = null;
  private motor: { osc: OscillatorNode; filter: BiquadFilterNode; gain: GainNode } | null = null;

  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    } catch (e) {
      console.warn('Web Audio API is not supported in this environment', e);
    }
  }

  /** Todo sale por un techo suave: varios sonidos juntos nunca suman un golpe fuerte. */
  private output(ctx: AudioContext): AudioNode {
    if (!ctx.createWaveShaper) return ctx.destination;
    if (this.ceiling?.context !== ctx) {
      const ceiling = ctx.createWaveShaper();
      ceiling.curve = createCeilingCurve();
      ceiling.connect(ctx.destination);
      this.ceiling = ceiling;
    }
    return this.ceiling;
  }

  /** Reserva sitio para un sonido; `false` si ya hay demasiados a la vez. */
  private takeVoice(ctx: AudioContext, duration: number): boolean {
    this.voiceEnds = this.voiceEnds.filter(end => end > ctx.currentTime);
    if (this.voiceEnds.length >= MAX_VOICES) return false;
    this.voiceEnds.push(ctx.currentTime + duration);
    return true;
  }

  private vary(): number {
    const step = 1 + Math.floor(Math.random() * (VARIATIONS.length - 1));
    this.lastVariation = (Math.max(0, this.lastVariation) + step) % VARIATIONS.length;
    return VARIATIONS[this.lastVariation];
  }

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (!enabled) this.stopMotor();
  }

  /** El juego quedó escondido (otra app, pantalla apagada) o volvió. */
  setAway(away: boolean) {
    this.isAway = away;
    if (away) void this.ctx?.suspend?.();
    else if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  /** Las voces de los héroes. Con el sonido apagado tampoco se oyen. */
  setVoicesEnabled(enabled: boolean) {
    this.voicesEnabled = enabled;
  }

  getVoicesEnabled(): boolean {
    return this.soundEnabled && this.voicesEnabled;
  }

  /** Por dónde sale una voz grabada. `null` si el aparato no puede reproducirla. */
  openVoice(): { ctx: AudioContext; output: AudioNode } | null {
    this.init();
    if (!this.ctx || this.isAway) return null;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return { ctx: this.ctx, output: this.output(this.ctx) };
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startAmbientMusic();
    } else {
      this.stopAmbientMusic();
    }
  }

  getSoundEnabled() {
    return this.soundEnabled;
  }

  getMusicEnabled() {
    return this.musicEnabled;
  }

  private createOscillator(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainStart: number = 0.15,
    channelEnabled: boolean = this.soundEnabled
  ) {
    if (!this.ctx || !channelEnabled || this.isAway) return;

    // Resume context if suspended (browser security)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.takeVoice(this.ctx, duration)) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, this.ctx.currentTime + duration);
    }

    gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.output(this.ctx));

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playPick() {
    this.init();
    // Soft cute sweep up
    const tone = this.vary();
    this.createOscillator('triangle', 250 * tone, 420 * tone, 0.08, 0.12);
  }

  /** Encaje en dos partes, como el plástico: el clic seco de los botones y el cuerpo de la pieza. */
  playSnap(feel: SnapFeel = { cells: 4, level: 1 }) {
    this.init();
    const ctx = this.ctx;
    if (!ctx || !this.soundEnabled) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!this.takeVoice(ctx, 0.2)) return;

    const now = ctx.currentTime;
    const tone = this.vary();
    const onTable = feel.level < 0.5;
    const out = this.output(ctx);

    if (this.click?.sampleRate !== ctx.sampleRate) {
      this.click = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.03), ctx.sampleRate);
      const samples = this.click.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.004));
      }
    }
    const playClick = (at: number, frequency: number, volume: number) => {
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      source.buffer = this.click;
      filter.type = 'bandpass';
      filter.frequency.value = frequency * tone;
      filter.Q.value = 1.1;
      gain.gain.value = volume;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      source.start(at);
    };
    // Sobre la mesa suena más apagado que plástico contra plástico
    playClick(now, onTable ? 1700 : 2600, onTable ? 0.3 : 0.38);
    playClick(now + 0.022, onTable ? 1200 : 1900, 0.16);

    const pitch = getSnapPitch(feel) * tone;
    const body = ctx.createOscillator();
    const gain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(pitch * 1.35, now);
    body.frequency.exponentialRampToValueAtTime(pitch, now + 0.03);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(onTable ? 0.24 : 0.2, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
    body.connect(gain);
    gain.connect(out);
    body.start(now);
    body.stop(now + 0.18);
  }

  playRotate() {
    this.init();
    // Warm mid frequency bubble
    const tone = this.vary();
    this.createOscillator('triangle', 330 * tone, 480 * tone, 0.1, 0.1);
  }

  playDelete() {
    this.init();
    // Swoosh down
    this.createOscillator('sawtooth', 300, 100, 0.12, 0.05);
  }

  playSave() {
    this.init();
    if (!this.ctx || !this.soundEnabled) return;
    // Beautiful two-note chime
    const now = this.ctx.currentTime;
    
    // Note 1 (E5 - 659.25Hz)
    this.createOscillator('sine', 659.25, 659.25, 0.25, 0.08);
    
    // Note 2 (G5 - 783.99Hz) slightly delayed
    setTimeout(() => {
      this.createOscillator('sine', 783.99, 783.99, 0.35, 0.08);
    }, 120);
  }

  playCelebration() {
    this.init();
    if (!this.ctx || !this.soundEnabled) return;
    
    // Play an ascending magical chord arpeggio
    const notes = [
      523.25, // C5
      659.25, // E5
      783.99, // G5
      987.77, // B5
      1046.50, // C6
    ];

    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.createOscillator('sine', freq, freq, 0.5, 0.1);
      }, idx * 100);
    });
  }

  playError() {
    this.init();
    // Warm low warning bump
    this.createOscillator('triangle', 180, 130, 0.15, 0.12);
  }

  /** Golpe blando: avisa que algo estorba, sin sonar a castigo. */
  playBump() {
    this.init();
    this.createOscillator('sine', 170, 90, 0.18, 0.14);
  }

  playHorn() {
    this.init();
    this.createOscillator('triangle', 392, 392, 0.3, 0.09);
    this.createOscillator('triangle', 494, 494, 0.3, 0.09);
  }

  /** Paso de ENERGY: apenas un toque de plástico, porque se repite mucho. */
  playStep() {
    this.init();
    const pitch = 420 * this.vary();
    this.createOscillator('sine', pitch, pitch * 0.7, 0.05, 0.035);
  }

  playJump() {
    this.init();
    this.createOscillator('sine', 280, 620, 0.2, 0.1);
  }

  playLand() {
    this.init();
    this.createOscillator('sine', 240, 130, 0.1, 0.08);
  }

  /** Risita de una chispa escondida: tres notas cortas y suaves. */
  playGiggle() {
    this.init();
    [880, 1046.5, 988].forEach((note, i) => setTimeout(() => {
      this.createOscillator('sine', note, note * 1.12, 0.09, 0.05);
    }, i * 90));
  }

  playDoor() {
    this.init();
    this.createOscillator('triangle', 330, 440, 0.16, 0.06);
  }

  /** Voz de una figura al tocarla. Todas son cortas y suaves, y se dibujan con tonos: no hay grabaciones. */
  playLife(sound: LifeSound) {
    this.init();
    LIFE_NOTES[sound].forEach(([wait, type, from, to, seconds, volume]) => {
      const play = () => this.createOscillator(type, from, to, seconds, volume);
      if (wait === 0) play();
      else setTimeout(play, wait * 1000);
    });
  }

  startMotor() {
    this.init();
    this.stopMotor();
    if (!this.ctx || !this.soundEnabled) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 55;
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.output(this.ctx));
    osc.start();
    this.motor = { osc, filter, gain };
  }

  /** `effort` va de 0 (quieto) a 1 (velocidad máxima). */
  setMotorEffort(effort: number) {
    if (!this.motor || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.motor.osc.frequency.setTargetAtTime(55 + effort * 65, now, 0.08);
    this.motor.gain.gain.setTargetAtTime(0.02 + effort * 0.05, now, 0.08);
  }

  stopMotor() {
    if (!this.motor || !this.ctx) return;
    const { osc, gain } = this.motor;
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    osc.stop(this.ctx.currentTime + 0.3);
    this.motor = null;
  }

  startAmbientMusic() {
    this.init();
    this.stopAmbientMusic();
    if (!this.musicEnabled) return;

    // Wind-chime ambient music player
    // Periodically play a beautiful soft chime note
    const playNextChime = () => {
      if (!this.musicEnabled || !this.ctx) return;
      
      const pentatonic = [
        392.00, // G4
        440.00, // A4
        523.25, // C5
        587.33, // D5
        659.25, // E5
        783.99, // G5
        880.00, // A5
      ];
      
      // Select a random frequency and duration
      const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      // Low volume, high duration
      // La música tiene su propio interruptor, independiente de los efectos
      this.createOscillator('sine', freq, freq, 1.2, 0.03, this.musicEnabled);
      
      // Schedule next note between 2 and 4 seconds
      const nextDelay = 2000 + Math.random() * 2000;
      this.ambientInterval = window.setTimeout(playNextChime, nextDelay);
    };

    // Start
    playNextChime();
  }

  stopAmbientMusic() {
    if (this.ambientInterval) {
      clearTimeout(this.ambientInterval);
      this.ambientInterval = null;
    }
  }
}

export const soundManager = new SoundManager();
