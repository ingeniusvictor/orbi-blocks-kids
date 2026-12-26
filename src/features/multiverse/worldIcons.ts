/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Un dibujo por mundo, para reconocerlo sin leer.
 */

import {
  Atom, Building2, Droplet, Flame, Heart, Infinity as InfinityIcon, Magnet, Sparkles, Sun, Wind, Zap
} from 'lucide-react';

export const WORLD_ICONS: Record<string, typeof Sun> = {
  foton: Sun, hydro: Droplet, aero: Wind, termo: Flame, magne: Magnet, aton: Atom,
  kinetrix: Zap, h2nova: Sparkles, quantum: InfinityIcon, gaia: Heart, city: Building2
};
