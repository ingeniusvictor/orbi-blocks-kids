/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que cada héroe cuenta de su energía. Se escucha si se quiere: no hay preguntas, premios ni
 * nada que quede pendiente. Todo lo que se dice es verdad, aunque se diga en pocas palabras.
 */

import { BlockInstance } from '../../types';

/** En `false`, los héroes solo decoran su mundo. */
export const HERO_TALK_ENABLED = true;

export interface LessonPage {
  title: string;
  text: string;
  /** Dibujo de `LessonPicture`, o piezas de algo para construir. */
  picture: 'sun' | 'panel' | BlockInstance[];
}

export interface Lesson {
  hero: string;
  pages: LessonPage[];
  /** Para que un adulto lo lea y lo converse. No se dice en voz alta. */
  more: string;
}

const piece = (blockDefinitionId: string, colorId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `lesson-${x}-${y}-${z}`, blockDefinitionId, colorId, x, y, z, rotation
} as BlockInstance);

/** Se hace con la bandeja del Pequeño constructor: puerta roja, ventana celeste y paneles azules encima. */
const SOLAR_HOUSE: BlockInstance[] = [
  ...[0, 1].flatMap(z => [10, 12, 14].flatMap(x => [10, 12].map(y =>
    piece('block_2x2', y === 12 && x === 12 && z === 0 ? 'kinetrix' : x === 14 && y === 10 && z === 1 ? 'aero' : 'foton', x, y, z)))),
  ...[10, 12, 14].flatMap(x => [10, 12].map(y => piece('block_2x2', 'hydro', x, y, 2))),
  piece('orbi_block_2x4', 'hydro', 11, 11, 3),
  piece('block_alto_1x1', 'termo', 18, 12), piece('orbi_copa_arbol', 'aton', 17.5, 11.5, 2)
];

/** Por identificador de mundo. FOTON es el piloto. */
const LESSONS: Partial<Record<string, Lesson>> = {
  foton: {
    hero: 'FOTON',
    pages: [
      { title: '¡Hola! Soy FOTON', text: 'Soy la energía de la luz. El Sol nos da luz y calor cada día.', picture: 'sun' },
      { title: 'Atrapo la luz', text: 'Un panel solar recibe la luz del Sol y la convierte en electricidad. ¡Y la lámpara se enciende!', picture: 'panel' },
      { title: '¡Ahora tú!', text: '¿Hacemos una casa con paneles azules en el techo?', picture: SOLAR_HOUSE }
    ],
    more: 'La luz viaja en paquetes diminutos llamados fotones: de ahí viene mi nombre. De noche los paneles descansan, y por eso parte de la electricidad se guarda en baterías. Importante: nunca se mira directo al Sol, porque daña los ojos.'
  }
};

export const getLesson = (worldId: string | undefined): Lesson | undefined =>
  HERO_TALK_ENABLED && worldId ? LESSONS[worldId] : undefined;
