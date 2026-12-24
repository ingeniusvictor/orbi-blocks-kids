/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance } from '../../../types';

export const ORBI_MOTION_TRAIN_STARTER_NAME = 'ORBI MOTION TRAIN STARTER';

export const ORBI_MOTION_TRAIN_STARTER_BLOCKS: BlockInstance[] = [
  // 1. LOCOMOTIVE
  {
    instanceId: 'starter_loco_chassis',
    blockDefinitionId: 'motion-03-locomotive-chassis-2x4',
    x: 5,
    y: 5,
    z: 0,
    rotation: 0,
    colorId: 'hydro'
  },
  {
    instanceId: 'starter_loco_front',
    blockDefinitionId: 'motion-04-front-curved-2x2',
    x: 8,
    y: 5,
    z: 1,
    rotation: 0,
    colorId: 'foton'
  },
  {
    instanceId: 'starter_loco_boiler',
    blockDefinitionId: 'motion-05-boiler-curved-2x2',
    x: 6,
    y: 5,
    z: 1,
    rotation: 0,
    colorId: 'hydro'
  },
  {
    instanceId: 'starter_loco_cab',
    blockDefinitionId: 'motion-06-train-cab-2x2',
    x: 4,
    y: 5,
    z: 1,
    rotation: 0,
    colorId: 'quantum'
  },
  {
    instanceId: 'starter_loco_roof',
    blockDefinitionId: 'motion-07-rounded-roof-2x2',
    x: 4,
    y: 5,
    z: 3,
    rotation: 0,
    colorId: 'kinetrix'
  },
  {
    instanceId: 'starter_loco_chimney',
    blockDefinitionId: 'motion-08-chimney-1x1',
    x: 7,
    y: 5,
    z: 2,
    rotation: 0,
    colorId: 'termo'
  },
  {
    instanceId: 'starter_loco_dome',
    blockDefinitionId: 'motion-09-steam-dome-1x1',
    x: 6,
    y: 5,
    z: 2,
    rotation: 0,
    colorId: 'gaia'
  },

  // 2. WAGON 1
  {
    instanceId: 'starter_wagon1_chassis',
    blockDefinitionId: 'motion-01-chassis-2x4',
    x: 0,
    y: 5,
    z: 0,
    rotation: 0,
    colorId: 'termo'
  },
  {
    instanceId: 'starter_wagon1_body',
    blockDefinitionId: 'motion-12-open-wagon-2x4',
    x: 0,
    y: 5,
    z: 1,
    rotation: 0,
    colorId: 'aero'
  },
  {
    instanceId: 'starter_wagon1_core',
    blockDefinitionId: 'block_2x2',
    x: 1,
    y: 5,
    z: 2,
    rotation: 0,
    colorId: 'foton'
  },

  // 3. WAGON 2
  {
    instanceId: 'starter_wagon2_chassis',
    blockDefinitionId: 'motion-01-chassis-2x4',
    x: -5,
    y: 5,
    z: 0,
    rotation: 0,
    colorId: 'aton'
  },
  {
    instanceId: 'starter_wagon2_body',
    blockDefinitionId: 'motion-12-open-wagon-2x4',
    x: -5,
    y: 5,
    z: 1,
    rotation: 0,
    colorId: 'magne'
  },
  {
    instanceId: 'starter_wagon2_core',
    blockDefinitionId: 'block_1x2',
    x: -4,
    y: 5,
    z: 2,
    rotation: 0,
    colorId: 'quantum'
  }
];
