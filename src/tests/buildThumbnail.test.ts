/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, it, expect } from 'vitest';
import { buildThumbnailScene } from '../components/BuildThumbnail';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../features/builder/data/motionStarterKit';
import { BlockInstance } from '../types';

const cube = (x: number, y: number, rotation = 0): BlockInstance => ({
  instanceId: `c${x}-${y}`, blockDefinitionId: 'block_base_1x4', x, y, z: 0, rotation, colorId: 'aton'
} as BlockInstance);

describe('RECOVERY-01 — Miniaturas de la galería', () => {
  it.each([
    ['una pieza en el centro de la mesa de 32x24', [cube(14, 12)]],
    ['una pieza en la esquina de la mesa de 48x32', [cube(43, 31)]],
    ['una pieza a 45°', [cube(14, 12, 45)]],
    ['el avión', ORBI_AVIATION_PLANE_STARTER_BLOCKS],
    ['el tren', ORBI_MOTION_TRAIN_STARTER_BLOCKS]
  ])('encuadra por completo %s', (_name, blocks) => {
    const { faces, viewBox } = buildThumbnailScene(blocks as BlockInstance[]);
    const [x, y, w, h] = viewBox.split(' ').map(Number);
    expect(w / h).toBeCloseTo(4 / 3, 2);
    expect(faces.length).toBeGreaterThanOrEqual(blocks.length * 2); // a 45° solo un lateral mira al frente
    faces.flatMap(f => f.points.split(' ')).forEach(p => {
      const [px, py] = p.split(',').map(Number);
      expect(px >= x && px <= x + w && py >= y && py <= y + h).toBe(true);
    });
  });

  it('un proyecto vacío no falla', () => expect(buildThumbnailScene([]).faces).toEqual([]));
});
