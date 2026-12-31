/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que piden los vecinos. Un pedido es una idea con dibujo: no vence, no se pierde y no da nada
 * a cambio. Vale la figura lista y también la hecha a mano, a la manera de cada uno.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { getFigure, getPhotoPath } from '../figures/figures';
import { findFlyers } from '../flight/flyerAssembly';
import { findVehicles, getConnectedGroups } from '../livingBuilds/vehicleAssembly';
import { hasSpan } from '../missions/missions';

export interface Wish {
  id: string;
  /** Lo que dice y se lee en su globo. */
  text: string;
  /** Figura que se dibuja: una manera de cumplirlo. */
  figure: string;
  /** Cuántas hay. El pedido se cumple cuando hay una más que al pedirlo. */
  count: (blocks: BlockInstance[]) => number;
}

const countOf = (...ids: string[]) => (blocks: BlockInstance[]) => blocks.filter(block => ids.includes(block.blockDefinitionId)).length;
const countFigures = (...ids: string[]) => (blocks: BlockInstance[]) =>
  new Set(blocks.filter(block => ids.includes(block.starterBuildType ?? '')).map(block => block.assemblyId ?? block.starterBuildType)).size;
const getTop = (group: BlockInstance[]) => Math.max(...group.map(block =>
  (block.z || 0) + getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions.h));

export const WISHES: readonly Wish[] = [
  { id: 'tree', text: '¿Me haces un árbol? ¡Quiero sombra!', figure: 'tree', count: countOf('orbi_copa_arbol', 'NATURE-02') },
  { id: 'car', text: '¿Me haces un auto? ¡Quiero pasear!', figure: 'car', count: blocks => findVehicles(blocks).length },
  { id: 'friend', text: '¿Me haces un amigo con ojos?', figure: 'duck', count: countOf('CREATURE-01') },
  { id: 'bridge', text: '¿Me haces un puente para cruzar?', figure: 'bridge', count: blocks => getConnectedGroups(blocks).filter(group => hasSpan(group, 1) || group.some(block => block.blockDefinitionId === 'orbi_arco_largo_4x1')).length },
  { id: 'tower', text: '¿Me haces una torre muy, muy alta?', figure: 'lighthouse', count: blocks => getConnectedGroups(blocks).filter(group => getTop(group) >= 6).length },
  { id: 'light', text: '¿Me haces un farol para la noche?', figure: 'lamp', count: blocks => countFigures('lamp', 'traffic-light')(blocks) + getConnectedGroups(blocks).filter(group => group.some(block => block.colorId === 'foton' && (block.z || 0) >= 2)).length },
  { id: 'plane', text: '¿Me haces un avión? ¡Quiero volar!', figure: 'orbi-airplane-starter', count: blocks => findFlyers(blocks).length },
  { id: 'fountain', text: '¿Me haces una fuente con agua azul?', figure: 'fountain', count: blocks => getConnectedGroups(blocks).filter(group => group.filter(block => block.colorId === 'hydro' || block.colorId === 'aero').length >= 3).length },
  { id: 'house', text: '¿Me haces otra casa? ¡Viene mi amiga!', figure: 'house', count: countOf('HABITAT-01', 'orbi_marco_puerta_2x3') }
];

export const NEIGHBOUR_LINES = {
  hello: '¡Hola! Soy tu vecino nuevo. ¡Qué linda casa hiciste!',
  thanks: ['¡Gracias! ¡Quedó precioso!', '¡Era justo lo que quería! ¡Gracias!', '¡Yupi! ¡Me encanta!']
};

/** Todo lo que se graba con la voz de los vecinos. */
export const getNeighbourLines = (): { key: string; text: string }[] => [
  { key: 'hello', text: NEIGHBOUR_LINES.hello },
  ...NEIGHBOUR_LINES.thanks.map((text, i) => ({ key: `thanks${i + 1}`, text })),
  ...WISHES.map(({ id, text }) => ({ key: id, text }))
];

/** Elige algo que todavía no exista; si ya hay de todo, algo de lo que haya menos. */
export function chooseWish(blocks: BlockInstance[], turn: number, last?: string): Wish {
  const options = WISHES.filter(({ id }) => id !== last).map((wish, i) => ({ wish, has: wish.count(blocks), order: (i + turn * 5) % WISHES.length }));
  options.sort((a, b) => a.has - b.has || a.order - b.order);
  return options[0].wish;
}

export const getWishPhoto = ({ figure }: Wish): string => getPhotoPath(getFigure(figure)!);
