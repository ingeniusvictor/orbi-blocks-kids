/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Fluidez: si al aparato le cuesta dibujar, baja la imagen por pasos y lo recuerda.
 * Nada de lo que se puede hacer en el juego cambia, solo cómo se ve.
 */

import { readStorage, writeStorage } from '../persistence/safeStorage';

const KEY = 'orbi_blocks_fluidity';

export type PictureMode = 'auto' | 'nice' | 'fast';

/** De la mejor imagen a la más liviana. `ratio` multiplica la resolución. */
export const PICTURE_STEPS = [
  { ratio: 1, shadowMap: 2048, shadows: true },
  { ratio: 0.8, shadowMap: 1024, shadows: true },
  { ratio: 0.8, shadowMap: 1024, shadows: false },
  { ratio: 0.62, shadowMap: 1024, shadows: false }
] as const;
const LIGHTEST = PICTURE_STEPS.length - 1;

interface Fluidity {
  mode: PictureMode;
  /** Paso al que llegó el modo automático. */
  step: number;
  /** Últimos cuadros por segundo medidos, para mostrarlos al adulto. */
  fps: number | null;
}

export function readFluidity(): Fluidity {
  try {
    const saved = JSON.parse(readStorage(KEY) ?? '{}');
    return {
      mode: saved.mode === 'nice' || saved.mode === 'fast' ? saved.mode : 'auto',
      step: Number.isInteger(saved.step) ? Math.min(LIGHTEST, Math.max(0, saved.step)) : 0,
      fps: Number.isFinite(saved.fps) ? saved.fps : null
    };
  } catch {
    return { mode: 'auto', step: 0, fps: null };
  }
}

const save = (change: Partial<Fluidity>) => writeStorage(KEY, JSON.stringify({ ...readFluidity(), ...change }));

/** Elegir a mano. Volver a «automática» mide de nuevo desde la mejor imagen. */
export function choosePicture(mode: PictureMode): void {
  save({ mode, step: 0 });
}

/** Tras una caída gráfica se vuelve con lo más liviano. */
export function startLight(): void {
  save({ mode: 'auto', step: LIGHTEST });
}

export function getPictureStep(): number {
  const { mode, step } = readFluidity();
  return mode === 'nice' ? 0 : mode === 'fast' ? LIGHTEST : step;
}

/** Cuadros por ventana de medida. */
const WINDOW = 90;
/** Cuadros que se dejan pasar al llegar y después de cada cambio, mientras se preparan los materiales. */
const SETTLE = 60;
/** Bajo este ritmo se nota al arrastrar una pieza. */
const SLOW = 1 / 33;

/** Recibe la duración de cada cuadro y dice cuándo cambiar de paso. */
export class FluidityMeter {
  private times: number[] = [];
  private wait = SETTLE;
  /** Ritmo antes del primer cambio: si aligerar no ayuda, no vale la pena perder imagen. */
  private before: number | null = null;
  private isDone: boolean;

  constructor(public step = getPictureStep(), mode: PictureMode = readFluidity().mode) {
    this.isDone = mode !== 'auto';
  }

  /** Paso nuevo, o `null` si todo sigue igual. */
  feed(seconds: number): number | null {
    // Un cuadro larguísimo es una carga o una vuelta de otra app, no el ritmo del juego
    if (!(seconds > 0) || seconds > 0.4) return null;
    if (this.wait > 0) {
      this.wait--;
      return null;
    }
    this.times.push(seconds);
    if (this.times.length < WINDOW) return null;
    const pace = this.times.sort((a, b) => a - b)[WINDOW / 2];
    this.times = [];
    save({ fps: Math.round(1 / pace) });
    if (this.isDone || pace <= SLOW) return null;
    if (this.step === LIGHTEST) {
      this.isDone = true;
      // Lo que frena no es dibujar: se recupera la nitidez
      return this.before !== null && pace > this.before * 0.85 ? this.change(1) : null;
    }
    this.before ??= pace;
    return this.change(this.step + 1);
  }

  private change(step: number): number {
    this.step = step;
    this.wait = SETTLE;
    save({ step });
    return step;
  }
}
