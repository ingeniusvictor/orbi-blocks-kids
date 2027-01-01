/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que ENERGY enseña a hacer, una cosa a la vez y señalando con una mano. Los primeros pasos van
 * seguidos la primera vez; lo demás aparece solo cuando sirve y si el niño aún no lo ha usado. Hacerlo
 * por su cuenta también cuenta como aprendido.
 */

import { BlockInstance } from '../../types';
import { readStorage, writeStorage } from '../../shared/persistence/safeStorage';
import { createSavedIds } from '../../shared/persistence/savedIds';
import { Line } from '../heroTalk/lessons';

/** Lo que está pasando en el taller, visto desde quien enseña. */
export interface PlayView {
  blocks: BlockInstance[];
  /** Pieza en la mano. */
  holding: string | null;
  holdingFigure: boolean;
  colorId: string | null;
  selected: boolean;
  shelfOpen: boolean;
  playing: 'walk' | 'drive' | 'fly' | null;
  ride: 'drive' | 'fly' | null;
  rooms: number;
  canUndo: boolean;
  /** Veces que se movió la cámara. */
  looks: number;
}

/** `spot`: el lugar de la mesa que se está mostrando. Lo demás es un botón. */
export type Target = 'spot' | (string & {});
export type Gesture = 'tap' | 'drag' | 'swipe';
export interface Cue { gesture: Gesture; at: Target; to?: Target }

export interface Skill {
  id: string;
  text: string;
  cue: (now: PlayView) => Cue;
  /** Botón que, al tocarlo, demuestra que ya se sabe. */
  button?: string;
  /** Mando que se demuestra con solo apoyar el dedo: un arrastre no llega a ser un toque de botón. */
  control?: string;
  isDone?: (now: PlayView, before: PlayView) => boolean;
  /** Cuándo sirve. */
  isUseful?: (now: PlayView) => boolean;
  /** Muestra dónde va una pieza encima de la última. */
  stacks?: boolean;
  /** Señala lo último que se puso. */
  pointsAtLast?: boolean;
  /** Hace falta ya: con algo en la mano no se espera. */
  isUrgent?: boolean;
}

const label = (name: string) => `[aria-label="${name}"]`;
export const getPieceButton = (id: string) => `nav[aria-label="Piezas"] [data-piece="${id}"]`;
export const getColorButton = (id: string) => `[role="group"][aria-label="Colores"] [data-color="${id}"]`;
export const HERO_BUTTON = '[data-guide="hero"]';

const SQUARE = 'block_2x2';
const PLACE: Cue = { gesture: 'tap', at: label('Poner la pieza') };
const isFree = (now: PlayView) => !now.playing && !now.holding && !now.holdingFigure;

/** Van uno tras otro la primera vez que se juega. */
export const FIRST_STEPS: readonly Skill[] = [
  {
    id: 'piece', text: '¡Hola! Soy ENERGY. ¿Jugamos? Toma esta pieza con el dedo y llévala a la mesa.',
    cue: now => (now.holding ? PLACE : { gesture: 'drag', at: getPieceButton(SQUARE), to: 'spot' }),
    isDone: (now, before) => now.blocks.length > before.blocks.length
  },
  {
    id: 'color', text: '¡Muy bien! Estos círculos son los colores. Toca uno y tu pieza cambia.',
    cue: now => ({ gesture: 'tap', at: getColorButton(now.colorId === 'kinetrix' ? 'hydro' : 'kinetrix') }),
    isDone: (now, before) => now.colorId !== before.colorId
  },
  {
    id: 'stack', text: 'Ahora toma otra pieza y ponla encima. ¡Así se hace una torre!', stacks: true,
    cue: now => (now.holding ? PLACE : { gesture: 'drag', at: getPieceButton(SQUARE), to: 'spot' }),
    isDone: (now, before) => now.blocks.some(block => (block.z || 0) > 0 && !before.blocks.some(old => old.instanceId === block.instanceId))
  },
  {
    id: 'look', text: 'Pasa el dedo por el suelo, así, y mira tu mundo por todos lados.',
    cue: () => ({ gesture: 'swipe', at: 'spot' }),
    isDone: (now, before) => now.looks > before.looks
  },
  {
    id: 'figures', text: 'Aquí hay casas, autos y animales listos para poner. ¡Toca y elige uno!',
    cue: () => ({ gesture: 'tap', at: label('Figuras') }), button: label('Figuras'),
    isDone: now => now.shelfOpen
  },
  {
    id: 'hero', text: '¡Ya sabes jugar! Toca este botón y construimos algo juntos.',
    cue: () => ({ gesture: 'tap', at: HERO_BUTTON }), button: HERO_BUTTON, isUseful: isFree
  }
];

