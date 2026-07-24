/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ColorDefinition } from '../types';
import { ENERGY_COLORS, migrateColorId, EnergyColorDefinition } from './energyColorCatalog';

export const COLORS: ColorDefinition[] = ENERGY_COLORS;

export function getColorById(id: string): ColorDefinition {
  const migratedId = migrateColorId(id);
  return COLORS.find(c => c.id === migratedId) || COLORS[0];
}

export function getEnergyColorById(id: string): EnergyColorDefinition {
  const migratedId = migrateColorId(id);
  return (ENERGY_COLORS.find(c => c.id === migratedId) || ENERGY_COLORS[0]) as EnergyColorDefinition;
}
