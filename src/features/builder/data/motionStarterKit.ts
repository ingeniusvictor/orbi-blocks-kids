/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockInstance } from '../../../types';

export const ORBI_MOTION_TRAIN_STARTER_NAME = 'ORBI MOTION TRAIN STARTER';

/**
 * Locomotora con dos vagones, una casilla entre cada uno para el enganche. La caldera tiene dos
 * casillas de ancho: chimeneas y domos van de a pares para que el tren quede parejo.
 */
export const ORBI_MOTION_TRAIN_STARTER_BLOCKS: BlockInstance[] = [
  { instanceId: 'starter_loco_chassis', blockDefinitionId: 'motion-02-chassis-2x6', x: 10, y: 0, z: 0, rotation: 0, colorId: 'hydro' },
  { instanceId: 'starter_loco_cab', blockDefinitionId: 'motion-06-train-cab-2x2', x: 10, y: 0, z: 1, rotation: 0, colorId: 'kinetrix' },
  { instanceId: 'starter_loco_roof', blockDefinitionId: 'motion-07-rounded-roof-2x2', x: 10, y: 0, z: 3, rotation: 0, colorId: 'foton' },
  { instanceId: 'starter_loco_boiler', blockDefinitionId: 'motion-05-boiler-curved-2x2', x: 12, y: 0, z: 1, rotation: 0, colorId: 'hydro' },
  { instanceId: 'starter_loco_front', blockDefinitionId: 'motion-04-front-curved-2x2', x: 14, y: 0, z: 1, rotation: 0, colorId: 'hydro' },
  { instanceId: 'starter_loco_chimney', blockDefinitionId: 'motion-08-chimney-1x1', x: 14, y: 0, z: 2, rotation: 0, colorId: 'termo' },
  { instanceId: 'starter_loco_chimney_2', blockDefinitionId: 'motion-08-chimney-1x1', x: 14, y: 1, z: 2, rotation: 0, colorId: 'termo' },
  { instanceId: 'starter_loco_dome', blockDefinitionId: 'motion-09-steam-dome-1x1', x: 12, y: 0, z: 2, rotation: 0, colorId: 'foton' },
  { instanceId: 'starter_loco_dome_2', blockDefinitionId: 'motion-09-steam-dome-1x1', x: 12, y: 1, z: 2, rotation: 0, colorId: 'foton' },
  { instanceId: 'starter_wagon1', blockDefinitionId: 'motion-12-open-wagon-2x4', x: 5, y: 0, z: 0, rotation: 0, colorId: 'aton' },
  { instanceId: 'starter_wagon1_cargo_1', blockDefinitionId: 'block_2x2', x: 5, y: 0, z: 1, rotation: 0, colorId: 'magne' },
  { instanceId: 'starter_wagon1_cargo_2', blockDefinitionId: 'block_2x2', x: 7, y: 0, z: 1, rotation: 0, colorId: 'aero' },
  { instanceId: 'starter_wagon2', blockDefinitionId: 'motion-12-open-wagon-2x4', x: 0, y: 0, z: 0, rotation: 0, colorId: 'termo' },
  { instanceId: 'starter_wagon2_cargo', blockDefinitionId: 'soft-rounded-2x4', x: 0, y: 0, z: 1, rotation: 0, colorId: 'quantum' }
];
