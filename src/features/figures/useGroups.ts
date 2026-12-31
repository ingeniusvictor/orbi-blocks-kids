/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Figuras en la mano y piezas elegidas. Una figura sigue al puntero hasta que el niño toca dónde
 * la quiere; después se puede mover entera, de a una pieza o por partes.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BlockInstance } from '../../types';
import { soundManager } from '../../shared/audio/SoundManager';
import { getConnectedGroups } from '../livingBuilds/vehicleAssembly';
import { getBox, Ground, moveTo, quarterTurn, settle, settleNear, Spot } from './groupPlacement';
import { dropRiders, findRiders } from './riders';
import { getFigure } from './figures';

/** `whole`: todo lo unido. `piece`: solo la que se tocó. `several`: las que se van tocando. */
export type Scope = 'whole' | 'piece' | 'several';

export interface Held {
  /** Figura o copia que está en la mano, ya puesta donde quedaría. */
  pieces: BlockInstance[];
  figureId: string | null;
  fits: boolean;
}

/** Punto del mundo en casillas, con decimales. */
export interface Point { x: number; y: number }

/** Un dedo o un clic rara vez acierta el lugar exacto: hasta aquí se corrige solo. */
const REACH = 5;

interface Options {
  blocks: BlockInstance[];
  setBlocks: (blocks: BlockInstance[]) => void;
  pushHistory: (before: BlockInstance[]) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  ground: Ground;
  /** Techos apartados: no sirven de apoyo mientras se ve adentro de las casas. */
  hidden?: ReadonlySet<string>;
  /** Lo que se está mirando: ahí aparece la figura, y no en el centro de un mundo enorme. */
  viewCenter: React.RefObject<Point | null>;
  say: (message: string) => void;
  onPlaced: (ids: string[]) => void;
}

const newStamp = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

