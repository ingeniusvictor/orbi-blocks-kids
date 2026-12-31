/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Todo lo que se dice al guiar, para grabarlo. ENERGY enseña y cuenta con una sola voz en todos los
 * mundos; cada héroe propone, dirige lo suyo y presenta su color.
 */

import { Line } from '../heroTalk/lessons';
import { getBuildLines, getBuilds, NUMBER_BUILDS } from './builds';
import { getNumberLines } from './maths';
import { getQuestionLines, getQuestions } from './questions';
import { getSkillLine, SKILLS } from './skills';

export { GUIDE } from '../heroTalk/heroVoice';

const COLOR_WORDS: Record<string, string> = {
  foton: '¡Amarillo! Soy FOTON y es mi color, como la luz del Sol.',
  hydro: '¡Azul! Soy HYDRO y es mi color, como el agua del mar.',
  aero: '¡Celeste! Soy AERO y es mi color, como el cielo con viento.',
  termo: '¡Naranjo! Soy TERMO y es mi color, como el fuego.',
  magne: '¡Rosado! Soy MAGNE y es mi color, el de los imanes.',
  aton: '¡Verde! Soy ATON y es mi color, el de los átomos.',
  kinetrix: '¡Rojo! Soy KINETRIX y es mi color, el de la velocidad.',
  h2nova: '¡Turquesa! Soy H2NOVA y es mi color, el del hidrógeno limpio.',
  quantum: '¡Morado! Soy QUANTUM y es mi color, el de lo más chiquitito.',
  gaia: '¡Blanco! Soy GAIA. Si juntas la luz de todos los colores, sale el mío.'
};

/** Cómo se presenta un color la primera vez que se elige. */
export const getColorLine = (colorId: string): Line | null => (COLOR_WORDS[colorId] ? { key: 'color', text: COLOR_WORDS[colorId] } : null);

export const MENU_LINE: Line = { key: 'menu', text: '¡Qué bueno que viniste! ¿Qué hacemos juntos? Elige un dibujo.' };
export const QUIZ_OFFER: Line = { key: 'quiz', text: '¡Tengo una pregunta para ti! ¿Jugamos?' };

export const ALMOST: readonly Line[] = [
  { key: 'casi1', text: 'Esa no es. ¡Mira otra vez!' },
  { key: 'casi2', text: '¡Casi! Prueba con otra.' },
  { key: 'casi3', text: '¡Uy, esa no! ¡Tú puedes!' }
];
export const NUMBERS_OFFER: Line = { key: 'numbers', text: '¿Contamos juntos? ¡Es fácil!' };
export const GO_ON: Line = { key: 'sigue', text: '¡Tu idea también me gusta! Sigue tú.' };
export const NO_ROOM: Line = { key: 'no-cabe', text: 'Aquí hay tantas cosas que no cabe. ¡Busquemos un lugar vacío!' };

/** Lo de ENERGY, en cualquier mundo. */
export const getGuideLines = (): Line[] => [
  ...SKILLS.map(getSkillLine), ...ALMOST, NUMBERS_OFFER, GO_ON, NO_ROOM, ...getNumberLines(),
  ...NUMBER_BUILDS.flatMap(build => { const { invite, steps, end } = getBuildLines(build); return [invite, ...steps, end]; })
];

/** Lo que cada héroe dice al construir, preguntar y presentar su color. */
export const getHeroGuideLines = (worldId: string): Line[] => [
  MENU_LINE, QUIZ_OFFER, ...[getColorLine(worldId)].filter(line => line !== null),
  ...getBuilds(worldId).flatMap(build => { const { invite, steps, end } = getBuildLines(build); return [invite, ...steps, end]; }),
  ...getQuestions(worldId).flatMap(question => Object.values(getQuestionLines(question)))
];
