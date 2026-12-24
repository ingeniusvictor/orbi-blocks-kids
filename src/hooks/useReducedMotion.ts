/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { readStorage } from '../shared/persistence/safeStorage';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    // 1. Check OS preferences
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionState = () => {
      // 2. Check also adult settings in localStorage if present
      const adultSettingsStr = readStorage('orbi_blocks_adult_settings');
      if (adultSettingsStr) {
        try {
          const settings = JSON.parse(adultSettingsStr);
          if (settings.reducedMotion === true) {
            setReduced(true);
            return;
          }
        } catch (e) {
          // ignore
        }
      }
      setReduced(mediaQuery.matches);
    };

    updateMotionState();
    
    // Listen for changes
    mediaQuery.addEventListener('change', updateMotionState);
    
    // Listen for custom storage events to stay in sync
    window.addEventListener('storage', updateMotionState);
    window.addEventListener('orbi_settings_changed', updateMotionState);

    return () => {
      mediaQuery.removeEventListener('change', updateMotionState);
      window.removeEventListener('storage', updateMotionState);
      window.removeEventListener('orbi_settings_changed', updateMotionState);
    };
  }, []);

  return reduced;
}