export function useGroups({ blocks, setBlocks, pushHistory, selectedId, setSelectedId, ground, hidden, viewCenter, say, onPlaced }: Options) {
  // ——— Figura en la mano ———
  const [hand, setHand] = useState<{ pieces: BlockInstance[]; figureId: string | null; home: Point; name?: string } | null>(null);
  const [aim, setAim] = useState<Point | null>(null);

  const cornerFor = useCallback((pieces: BlockInstance[], point: Point): Point => {
    const { w, d } = getBox(pieces);
    const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
    return { x: clamp(Math.round(point.x - w / 2), ground.columns - w), y: clamp(Math.round(point.y - d / 2), ground.rows - d) };
  }, [ground]);

  const held = useMemo((): Held | null => {
    if (!hand) return null;
    const corner = cornerFor(hand.pieces, aim ?? hand.home);
    const spot = settle(hand.pieces, corner.x, corner.y, blocks, ground, { hidden });
    return { pieces: moveTo(hand.pieces, spot ?? { ...corner, z: 0 }), figureId: hand.figureId, fits: !!spot };
  }, [hand, aim, blocks, ground, hidden, cornerFor]);

  const take = (pieces: Omit<BlockInstance, 'instanceId'>[], figureId: string | null, near?: Point, name?: string) => {
    soundManager.playPick();
    const loose = moveTo(pieces, { x: 0, y: 0, z: 0 }).map((piece, i): BlockInstance => ({
      ...piece, instanceId: `preview_p${i}_${piece.blockDefinitionId}`,
      assemblyId: undefined, parentPieceInstanceId: undefined, parentConnectorId: undefined, childConnectorId: undefined
    }));
    const { w, d } = getBox(loose);
    const looking = near ?? viewCenter.current ?? { x: ground.columns / 2, y: ground.rows / 2 };
    const free = settleNear(loose, looking.x - w / 2, looking.y - d / 2, blocks, ground, 14, { hidden });
    setSelectedId(null);
    setAim(null);
    setHand({ pieces: loose, figureId, name, home: free ? { x: free.x + w / 2, y: free.y + d / 2 } : looking });
  };

  const letGo = () => { setHand(null); setAim(null); };

  const turnHeld = () => {
    soundManager.playRotate();
    setHand(current => current && { ...current, pieces: moveTo(quarterTurn(current.pieces), { x: 0, y: 0, z: 0 }) });
  };

  const nudgeHeld = (dx: number, dy: number) => {
    soundManager.playPick();
    setHand(current => current && {
      ...current,
      home: { x: Math.max(0, Math.min(ground.columns, current.home.x + dx)), y: Math.max(0, Math.min(ground.rows, current.home.y + dy)) }
    });
  };

  /** Pone la figura donde se tocó o, sin punto, donde se está mostrando. */
  const place = (point?: Point) => {
    if (!hand) return;
    const corner = cornerFor(hand.pieces, point ?? hand.home);
    const spot = settle(hand.pieces, corner.x, corner.y, blocks, ground, { hidden })
      ?? settleNear(hand.pieces, corner.x, corner.y, blocks, ground, REACH, { hidden });
    if (!spot) {
      soundManager.playError();
      say('Aquí no cabe. ¡Prueba en un lugar más despejado!');
      return;
    }
    soundManager.playSave();
    setSelectedId(put(moveTo(hand.pieces, spot), hand.figureId ?? 'copia', hand.figureId)[0].instanceId);
    letGo();
  };

  /** Suma al mundo piezas que ya están en su lugar. Una sola queda suelta; varias, juntas como figura. */
  const put = (pieces: BlockInstance[], name: string, figureId?: string | null): BlockInstance[] => {
    const id = `asm_${name}_${newStamp()}`;
    const now = Date.now();
    const placed = pieces.map((piece, i): BlockInstance => ({
      ...piece,
      instanceId: `${id}_p${i}_${piece.blockDefinitionId}`,
      assemblyId: pieces.length > 1 ? id : undefined,
      starterBuildType: figureId ?? undefined,
      createdAt: now,
      updatedAt: now
    }));
    pushHistory(blocks);
    setBlocks([...blocks, ...placed]);
    onPlaced(placed.map(piece => piece.instanceId));
    return placed;
  };

  // ——— Lo elegido ———
  const [choice, setChoice] = useState<{ key: string; scope: 'whole' | 'piece' } | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const selected = selectedId ? blocks.find(block => block.instanceId === selectedId) : undefined;
  const isPicking = !!selected && picked.includes(selected.instanceId);

  const scopeOf = useCallback((block: BlockInstance): 'whole' | 'piece' => {
    const key = block.assemblyId ?? block.instanceId;
    return choice?.key === key ? choice.scope : block.assemblyId ? 'whole' : 'piece';
  }, [choice]);

  /** Piezas que van juntas con esta: su figura o, si está suelta, todo lo que tenga encajado. */
  const getWhole = useCallback((block: BlockInstance): string[] => {
    const own = block.assemblyId
      ? blocks.filter(other => other.assemblyId === block.assemblyId)
      : getConnectedGroups(blocks).find(group => group.includes(block)) ?? [block];
    return own.map(other => other.instanceId);
  }, [blocks]);

  const scope: Scope | null = !selected ? null : isPicking ? 'several' : scopeOf(selected);
  const ids = useMemo(() => {
    if (!selected) return [];
    if (isPicking) return picked.filter(id => blocks.some(block => block.instanceId === id));
    return scopeOf(selected) === 'whole' ? getWhole(selected) : [selected.instanceId];
  }, [selected, isPicking, picked, blocks, scopeOf, getWhole]);
  const isGroup = ids.length > 1;

  const clear = () => {
    setPicked([]);
    setChoice(null);
    setSelectedId(null);
  };

  /** Se tocó una pieza, o el suelo (`null`). */
  const tap = (id: string | null) => {
    const block = id ? blocks.find(other => other.instanceId === id) : undefined;
    if (!block) {
      // Al elegir varias, errarle a una pieza no borra lo ya elegido
      if (!isPicking) clear();
      return;
    }
    if (isPicking) {
      const rest = picked.includes(block.instanceId) ? picked.filter(other => other !== block.instanceId) : [...picked, block.instanceId];
      setPicked(rest);
      setSelectedId(rest.length > 0 ? rest[rest.length - 1] : null);
      return;
    }
    setPicked([]);
    setSelectedId(block.instanceId);
  };

  const changeScope = (next: Scope) => {
    if (!selected) return;
    soundManager.playPick();
    setPicked(next === 'several' ? [selected.instanceId] : []);
    if (next !== 'several') setChoice({ key: selected.assemblyId ?? selected.instanceId, scope: next });
  };

  /** Qué se mueve al arrastrar esta pieza. El lienzo lo pregunta antes de que la selección se actualice. */
  const groupOf = (id: string): string[] => {
    if (ids.includes(id)) return ids;
    const block = blocks.find(other => other.instanceId === id);
    return block?.assemblyId && scopeOf(block) === 'whole' ? getWhole(block) : [id];
  };

  // ——— Mover, girar, copiar y borrar en grupo ———
  const split = (groupIds: string[], from: BlockInstance[]) => {
    const moving = new Set([...groupIds, ...findRiders(groupIds, from)]);
    return {
      group: from.filter(block => moving.has(block.instanceId)),
      others: from.filter(block => !moving.has(block.instanceId))
    };
  };

  const replace = (from: BlockInstance[], moved: BlockInstance[]) => {
    const byId = new Map(moved.map(block => [block.instanceId, { ...block, updatedAt: Date.now() }]));
    return from.map(block => byId.get(block.instanceId) ?? block);
  };

  const spotFor = (group: BlockInstance[], others: BlockInstance[], x: number, y: number): Spot | null => {
    const { w, d } = getBox(group);
    return settle(group, Math.max(0, Math.min(ground.columns - w, x)), Math.max(0, Math.min(ground.rows - d, y)), others, ground, { hidden });
  };

  const drag = useRef<{ from: BlockInstance[]; group: BlockInstance[]; others: BlockInstance[]; moved: boolean } | null>(null);

  const startDrag = (groupIds: string[]) => { drag.current = { from: blocks, ...split(groupIds, blocks), moved: false }; };

  /** `dx`, `dy` se cuentan desde donde empezó el arrastre. */
  const dragBy = (dx: number, dy: number) => {
    const current = drag.current;
    if (!current) return;
    const box = getBox(current.group);
    const spot = spotFor(current.group, current.others, box.x + dx, box.y + dy);
    if (!spot) return;
    if (!current.moved) {
      if (spot.x === box.x && spot.y === box.y) return;
      current.moved = true;
      pushHistory(current.from);
    }
    setBlocks(replace(current.from, moveTo(current.group, spot)));
  };

  const endDrag = () => {
    const current = drag.current;
    drag.current = null;
    if (current?.moved) soundManager.playSnap({ cells: 6, level: 0 });
  };

  const nudge = (dx: number, dy: number) => {
    const { group, others } = split(ids, blocks);
    const box = getBox(group);
    const spot = spotFor(group, others, box.x + dx, box.y + dy);
    if (!spot) {
      soundManager.playError();
      say('Ahí hay otras piezas. ¡Prueba hacia otro lado!');
      return;
    }
    soundManager.playPick();
    pushHistory(blocks);
    setBlocks(replace(blocks, moveTo(group, spot)));
  };

  const turn = () => {
    const { group, others } = split(ids, blocks);
    const { x, y, w, d } = getBox(group);
    const turned = quarterTurn(group);
    const [cx, cy] = [x + Math.trunc((w - d) / 2), y + Math.trunc((d - w) / 2)];
    const spot = spotFor(turned, others, cx, cy) ?? settleNear(turned, cx, cy, others, ground, 3);
    if (!spot) {
      soundManager.playError();
      say('No hay espacio para girar aquí. ¡Muévela un poquito!');
      return;
    }
    soundManager.playRotate();
    pushHistory(blocks);
    setBlocks(replace(blocks, moveTo(turned, spot)));
  };

  /** Deja en la mano una igual, para seguir armando la ciudad. */
  const copy = () => {
    const group = blocks.filter(block => ids.includes(block.instanceId));
    const { x, y, w, d } = getBox(group);
    const type = group.every(block => block.starterBuildType === group[0].starterBuildType) ? group[0].starterBuildType : undefined;
    take(group, type ?? null, { x: x + w * 1.5 + 1, y: y + d / 2 });
  };

  const remove = () => {
    soundManager.playDelete();
    pushHistory(blocks);
    setBlocks(dropRiders(ids, blocks, ground));
    clear();
  };

  /** Convierte lo elegido en una figura propia. */
  const join = () => {
    if (!isGroup) return;
    soundManager.playSnap({ cells: 8, level: 0 });
    pushHistory(blocks);
    const assemblyId = `asm_propia_${newStamp()}`;
    setBlocks(blocks.map(block => (ids.includes(block.instanceId) ? { ...block, assemblyId, starterBuildType: undefined } : block)));
    setPicked([]);
  };

  // Esc suelta la figura o deja de elegir; R gira
  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = event => {
      const target = event.target as HTMLElement | null;
      if (target?.matches?.('input, textarea, select, [contenteditable="true"]') || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        if (hand) letGo();
        else if (selected) clear();
      } else if (event.key.toLowerCase() === 'r') {
        if (hand) turnHeld();
        else if (isGroup) turn();
      }
    };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const figure = getFigure(hand ? hand.figureId : scope === 'whole' ? selected?.starterBuildType : null);

  /** Lo que se guardaría en «Mis figuras»: lo elegido o, si es una sola pieza, todo lo unido a ella. */
  const keepable = useMemo(() => {
    if (!selected) return [];
    const wanted = new Set(isGroup ? ids : getWhole(selected));
    const group = blocks.filter(block => wanted.has(block.instanceId));
    // Las del estante ya están en el estante
    const type = group[0]?.starterBuildType;
    return group.length < 2 || (type && group.every(block => block.starterBuildType === type)) ? [] : group;
  }, [selected, isGroup, ids, blocks, getWhole]);

  return {
    heldName: hand?.name, keepable,
    held, take, letGo, turnHeld, nudgeHeld, place, put, aimAt: setAim,
    scope, ids, isGroup, isPicking, figure,
    /** ¿Tiene sentido ofrecer «toda» para lo que se eligió? */
    canChooseWhole: !!selected && (isGroup || getWhole(selected).length > 1),
    tap, clear, changeScope, groupOf,
    startDrag, dragBy, endDrag, nudge, turn, copy, remove, join
  };
}

export type Groups = ReturnType<typeof useGroups>;
