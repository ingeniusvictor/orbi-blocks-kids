/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Casas por dentro, muebles y construir mientras se pasea.
 */

import * as THREE from 'three';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWalkInput, WalkSession } from '../features/explorer/walkRig';
import { FIGURES, getFigure } from '../features/figures/figures';
import { buildPhotoScene } from '../features/figures/figurePhoto';
import { getBox, moveTo, quarterTurn, settle, settleNear } from '../features/figures/groupPlacement';
import { findRooms, isInside } from '../features/interiors/rooms';
import { findSpotAhead } from '../features/walkBuild/buildAhead';
import { getHand, HOME_FIGURES, Tool } from '../features/walkBuild/tools';
import WalkBuild from '../features/walkBuild/WalkBuild';
import { getReaction } from '../features/livingBuilds/figureLife';
import { BlockInstance } from '../types';

const city = { columns: 96, rows: 80, worldId: 'mesa-block-city' };
const real = (id: string, x: number, y: number, prefix = id): BlockInstance[] =>
  moveTo(getFigure(id)!.pieces.map((p, i): BlockInstance => ({ ...p, instanceId: `${prefix}-${i}`, assemblyId: prefix, starterBuildType: id })), { x, y, z: 0 });
const block = (instanceId: string, blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance =>
  ({ instanceId, blockDefinitionId, x, y, z, rotation, colorId: 'aton' });

afterEach(cleanup);

describe('Qué construcciones tienen interior', () => {
  it('la casa lista: el techo se aparta entero y las paredes quedan', () => {
    const house = real('house', 20, 20);
    const [room, ...rest] = findRooms(house);
    expect(rest).toEqual([]);
    expect([room.x0, room.y0, room.x1, room.y1, room.cut]).toEqual([21, 21, 27, 25, 3]);
    const roof = new Set(room.roof);
    house.forEach(piece => expect(roof.has(piece.instanceId)).toBe(piece.z! >= 3));
  });

  it('girada en cualquier dirección también', () => {
    let house = real('house', 30, 30);
    for (let i = 0; i < 4; i++) {
      house = quarterTurn(house);
      expect(findRooms(house)).toHaveLength(1);
    }
  });

  it('una casa hecha a mano, con lo que tenga encima del techo', () => {
    const walls = [
      block('n', 'orbi_block_1x6', 10, 10), block('s', 'orbi_block_1x6', 10, 15),
      block('w', 'block_base_1x4', 10, 11, 0, 90), block('e', 'block_base_1x4', 15, 11, 0, 90)
    ];
    const second = walls.map(wall => ({ ...wall, instanceId: `${wall.instanceId}2`, z: 1 }));
    const roof = [0, 2, 4].flatMap(dx => [block(`r${dx}`, 'orbi_block_2x4', 10 + dx, 10, 2, 90), block(`q${dx}`, 'block_2x2', 10 + dx, 14, 2)]);
    const flower = block('flower', 'block_1x1', 12, 12, 3);
    const [room] = findRooms([...walls, ...second, ...roof, flower]);
    expect(room.cut).toBe(2);
    expect([...room.roof].sort()).toEqual([...roof.map(piece => piece.instanceId), 'flower'].sort());
    // Sin techo es un patio, y con un muro menos se entra desde afuera
    expect(findRooms([...walls, ...second])).toEqual([]);
    expect(findRooms([...walls.slice(1), ...second.slice(1), ...roof])).toEqual([]);
  });

  it('el castillo abierto, el puente, los autos y los animales no tienen interior', () => {
    ['castle', 'bridge', 'car', 'bus', 'dinosaur', 'dog', 'slide', 'fountain', 'bathtub'].forEach(id => expect(findRooms(real(id, 20, 20)), id).toEqual([]));
  });

  it('con muebles adentro sigue siendo una casa, y subirse a la cama no cierra el techo', () => {
    const [room] = findRooms([...real('house', 20, 20), ...real('bed', 21, 21)]);
    expect(isInside(room, 22.5, 22, 2)).toBe(true);
    expect(isInside(room, 22.5, 22, 5)).toBe(false);
    expect(isInside(room, 24, 25.5, 0)).toBe(false);
    expect(isInside(room, 24, 25.5, 0, 0.95)).toBe(true);
  });

  it('una ciudad grande se revisa al instante', () => {
    const town = Array.from({ length: 20 }, (_, i) => real('house', (i % 5) * 12, Math.floor(i / 5) * 12, `h${i}`)).flat();
    const start = performance.now();
    expect(findRooms(town)).toHaveLength(20);
    expect(performance.now() - start).toBeLessThan(600);
  });
});

describe('Muebles', () => {
  const home = FIGURES.filter(figure => figure.theme === 'home');

  it('caben bajo un techo normal y responden al tocarlos', () => {
    HOME_FIGURES.forEach(({ id, pieces }) => {
      expect(getBox(pieces).h, id).toBeLessThanOrEqual(3);
      expect(getBox(pieces).w, id).toBeLessThanOrEqual(4);
    });
    home.forEach(({ id }) => expect(getReaction(real(id, 0, 0)), id).not.toBeNull());
  });

  it('todos entran en la casa lista con el techo abierto, y ninguno queda encima', () => {
    const house = real('house', 20, 20);
    const [room] = findRooms(house);
    const hidden = new Set(room.roof);
    HOME_FIGURES.forEach(({ id }) => {
      const spot = settleNear(real(id, 0, 0), 22, 22, house, city, 6, { hidden })!;
      expect(spot.z, id).toBe(0);
      expect(isInside(room, spot.x + 0.5, spot.y + 0.5, 0), id).toBe(true);
    });
    // Con el techo cerrado, el mismo toque la deja arriba o afuera
    expect(settle(real('desk-lamp', 0, 0), 23, 22, house, city)?.z).toBeGreaterThan(3);
  });

  it('lo que está apartado no se atraviesa', () => {
    const house = real('house', 20, 20);
    const hidden = new Set(findRooms(house)[0].roof);
    const tower = [block('a', 'block_alto_1x1', 0, 0), block('b', 'block_alto_1x1', 0, 0, 2)];
    expect(settle(tower, 23, 22, house, city, { hidden })).toBeNull();
  });

  it('la casa con muebles tiene un interior y se puede caminar hasta la puerta', () => {
    const pieces = real('furnished-house', 10, 10);
    const [room, ...rest] = findRooms(pieces);
    expect(rest).toEqual([]);
    expect([room.x0, room.y0, room.x1, room.y1, room.cut]).toEqual([11, 11, 21, 17, 3]);
  });
});

describe('Fotos del estante', () => {
  it('cada piso sale a su altura: antes salían todos aplastados en el suelo', () => {
    const tall = (id: string) => {
      const box = new THREE.Box3().setFromObject(buildPhotoScene(getFigure(id)!));
      return box.max.y - box.min.y;
    };
    expect(tall('house')).toBeGreaterThan(5.5);
    expect(tall('apartments')).toBeGreaterThan(13);
    expect(tall('bed')).toBeLessThan(4);
  });
});

describe('Construir delante de ENERGY', () => {
  const brick = getHand({ kind: 'piece', id: 'block_2x2' }, null, 0);
  const at = (x: number, y: number, heading: number, h = 0.36) => ({ x, y, h, heading });

  it('queda delante, apoyado, y nunca sobre su cuerpo', () => {
    for (let i = 0; i < 32; i++) {
      const heading = (i / 32) * Math.PI * 2;
      const me = at(40.3, 40.7, heading);
      const spot = findSpotAhead(brick, me, [], city)!;
      expect(spot.z).toBe(0);
      const ahead = (spot.x + 1 - me.x) * Math.cos(heading) + (spot.y + 1 - me.y) * Math.sin(heading);
      expect(ahead).toBeGreaterThan(0.9);
      expect(ahead).toBeLessThan(3.6);
      const touches = me.x > spot.x - 0.3 && me.x < spot.x + 2.3 && me.y > spot.y - 0.3 && me.y < spot.y + 2.3;
      expect(touches).toBe(false);
    }
  });

  it('apila sin moverse hasta donde alcanza, y flotando llega más arriba', () => {
    const placed: BlockInstance[] = [];
    const heights: number[] = [];
    for (let i = 0; i < 6; i++) {
      const spot = findSpotAhead(brick, at(40, 40, 0), placed, city);
      if (!spot) break;
      heights.push(spot.z);
      placed.push({ ...brick[0], ...spot, instanceId: `t${i}` });
    }
    expect(heights).toEqual([0, 1, 2, 3]);
    expect(findSpotAhead(brick, at(40, 40, 0, 3), placed, city)?.z).toBe(4);
  });

  it('dentro de una casa pone en el suelo, no en el techo', () => {
    const house = real('house', 20, 20);
    const bed = getHand({ kind: 'figure', id: 'desk-lamp' }, null, 0);
    expect(findSpotAhead(bed, at(24, 23, Math.PI), house, city)?.z).toBe(0);
  });

  it('un mueble encuentra solo su hueco en una pieza chica, casi desde cualquier parte', () => {
    const house = real('house', 20, 20);
    const [room] = findRooms(house);
    // Las paredes de la casa, para no buscar del otro lado
    const isOpen = (x: number, y: number) => isInside(room, x, y, 0);
    ['bed', 'table', 'sofa', 'kitchen'].forEach(id => {
      let [tries, found] = [0, 0];
      for (let x = 21.5; x < 27; x++) for (let y = 21.5; y < 25; y++) for (let i = 0; i < 8; i++) {
        const me = at(x, y, (i / 8) * Math.PI * 2);
        const fits = [0, 1].some(turns => {
          const hand = getHand({ kind: 'figure', id }, null, turns);
          const spot = findSpotAhead(hand, me, house, city, isOpen);
          if (!spot) return false;
          const { w, d } = getBox(hand);
          expect(spot.z).toBe(0);
          // Los pisos de la mesa dejan rincones vacíos: se mira el centro
          expect(isInside(room, spot.x + w / 2, spot.y + d / 2, 0), JSON.stringify([id, turns, me, spot, w, d])).toBe(true);
          expect(x > spot.x - 0.3 && x < spot.x + w + 0.3 && y > spot.y - 0.3 && y < spot.y + d + 0.3).toBe(false);
          return true;
        });
        tries++;
        if (fits) found++;
      }
      expect(found / tries, id).toBeGreaterThan(0.9);
    });
  });

  it('desde afuera, nada aparece detrás de una pared', () => {
    const house = real('house', 20, 20);
    const outside = at(23, 18.6, Math.PI / 2);
    const isOpen = (_: number, y: number) => y < 20;
    const spot = findSpotAhead(getHand({ kind: 'figure', id: 'desk-lamp' }, null, 0), outside, house, city, isOpen);
    if (spot) expect(spot.y).toBeLessThan(20);
  });

  it('en el borde del mundo no hay dónde', () => {
    expect(findSpotAhead(brick, at(95, 79.5, 0.78), [], city)).toBeNull();
  });

  it('un mueble girado sigue completo', () => {
    [0, 1, 2, 3, 4].forEach(turns => {
      const hand = getHand({ kind: 'figure', id: 'bed' }, null, turns);
      expect(hand).toHaveLength(getFigure('bed')!.pieces.length);
      expect(getBox(hand)).toMatchObject({ x: 0, y: 0, z: 0, ...(turns % 2 ? { w: 2, d: 4 } : { w: 4, d: 2 }) });
    });
  });
});

describe('Botones para construir paseando', () => {
  const noop = () => undefined;
  function Stage({ canBuild = true, indoors = false, onUndo = noop, onTool = noop, walking }: {
    canBuild?: boolean; indoors?: boolean; onUndo?: () => void; onTool?: (tool: Tool | null) => void; walking: WalkSession;
  }) {
    const [isOpen, setOpen] = useState(false);
    const [colorId, setColor] = useState<string | null>(null);
    return (
      <WalkBuild walking={walking} canBuild={canBuild} indoors={indoors} colorId={colorId} onColor={setColor} built={1} onUndo={onUndo}
        isOpen={isOpen} onOpen={setOpen} onTool={onTool} renderPiece={id => <i>{id}</i>} />
    );
  }
  const session = () => ({ kind: 'walk', input: { current: createWalkInput() } }) as unknown as WalkSession;
  const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

  it('un botón saca las piezas y otro las guarda', () => {
    const walking = session();
    render(<Stage walking={walking} />);
    expect(walking.input.current.hand).toBeNull();
    tap('Construir aquí');
    expect(walking.input.current.hand?.[0].blockDefinitionId).toBe('block_2x2');
    tap('Poner aquí');
    expect(walking.input.current.place).toBe(true);
    tap('Guardar las piezas');
    expect(walking.input.current.hand).toBeNull();
  });

  it('adentro ofrece muebles, y avisa cuál lleva', () => {
    const walking = session();
    const onTool = vi.fn();
    render(<Stage walking={walking} indoors onTool={onTool} />);
    tap('Construir aquí');
    expect(walking.input.current.hand).toHaveLength(getFigure('bed')!.pieces.length);
    expect(onTool).toHaveBeenLastCalledWith({ kind: 'figure', id: 'bed' });
    tap('Sillón');
    expect(onTool).toHaveBeenLastCalledWith({ kind: 'figure', id: 'sofa' });
  });

  it('gira, pinta y deshace', () => {
    const walking = session();
    const onUndo = vi.fn();
    render(<Stage walking={walking} onUndo={onUndo} />);
    tap('Construir aquí');
    tap('Bloque largo');
    tap('Girar');
    expect(getBox(walking.input.current.hand!)).toMatchObject({ w: 2, d: 4 });
    tap('Colores');
    tap(/hydro/i);
    expect(walking.input.current.hand![0].colorId).toBe('hydro');
    tap('Quitar lo último');
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it('si no cabe, tocar no pone nada', () => {
    const walking = session();
    render(<Stage walking={walking} canBuild={false} />);
    tap('Construir aquí');
    tap('Poner aquí');
    expect(walking.input.current.place).toBe(false);
  });
});
