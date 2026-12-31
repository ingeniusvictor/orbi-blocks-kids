/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { existsSync, readdirSync } from 'fs';
import { join } from 'path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { ENERGY_COLORS } from '../data/energyColorCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { check3DCellOverlap, getBlock3DDimensions, getPlacementProfile } from '../features/builder/engine/builderEngine3D';
import { createArch, createRoundedHull, createSlope, createWing } from '../features/builder/engine/pieceBodies';
import { FIGURE_THEMES, FIGURES, getFigure, getPhotoPath } from '../features/figures/figures';
import { findImpossiblePiece, getBox, moveTo, quarterTurn, settle, settleNear } from '../features/figures/groupPlacement';
import { dropRiders, findRiders } from '../features/figures/riders';
import { findVehicles } from '../features/livingBuilds/vehicleAssembly';
import { BlockInstance } from '../types';

const city = { columns: 96, rows: 80, worldId: 'mesa-block-city' };
const table = { columns: 32, rows: 24, worldId: 'mesa-classic' };

const real = (id: string, prefix = id): BlockInstance[] => getFigure(id)!.pieces.map((p, i) => ({ ...p, instanceId: `${prefix}-${i}` }));
const block = (instanceId: string, blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance =>
  ({ instanceId, blockDefinitionId, x, y, z, rotation, colorId: 'aton' });

const countOverlaps = (pieces: { blockDefinitionId: string; x: number; y: number; z?: number; rotation: number }[]) => {
  let count = 0;
  pieces.forEach((a, i) => pieces.slice(i + 1).forEach(b => {
    if (check3DCellOverlap(getPlacementProfile(a.blockDefinitionId, a.rotation), a.x, a.y, a.z || 0, getPlacementProfile(b.blockDefinitionId, b.rotation), b.x, b.y, b.z || 0)) count++;
  }));
  return count;
};

describe('Figuras listas', () => {
  it.each(FIGURES.map(figure => [figure.name, figure] as const))('%s se puede armar a mano con las piezas de la bandeja', (_, figure) => {
    expect(findImpossiblePiece(figure.pieces, city)).toBeNull();
    expect(countOverlaps(figure.pieces)).toBe(0);
    for (let turned = figure.pieces, turn = 1; turn <= 4; turn++) {
      turned = quarterTurn(turned);
      expect(findImpossiblePiece(turned, city), `vuelta ${turn}`).toBeNull();
    }
    const colors = ENERGY_COLORS.map(color => color.id);
    figure.pieces.forEach(piece => expect(colors).toContain(piece.colorId));
  });

  it('el comprobador rechaza lo que queda en el aire', () => {
    const house = getFigure('house')!.pieces;
    expect(findImpossiblePiece(house.map((p, i) => (i === house.length - 1 ? { ...p, z: 7 } : p)), city)).toContain('Chimenea');
    // El avión anterior: el fuselaje de atrás y los alerones solo se tocaban de costado
    expect(findImpossiblePiece([block('a', 'avi-08-landing-gear', 0, 0), block('b', 'block_2x2', 0, 2, 1)], city)).not.toBeNull();
  });

  it('cada figura tiene su foto al día, y no sobra ninguna', () => {
    const folder = join(process.cwd(), 'public');
    FIGURES.forEach(figure => expect(existsSync(join(folder, getPhotoPath(figure))), `falta la foto de ${figure.name}: ver figurePhoto.ts`).toBe(true));
    expect(readdirSync(join(folder, 'figuras'))).toHaveLength(FIGURES.length);
  });

  it('todas aparecen en algún tema, y ningún tema está vacío', () => {
    FIGURE_THEMES.forEach(theme => expect(FIGURES.some(figure => figure.theme === theme.id)).toBe(true));
    expect(new Set(FIGURES.map(figure => figure.id)).size).toBe(FIGURES.length);
  });

  it('las que llevan ruedas ruedan, y el tren lleva sus dos vagones', () => {
    FIGURES.filter(figure => figure.theme === 'wheels').forEach(({ id }) => expect(findVehicles(real(id)), id).toHaveLength(1));
    const [train] = findVehicles(real('orbi-train-starter'));
    expect([train.isLocomotive, train.wagons.length]).toEqual([true, 2]);
  });
});

describe('Poner una figura donde se quiera', () => {
  it('cabe en cualquier rincón libre, y fuera del mundo no', () => {
    const house = real('house');
    [[0, 0], [88, 74], [3, 70]].forEach(([x, y]) => expect(settle(house, x, y, [], city)).toEqual({ x, y, z: 0 }));
    [[-1, 0], [89, 0], [0, 75]].forEach(([x, y]) => expect(settle(house, x, y, [], city)).toBeNull());
  });

  it('no se mete dentro de otra; el lugar corregido es el libre más cercano', () => {
    const first = moveTo(real('house', 'a'), { x: 20, y: 20, z: 0 });
    const second = real('house', 'b');
    expect(settle(second, 22, 21, first, city)).toBeNull();
    const spot = settleNear(second, 22, 21, first, city, 8)!;
    expect(countOverlaps([...first, ...moveTo(second, spot)])).toBe(0);
    expect(Math.hypot(spot.x - 22, spot.y - 21)).toBeLessThanOrEqual(8);
  });

  it('se apoya encima solo si toda su base queda sostenida', () => {
    const floor = [block('p1', 'orbi_block_2x4', 10, 10), block('p2', 'orbi_block_2x4', 10, 12)];
    const fountain = real('fountain');
    expect(settle(fountain, 10, 10, floor, table)).toEqual({ x: 10, y: 10, z: 1 });
    expect(settle(fountain, 12, 10, floor, table)).toBeNull(); // la mitad colgaría en el aire
  });

  it('moverla nunca la deforma, tampoco si tiene una copa corrida media casilla', () => {
    const shape = (pieces: BlockInstance[]) => pieces.map(p => [p.x - pieces[0].x, p.y - pieces[0].y, p.z! - pieces[0].z!]);
    ['tree', 'castle'].forEach(id => {
      const figure = real(id);
      const moved = moveTo(figure, { x: 7, y: 9, z: 0 });
      expect(shape(moved)).toEqual(shape(figure));
      expect([getBox(moved).x, getBox(moved).y]).toEqual([7, 9]);
      let turned = moved;
      for (let i = 0; i < 4; i++) turned = quarterTurn(turned);
      expect(turned.map(p => [p.x, p.y])).toEqual(moved.map(p => [p.x, p.y]));
    });
  });
});

describe('Lo que está encima', () => {
  const base = block('base', 'orbi_block_2x4', 4, 4);
  const top = block('top', 'block_2x2', 4, 4, 1);
  const flag = block('flag', 'block_1x1', 4, 4, 2);
  const side = block('side', 'block_2x2', 10, 4);

  it('viaja con el grupo solo si depende de él', () => {
    expect(findRiders(['base'], [base, top, flag, side]).sort()).toEqual(['flag', 'top']);
    expect(findRiders(['side'], [base, top, flag, side])).toEqual([]);
    const shared = block('beam', 'orbi_block_1x6', 5, 4, 1);
    expect(findRiders(['base'], [base, side, shared])).toEqual([]); // la viga también se apoya en la otra
  });

  it('al borrar lo de abajo, baja entero y no queda en el aire', () => {
    const left = dropRiders(['base'], [base, top, flag, side], table);
    expect(left.map(b => [b.instanceId, b.z])).toEqual([['top', 0], ['flag', 1], ['side', 0]]);
  });
});

describe('Dibujo de las piezas', () => {
  const size = (object: THREE.Object3D | THREE.BufferGeometry) => {
    const box = object instanceof THREE.BufferGeometry
      ? new THREE.Box3().setFromBufferAttribute(object.getAttribute('position') as THREE.BufferAttribute)
      : new THREE.Box3().setFromObject(object);
    return { box, size: box.getSize(new THREE.Vector3()) };
  };
  const draw = (id: string) => createPhysicalVisualMesh(
    getBlockDefinitionById(id), getBlock3DDimensions(id), new THREE.MeshStandardMaterial(), 0xffffff, false, 0, ENERGY_COLORS[0]
  );

  it('los cuerpos llenan su casilla: lo de encima toca lo de abajo', () => {
    [createRoundedHull(2, 1, 4), createSlope(2, 1, 4), createArch(2, 1, 4), createWing(2, 1, 4, false)].forEach(body => {
      const { size: s } = size(body);
      expect([s.x, s.y, s.z].map(v => Math.round(v * 100) / 100)).toEqual([2, 1, 4]);
    });
    const canopy = size(draw('orbi_copa_arbol')).box;
    expect([canopy.min.y, canopy.max.y].map(v => Math.round(v))).toEqual([-1, 1]);
  });

  it('el fuselaje va acostado y la hélice del avión mira hacia adelante', () => {
    const hull = size(draw('avi-03-fuselage-long')).size;
    expect(hull.z).toBeGreaterThan(hull.y);
    const propeller = size(draw('avi-07-propeller-front'));
    expect(propeller.size.y).toBeGreaterThan(propeller.size.z);
    expect(propeller.box.max.z).toBeCloseTo(0.5, 1); // pegada al motor
  });

  it('ninguna pieza con ruedas las hunde en el suelo', () => {
    ['motion-01-chassis-2x4', 'motion-02-chassis-2x6', 'motion-12-open-wagon-2x4', 'avi-08-landing-gear'].forEach(id => {
      expect(size(draw(id)).box.min.y, id).toBeGreaterThan(-0.56);
    });
  });
});
