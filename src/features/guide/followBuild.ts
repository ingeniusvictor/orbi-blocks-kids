/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dónde se arma lo que se construye con guía y cuánto lleva. Solo mira la mesa: nunca mueve ni borra
 * nada. Si el niño corre lo que ya puso, lo que falta lo sigue; si deshace, la guía vuelve con él.
 */

import { BlockInstance } from '../../types';
import { getPlacementProfile, isPlacementValid3D, isSupported3D } from '../builder/engine/builderEngine3D';

export interface Ground { columns: number; rows: number; worldId: string }
/** Casilla que se mira y, desde ahí, hacia dónde está quien mira. */
export interface ViewCenter { x: number; y: number; toward?: { x: number; y: number } }
/** Cuánto más lejos se va para no quedar escondido detrás de algo. */
const WORTH_WALKING = 16;

const getSize = (block: BlockInstance) => getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;

/** Se puede poner ahí ahora mismo. */
export function canGo(piece: BlockInstance, blocks: BlockInstance[], { columns, rows, worldId }: Ground): boolean {
  const { blockDefinitionId: id, x, y, z = 0, rotation } = piece;
  return isPlacementValid3D('', id, x, y, z, rotation, blocks, 0, 0, columns, rows, worldId) && isSupported3D('', id, x, y, z, rotation, blocks);
}

/**
 * El lugar libre más cercano a donde se mira, con espacio alrededor para trabajar con el dedo. Si algo
 * construido lo taparía, se busca otro un poco más allá.
 */
export function findRoom(pieces: BlockInstance[], blocks: BlockInstance[], near: ViewCenter, ground: Ground): { x: number; y: number } | null {
  const areas = pieces.map(piece => ({ x: piece.x, y: piece.y, ...getSize(piece) }));
  const left = Math.min(...areas.map(a => a.x));
  const top = Math.min(...areas.map(a => a.y));
  const w = Math.max(...areas.map(a => a.x + a.w)) - left;
  const d = Math.max(...areas.map(a => a.y + a.d)) - top;
  const taken = blocks.map(block => { const size = getSize(block); return { x: block.x, y: block.y, ...size, top: (block.z || 0) + size.h }; });
  const spots: { x: number; y: number; far: number }[] = [];
  const [cx, cy] = [Math.round(near.x - w / 2), Math.round(near.y - d / 2)];
  for (let y = Math.max(1, cy - 28); y <= Math.min(ground.rows - d - 1, cy + 28); y++) {
    for (let x = Math.max(1, cx - 28); x <= Math.min(ground.columns - w - 1, cx + 28); x++) spots.push({ x, y, far: Math.hypot(x - cx, y - cy) });
  }
  spots.sort((a, b) => a.far - b.far);
  const { toward } = near;
  const isHidden = (x: number, y: number) => !!toward && taken.some(each => {
    const [dx, dy] = [each.x + each.w / 2 - x - w / 2, each.y + each.d / 2 - y - d / 2];
    const ahead = dx * toward.x + dy * toward.y;
    const aside = Math.abs(dx * toward.y - dy * toward.x);
    return ahead > 0 && ahead < each.top * 1.5 + (d + each.d) / 2 + 1 && aside < (w + each.w) / 2;
  });
  let hidden: { x: number; y: number; far: number } | null = null;
  for (const { x, y, far } of spots) {
    if (hidden && far > hidden.far + WORTH_WALKING) return { x: hidden.x, y: hidden.y };
    if (taken.some(each => each.x < x + w + 1 && x - 1 < each.x + each.w && each.y < y + d + 1 && y - 1 < each.y + each.d)) continue;
    const at = { x: x - left, y: y - top };
    const there = moveBy(pieces, at.x, at.y);
    if (there.every((piece, i) => canGo(piece, [...blocks, ...there.slice(0, i)], ground))) {
      if (!isHidden(x, y)) return at;
      hidden ??= { ...at, far };
    }
  }
  return hidden && { x: hidden.x, y: hidden.y };
}

export const moveBy = (pieces: BlockInstance[], dx: number, dy: number): BlockInstance[] =>
  (dx || dy ? pieces.map(piece => ({ ...piece, x: piece.x + dx, y: piece.y + dy })) : pieces);

/** Es esa pieza en ese lugar. El color lo elige el niño. */
export function fills(block: BlockInstance, piece: BlockInstance): boolean {
  if (block.blockDefinitionId !== piece.blockDefinitionId || (block.z || 0) !== (piece.z || 0)) return false;
  if (Math.abs(block.x - piece.x) > 0.1 || Math.abs(block.y - piece.y) > 0.1) return false;
  const [a, b] = [getSize(block), getSize(piece)];
  return a.w === b.w && a.d === b.d;
}

export interface Progress { pieces: BlockInstance[]; placed: (string | null)[]; /** La que toca ahora, o -1 si está completa. */ next: number }

export function followBuild(pieces: BlockInstance[], placed: readonly (string | null)[], blocks: BlockInstance[]): Progress {
  const moves = new Map<string, [number, number]>([['0 0', [0, 0]]]);
  placed.forEach((id, i) => {
    const block = id && blocks.find(each => each.instanceId === id);
    if (block) moves.set(`${block.x - pieces[i].x} ${block.y - pieces[i].y}`, [block.x - pieces[i].x, block.y - pieces[i].y]);
  });
  let best: Progress | null = null;
  let most = -1;
  for (const [dx, dy] of moves.values()) {
    const there = moveBy(pieces, dx, dy);
    const used = new Set<string>();
    const found = there.map(piece => {
      const block = blocks.find(each => !used.has(each.instanceId) && fills(each, piece));
      if (block) used.add(block.instanceId);
      return block?.instanceId ?? null;
    });
    if (used.size > most) {
      most = used.size;
      best = { pieces: there, placed: found, next: found.indexOf(null) };
    }
  }
  return best!;
}
