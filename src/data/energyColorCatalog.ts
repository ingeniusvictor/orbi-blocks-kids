/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ColorDefinition } from '../types';

export interface EnergyColorDefinition extends ColorDefinition {
  order: number;
  energyKey: string;
  energyName: string;
  childColorName: string;
  emissiveColor: string;
  iconKey: string;
  patternKey: string;
  isGaia: boolean;
  accessibilityLabel: string;
}

export const ENERGY_COLORS: EnergyColorDefinition[] = [
  {
    id: 'foton',
    order: 1,
    energyKey: 'FOTON',
    energyName: 'ORBI FOTON',
    childColorName: 'Amarillo Solar',
    nameKey: 'Amarillo Solar · FOTON',
    hex: '#FFD60A',
    emissiveColor: '#FFB800',
    iconKey: 'Sun',
    patternKey: 'rays',
    pattern: 'dots',
    patternColor: '#FFB800',
    textColor: '#78350F',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Amarillo Solar, energía FOTON'
  },
  {
    id: 'hydro',
    order: 2,
    energyKey: 'HYDRO',
    energyName: 'ORBI HYDRO',
    childColorName: 'Azul Profundo',
    nameKey: 'Azul Profundo · HYDRO',
    hex: '#168BFF',
    emissiveColor: '#006CFF',
    iconKey: 'Droplet',
    patternKey: 'waves',
    pattern: 'waves',
    patternColor: '#006CFF',
    textColor: '#FFFFFF',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Azul Profundo, energía HYDRO'
  },
  {
    id: 'aero',
    order: 3,
    energyKey: 'AERO',
    energyName: 'ORBI AERO',
    childColorName: 'Cian del Viento',
    nameKey: 'Cian del Viento · AERO',
    hex: '#00E5FF',
    emissiveColor: '#00BFD8',
    iconKey: 'Wind',
    patternKey: 'curves',
    pattern: 'stripes',
    patternColor: '#00BFD8',
    textColor: '#083344',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Cian del Viento, energía AERO'
  },
  {
    id: 'termo',
    order: 4,
    energyKey: 'TERMO',
    energyName: 'ORBI TERMO',
    childColorName: 'Naranja Plasma',
    nameKey: 'Naranja Plasma · TERMO',
    hex: '#FF6A00',
    emissiveColor: '#FF3D00',
    iconKey: 'Flame',
    patternKey: 'sparks',
    pattern: 'stripes',
    patternColor: '#FF3D00',
    textColor: '#FFFFFF',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Naranja Plasma, energía TERMO'
  },
  {
    id: 'magne',
    order: 5,
    energyKey: 'MAGNE',
    energyName: 'ORBI MAGNE',
    childColorName: 'Magenta Magnético',
    nameKey: 'Magenta Magnético · MAGNE',
    hex: '#FF2BD6',
    emissiveColor: '#D900B8',
    iconKey: 'Magnet',
    patternKey: 'polaris',
    pattern: 'dots',
    patternColor: '#D900B8',
    textColor: '#FFFFFF',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Magenta Magnético, energía MAGNE'
  },
  {
    id: 'aton',
    order: 6,
    energyKey: 'ATON',
    energyName: 'ATON — Verde Atómico',
    childColorName: 'Verde Atómico',
    nameKey: 'ATON — Verde Atómico',
    hex: '#A6FF00',
    emissiveColor: '#7DDC00',
    iconKey: 'Atom',
    patternKey: 'orbits',
    pattern: 'waves',
    patternColor: '#7DDC00',
    textColor: '#1F2937',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Verde Atómico, energía ATON'
  },
  {
    id: 'kinetrix',
    order: 7,
    energyKey: 'KINETRIX',
    energyName: 'ORBI KINETRIX',
    childColorName: 'Rojo Cinético',
    nameKey: 'Rojo Cinético · KINETRIX',
    hex: '#FF315A',
    emissiveColor: '#E9003F',
    iconKey: 'Zap',
    patternKey: 'speeds',
    pattern: 'stripes',
    patternColor: '#E9003F',
    textColor: '#FFFFFF',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Rojo Cinético, energía KINETRIX'
  },
  {
    id: 'h2nova',
    order: 8,
    energyKey: 'H2NOVA',
    energyName: 'H2NOVA — Turquesa Hidrógeno',
    childColorName: 'Turquesa Hidrógeno',
    nameKey: 'H2NOVA — Turquesa Hidrógeno',
    hex: '#00FFC6',
    emissiveColor: '#00D6A7',
    iconKey: 'Sparkles',
    patternKey: 'bubbles',
    pattern: 'dots',
    patternColor: '#00D6A7',
    textColor: '#065F46',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Turquesa Hidrógeno, energía H2NOVA'
  },
  {
    id: 'quantum',
    order: 9,
    energyKey: 'QUANTUM',
    energyName: 'ORBI QUANTUM',
    childColorName: 'Violeta Quantum',
    nameKey: 'Violeta Quantum · QUANTUM',
    hex: '#8B5CFF',
    emissiveColor: '#6A35F5',
    iconKey: 'Infinity',
    patternKey: 'concentric',
    pattern: 'stripes',
    patternColor: '#6A35F5',
    textColor: '#FFFFFF',
    isGaia: false,
    accessibilityLabel: 'Seleccionar Violeta Quantum, energía QUANTUM'
  },
  {
    id: 'gaia',
    order: 10,
    energyKey: 'GAIA',
    energyName: 'ORBI GAIA',
    childColorName: 'Blanco Aurora',
    nameKey: 'Blanco Aurora · GAIA',
    hex: '#F4FFF8',
    emissiveColor: '#DFFFF1',
    iconKey: 'Heart',
    patternKey: 'rainbow',
    pattern: 'none',
    textColor: '#1F2937',
    isGaia: true,
    accessibilityLabel: 'Seleccionar Blanco Aurora, energía GAIA — equilibrio supremo y unión de las nueve energías'
  }
];

export const OLD_COLOR_MAPPING: Record<string, string> = {
  // Mapping old generic color IDs to new Energy IDs
  'amarillo': 'foton',
  'yellow': 'foton',
  
  'azul_profundo': 'hydro',
  'blue': 'hydro',
  'azul_marino': 'hydro',
  
  'azul_cielo': 'aero',
  'cyan': 'aero',
  'celeste': 'aero',
  
  'naranja': 'termo',
  'orange': 'termo',
  
  'magenta': 'magne',
  'pink': 'magne',
  'violeta_magico': 'magne',
  
  'verde_lima': 'aton',
  'lime': 'aton',
  'verde_hoja': 'aton',
  'green': 'aton',
  
  'coral_rojo': 'kinetrix',
  'red': 'kinetrix',
  'rojo': 'kinetrix',
  
  'turquesa': 'h2nova',
  'teal': 'h2nova',
  
  'violeta': 'quantum',
  'purple': 'quantum',
  
  'blanco': 'gaia',
  'white': 'gaia',
  'gris_suave': 'gaia',
  'gray': 'gaia',
  'grey': 'gaia'
};

export function migrateColorId(oldId: string): string {
  const normalized = oldId.toLowerCase().trim();
  if (ENERGY_COLORS.some(c => c.id === normalized)) {
    return normalized;
  }
  return OLD_COLOR_MAPPING[normalized] || 'foton';
}
