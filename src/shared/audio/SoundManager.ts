/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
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

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (!enabled) this.stopMotor();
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
    if (!this.ctx || !channelEnabled) return;

    // Resume context if suspended (browser security)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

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
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playPick() {
    this.init();
    // Soft cute sweep up
    this.createOscillator('triangle', 250, 420, 0.08, 0.12);
  }

  playSnap() {
    this.init();
    // Cheerful snappy bubble click
    this.createOscillator('sine', 480, 720, 0.06, 0.15);
  }

  playRotate() {
    this.init();
    // Warm mid frequency bubble
    this.createOscillator('triangle', 330, 480, 0.1, 0.1);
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
    gain.connect(this.ctx.destination);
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
