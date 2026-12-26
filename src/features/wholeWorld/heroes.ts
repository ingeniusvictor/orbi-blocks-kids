/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El héroe gigante de cada mundo. Para poner el modelo definitivo de una energía basta con dejar
 * `public/heroes/<energía>.glb` y anotarlo aquí; mientras tanto la representa una figura de bloques.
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
export const HERO_MODELS: Partial<Record<string, HeroModel>> = {};

/** Alto de cualquier héroe en casillas. Cada modelo se ajusta a esta medida. */
export const HERO_HEIGHT = 13;
