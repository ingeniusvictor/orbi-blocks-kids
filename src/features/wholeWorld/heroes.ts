/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El héroe de cada mundo, con los modelos del director. Para añadir otro se le ponen los huesos con
 * `scripts/heroes/rig.py`, se deja en `public/heroes/<energía>.glb` y se anota aquí. Sin modelo
 * (GAIA) queda una figura de bloques.
 */

export interface HeroModel {
  /** Archivo dentro de `public/heroes/`. */
  file: string;
  /** Se esculpió corriendo o en el aire: para estar de pie hay que enderezarle las piernas. */
  straight?: boolean;
}

/** Por identificador de mundo: `foton`, `hydro`… y `city`. */
export const HERO_MODELS: Partial<Record<string, HeroModel>> = {
  foton: { file: 'foton.glb' },
  hydro: { file: 'hydro.glb' },
  aero: { file: 'aero.glb', straight: true },
  termo: { file: 'termo.glb' },
  magne: { file: 'magne.glb' },
  aton: { file: 'aton.glb' },
  kinetrix: { file: 'kinetrix.glb', straight: true },
  h2nova: { file: 'h2nova.glb' },
  quantum: { file: 'quantum.glb' }
};

/** Alto de cualquier héroe en casillas. Cada modelo se ajusta a esta medida. */
export const HERO_HEIGHT = 13;
