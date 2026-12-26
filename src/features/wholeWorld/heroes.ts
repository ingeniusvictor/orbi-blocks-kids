/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El héroe gigante de cada mundo, con los modelos del director. Para añadir otro basta con dejar
 * `public/heroes/<energía>.glb` y anotarlo aquí. Sin modelo (GAIA) queda una figura de bloques.
 */

export interface HeroModel {
  /** Archivo dentro de `public/heroes/`. */
  file: string;
  /** Giro en radianes si el modelo no mira hacia +z. */
  turn?: number;
  /** Animación que repite. Sin ella se usa la primera que se llame «idle», o ninguna. */
  clip?: string;
}

/** Por identificador de mundo: `foton`, `hydro`… y `city`. */
export const HERO_MODELS: Partial<Record<string, HeroModel>> = {
  foton: { file: 'foton.glb' },
  hydro: { file: 'hydro.glb' },
  aero: { file: 'aero.glb' },
  termo: { file: 'termo.glb' },
  magne: { file: 'magne.glb' },
  aton: { file: 'aton.glb' },
  kinetrix: { file: 'kinetrix.glb' },
  h2nova: { file: 'h2nova.glb' },
  quantum: { file: 'quantum.glb' }
};

/** Alto de cualquier héroe en casillas. Cada modelo se ajusta a esta medida. */
export const HERO_HEIGHT = 13;
