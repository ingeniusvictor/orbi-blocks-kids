/**
 * Calibration cases for the ORBI Blocks Kids connector visual validation.
 * Includes stacked 1x1, 1x2, 2x2 blocks on baseplate, stacked pairs, 
 * and side-by-side ghost preview vs confirmed piece comparison.
 */

import { BlockInstance } from '../../../types';

export const CALIBRATION_BLOCKS: BlockInstance[] = [
  // 1. Bloque 1x1 sobre baseplate
  {
    instanceId: 'calib_1x1_on_board',
    blockDefinitionId: 'block_1x1',
    x: 1,
    y: 1,
    z: 0,
    rotation: 0,
    colorId: 'aero',
    zIndex: 1,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // 2. Bloque 1x2 sobre baseplate
  {
    instanceId: 'calib_1x2_on_board',
    blockDefinitionId: 'block_1x2',
    x: 3,
    y: 1,
    z: 0,
    rotation: 0,
    colorId: 'termo',
    zIndex: 2,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // 3. Bloque 2x2 sobre baseplate
  {
    instanceId: 'calib_2x2_on_board',
    blockDefinitionId: 'block_2x2',
    x: 6,
    y: 1,
    z: 0,
    rotation: 0,
    colorId: 'aton',
    zIndex: 3,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // 4. Bloque 1x1 sobre bloque 1x1 (2 capas)
  {
    instanceId: 'calib_1x1_level_0',
    blockDefinitionId: 'block_1x1',
    x: 1,
    y: 4,
    z: 0,
    rotation: 0,
    colorId: 'hydro',
    zIndex: 4,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    instanceId: 'calib_1x1_level_1',
    blockDefinitionId: 'block_1x1',
    x: 1,
    y: 4,
    z: 1, // logical height = 1
    rotation: 0,
    colorId: 'magne',
    zIndex: 5,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // 5. Bloque 1x2 sobre bloque 1x2 (2 capas)
  {
    instanceId: 'calib_1x2_level_0',
    blockDefinitionId: 'block_1x2',
    x: 3,
    y: 4,
    z: 0,
    rotation: 0,
    colorId: 'quantum',
    zIndex: 6,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    instanceId: 'calib_1x2_level_1',
    blockDefinitionId: 'block_1x2',
    x: 3,
    y: 4,
    z: 1, // logical height = 1
    rotation: 0,
    colorId: 'h2nova',
    zIndex: 7,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // 6. Pieza de comparación confirmada (para comparar side-by-side con la preview ghost)
  {
    instanceId: 'calib_confirmed_compare',
    blockDefinitionId: 'block_2x2',
    x: 9,
    y: 4,
    z: 0,
    rotation: 0,
    colorId: 'gaia',
    zIndex: 9,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

export const CALIBRATION_PREVIEW = {
  blockDefinitionId: 'block_2x2',
  colorId: 'gaia',
  x: 6,
  y: 4,
  z: 0,
  rotation: 0
};
