/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BackgroundDefinition } from '../types';

export const BACKGROUNDS: BackgroundDefinition[] = [
  {
    id: 'mesa_clara',
    nameKey: 'Mesa de Juegos',
    cssClass: 'bg-amber-50/70',
    bgColor: '#FFFBEB',
    gridColor: '#F59E0B',
  },
  {
    id: 'prado',
    nameKey: 'Prado Verde',
    cssClass: 'bg-gradient-to-b from-sky-200 to-emerald-100',
    bgColor: '#E0F2FE',
    gridColor: '#10B981',
    skyAndGround: true,
  },
  {
    id: 'cielo',
    nameKey: 'Cielo Azul',
    cssClass: 'bg-gradient-to-b from-sky-400 to-sky-100',
    bgColor: '#38BDF8',
    gridColor: '#0284C7',
  },
  {
    id: 'espacio_abstracto',
    nameKey: 'Espacio Creativo',
    cssClass: 'bg-gradient-to-br from-violet-100 via-pink-100 to-cyan-100',
    bgColor: '#FAE8FF',
    gridColor: '#EC4899',
  }
];

export function getBackgroundById(id: string): BackgroundDefinition {
  return BACKGROUNDS.find(b => b.id === id) || BACKGROUNDS[0];
}
