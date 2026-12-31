/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que ENERGY puede llevar en las manos: las piezas de la bandeja corta y los muebles.
 */

import { BlockInstance } from '../../types';
import { getBlockDefinitionById } from '../../data/blockCatalog';
import { FIGURES } from '../figures/figures';
import { moveTo, quarterTurn } from '../figures/groupPlacement';
import { LITTLE_PIECES } from '../littleBuilder/builderLevel';

export interface Tool { kind: 'piece' | 'figure'; id: string }

/** La casa entera se pone desde el taller: a pie taparía a ENERGY. */
export const HOME_FIGURES = FIGURES.filter(figure => figure.theme === 'home' && figure.id !== 'furnished-house');

export const FIRST_PIECE: Tool = { kind: 'piece', id: LITTLE_PIECES[0].id };
export const FIRST_FURNITURE: Tool = { kind: 'figure', id: HOME_FIGURES[0].id };

/** Sus piezas, giradas `turns` cuartos de vuelta y con la esquina en el origen. */
export function getHand({ kind, id }: Tool, colorId: string | null, turns: number): BlockInstance[] {
  const pieces = kind === 'figure' ? FIGURES.find(figure => figure.id === id)!.pieces
    : [{ blockDefinitionId: id, x: 0, y: 0, z: 0, rotation: 0, colorId: colorId ?? getBlockDefinitionById(id).defaultColor }];
  let hand = pieces.map((piece, i): BlockInstance => ({ ...piece, instanceId: `hand_${i}` }));
  for (let i = 0; i < turns % 4; i++) hand = quarterTurn(hand);
  return moveTo(hand, { x: 0, y: 0, z: 0 });
}