/** De a uno, con calma. */
export const TIPS: readonly Skill[] = [
  {
    id: 'drop', text: '¡Qué lindo! Ahora toca la mesa donde lo quieras dejar.', isUrgent: true, isUseful: now => !now.playing && now.holdingFigure,
    cue: () => ({ gesture: 'tap', at: 'spot' }), isDone: (now, before) => !now.holdingFigure && now.blocks.length > before.blocks.length
  },
  {
    id: 'ride', text: '¡Esto anda! Toca el botón verde y sal a manejar.', isUseful: now => isFree(now) && !!now.ride,
    cue: now => ({ gesture: 'tap', at: label(now.ride === 'fly' ? 'Volar mi nave' : 'Conducir mi vehículo') }), button: `${label('Volar mi nave')}, ${label('Conducir mi vehículo')}`
  },
  {
    id: 'walk', text: 'Toca mi cara y paseamos juntos por lo que construiste.', isUseful: now => isFree(now) && now.blocks.length >= 4,
    cue: () => ({ gesture: 'tap', at: label('Pasear con ENERGY') }), button: label('Pasear con ENERGY')
  },
  {
    id: 'steer', text: 'Mueve este círculo y yo camino. ¡También voy donde tú toques!', isUrgent: true, isUseful: now => now.playing === 'walk',
    cue: () => ({ gesture: 'swipe', at: label('Caminar') }), control: label('Caminar')
  },
  {
    id: 'walk-build', text: 'Toca el martillo y construye mientras paseas.', isUseful: now => now.playing === 'walk',
    cue: () => ({ gesture: 'tap', at: label('Construir aquí') }), button: label('Construir aquí')
  },
  {
    id: 'undo', text: '¿Te equivocaste? No pasa nada. Esta flecha deshace lo último.', isUseful: now => isFree(now) && now.canUndo && now.blocks.length >= 3,
    cue: () => ({ gesture: 'tap', at: label('Deshacer') }), button: label('Deshacer')
  },
  {
    id: 'move', text: '¿Quieres cambiar algo de lugar? Ponle el dedo encima y llévalo.', isUseful: now => isFree(now) && now.blocks.length >= 3, pointsAtLast: true,
    cue: () => ({ gesture: 'swipe', at: 'spot' }),
    isDone: (now, before) => now.blocks.length === before.blocks.length
      && now.blocks.some(block => before.blocks.some(old => old.instanceId === block.instanceId && (old.x !== block.x || old.y !== block.y)))
  },
  {
    id: 'turn', text: 'Con este botón giras la pieza para el otro lado.', isUseful: now => !now.playing && (now.selected || !!now.holding || now.holdingFigure),
    cue: () => ({ gesture: 'tap', at: label('Girar') }), button: label('Girar')
  },
  {
    id: 'delete', text: '¿No te gustó? Toca la pieza y después el basurero.', isUseful: now => isFree(now) && now.blocks.length >= 4, pointsAtLast: true,
    cue: now => (now.selected ? { gesture: 'tap', at: label('Borrar') } : { gesture: 'tap', at: 'spot' }), button: label('Borrar')
  },
  {
    id: 'night', text: 'Toca la luna y mira cómo se ve todo de noche.', isUseful: now => isFree(now) && now.blocks.length >= 2,
    cue: () => ({ gesture: 'tap', at: '[data-guide="night"]' }), button: '[data-guide="night"]'
  },
  {
    id: 'houses', text: '¡Esta casa se abre! Toca aquí y mira adentro.', isUseful: now => isFree(now) && now.rooms > 0,
    cue: () => ({ gesture: 'tap', at: '[data-guide="houses"]' }), button: '[data-guide="houses"]'
  },
  {
    id: 'keep', text: '¿Te encantó lo que hiciste? Guárdalo con la estrella y úsalo otra vez.', isUseful: now => isFree(now) && now.selected,
    cue: () => ({ gesture: 'tap', at: label('Guardar en mis figuras') }), button: label('Guardar en mis figuras')
  },
  {
    id: 'more', text: 'Aquí hay muchísimas piezas más. Pídele a un grande que te acompañe.', isUseful: now => isFree(now) && now.blocks.length >= 12,
    cue: () => ({ gesture: 'tap', at: label('Más piezas') }), button: label('Más piezas')
  },
  {
    id: 'worlds', text: 'Toca la casita si quieres conocer otros mundos. ¡Lo que hiciste queda guardado!', isUseful: now => isFree(now) && now.blocks.length >= 10,
    cue: () => ({ gesture: 'tap', at: label('Volver') }), button: label('Volver')
  }
];

export const SKILLS: readonly Skill[] = [...FIRST_STEPS, ...TIPS];

export const getSkillLine = ({ id, text }: Skill): Line => ({ key: `ver-${id}`, text });

const KNOWN_KEY = 'orbi_blocks_known_skills';
/** Lo que ya sabe hacer, en este aparato. `calma`: se pidió jugar sin los primeros pasos. */
export const knownSkills = createSavedIds(KNOWN_KEY);
/** Para un hermano, o para verlo juntos: los primeros pasos vuelven a empezar. */
export const teachAgain = (): boolean => writeStorage(KNOWN_KEY, '[]');

const QUIET_KEY = 'orbi_blocks_guide';
/** ENERGY y los héroes solo enseñan y proponen si se les pide. */
export const isGuideQuiet = (): boolean => readStorage(QUIET_KEY) === 'quiet';
export const setGuideQuiet = (quiet: boolean): boolean => writeStorage(QUIET_KEY, quiet ? 'quiet' : 'on');
export const CALM = 'calma';
/** Lo que ya construyó con un héroe o contó con ENERGY. */
export const doneTogether = createSavedIds('orbi_blocks_done_together');
