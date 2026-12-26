/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cada mundo tiene cielo, niebla y luz propios, pero el color de una pieza es su energía:
 * un niño debe reconocer FOTON o HYDRO en cualquier mundo. Estas reglas dejan que el mundo
 * tiña la escena sin esconder ni confundir las piezas.
 */

/** Parte máxima del color que la niebla puede tapar en la esquina más lejana de la mesa. */
export const MAX_FOG_ON_TABLE = 0.12;
/** Cuánto del tono del mundo conserva la luz; el resto es luz blanca. */
export const WORLD_LIGHT_TINT = 0.25;
export const MIN_AMBIENT_INTENSITY = 0.65;
export const MIN_MAIN_LIGHT_INTENSITY = 0.85;
/**
 * Los mundos se diseñaron con la escala antigua de three.js, donde una luz de 1 mostraba el color
 * entero. Hoy muestra un tercio, y todo se veía apagado: el amarillo FOTON salía ocre.
 */
export const AMBIENT_GAIN = 2;
export const SUN_GAIN = 2.4;
export const FILL_GAIN = 2;
/** Luz propia de cada pieza: apenas un resto, para que las sombras le den volumen sin apagarla. */
export const PIECE_GLOW = 0.15;

/** Densidad de niebla (exponencial cuadrática) que respeta `MAX_FOG_ON_TABLE`. */
export function getReadableFogDensity(designed: number, cameraDistance: number, columns: number, rows: number): number {
  const farthest = cameraDistance + Math.hypot(columns, rows) / 2;
  return Math.min(designed, Math.sqrt(-Math.log(1 - MAX_FOG_ON_TABLE)) / farthest);
}

/** Mezcla un color de luz con blanco para que no altere el color de las piezas. */
export function softenLightColor(color: number): number {
  const channel = (shift: number) => {
    const value = (color >> shift) & 0xff;
    return Math.round(255 + (value - 255) * WORLD_LIGHT_TINT) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}
