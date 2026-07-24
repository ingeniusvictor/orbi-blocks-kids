/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  HYDRO_PILOT_WORLD_DEFINITION,
  isHydroPilotCellActive,
  getHydroSubzoneAtCell,
} from './hydroPilotWorld';
import {
  ENERGY_WORLD_REGISTRY,
  isEnergyWorld,
  getEnergyWorldDefinition,
  isEnergyWorldCellActive,
  getEnergyWorldCameraPreset,
  resolveWorldProfile,
} from './energyWorldRegistry';
import { getTableFootprint, isPlacementValid3D } from '../../engine/builderEngine3D';
import { getScenarioById } from '../../scenarios/baseplateScenarioRegistry';

describe('MASTER ENERGY-01-FIX1 — Pilot Isolation, World Profile Sync & Visual Offset Recovery Lock', () => {
  describe('HYDRO Pilot Definition', () => {
    it('has logical size 48x32, pilot status and energy-framework renderer mode', () => {
      expect(HYDRO_PILOT_WORLD_DEFINITION.logicalSize).toEqual({ width: 48, depth: 32 });
      expect(HYDRO_PILOT_WORLD_DEFINITION.worldId).toBe('mesa-hydro-world');
      expect(HYDRO_PILOT_WORLD_DEFINITION.energyId).toBe('hydro');
      expect(HYDRO_PILOT_WORLD_DEFINITION.implementationStatus).toBe('pilot');
      expect(HYDRO_PILOT_WORLD_DEFINITION.rendererMode).toBe('energy-framework');
    });

    it('contains subzones covering canals, islands, bridge, and dam', () => {
      const subzoneIds = HYDRO_PILOT_WORLD_DEFINITION.districts.map(s => s.id);
      expect(subzoneIds).toContain('hydro-canal-principal');
      expect(subzoneIds).toContain('hydro-canal-transversal');
      expect(subzoneIds).toContain('hydro-isla-norte');
      expect(subzoneIds).toContain('hydro-isla-sur');
      expect(subzoneIds).toContain('hydro-puerto-muelle');
      expect(subzoneIds).toContain('hydro-isla-este');
      expect(subzoneIds).toContain('hydro-puente-smooth');
      expect(subzoneIds).toContain('hydro-represa-smooth');
    });

    it('correctly classifies water canal cells as non-buildable', () => {
      // Cell in main canal (x: 22, z: 5)
      expect(isHydroPilotCellActive(22, 5)).toBe(false);
      // Cell in East-West canal (x: 10, z: 13)
      expect(isHydroPilotCellActive(10, 13)).toBe(false);
    });

    it('correctly classifies island land cells as buildable', () => {
      // Cell in Isla Norte (x: 5, z: 5)
      expect(isHydroPilotCellActive(5, 5)).toBe(true);
      // Cell in Isla Sur (x: 5, z: 20)
      expect(isHydroPilotCellActive(5, 20)).toBe(true);
      // Cell in Puerto Muelle (x: 30, z: 5)
      expect(isHydroPilotCellActive(30, 5)).toBe(true);
      // Cell in Isla Este (x: 30, z: 20)
      expect(isHydroPilotCellActive(30, 20)).toBe(true);
    });

    it('correctly classifies smooth bridge and dam as non-buildable surface', () => {
      // Bridge at x: 22, z: 10
      const bridgeSubzone = getHydroSubzoneAtCell(22, 10);
      expect(bridgeSubzone?.isSmoothSurface).toBe(true);
      expect(bridgeSubzone?.buildable).toBe(false);
      expect(isHydroPilotCellActive(22, 10)).toBe(false);
    });

    it('out of bounds cells are inactive', () => {
      expect(isHydroPilotCellActive(-1, 0)).toBe(false);
      expect(isHydroPilotCellActive(0, -1)).toBe(false);
      expect(isHydroPilotCellActive(48, 0)).toBe(false);
      expect(isHydroPilotCellActive(0, 32)).toBe(false);
    });
  });

  describe('Energy World Registry & Concept Isolation', () => {
    it('HYDRO is a pilot energy world using energy-framework and 48x32', () => {
      const hydroProfile = resolveWorldProfile('mesa-hydro-world');
      expect(hydroProfile.implementationStatus).toBe('pilot');
      expect(hydroProfile.rendererMode).toBe('energy-framework');
      expect(hydroProfile.logicalColumns).toBe(48);
      expect(hydroProfile.logicalRows).toBe(32);
    });

    it('restores all 8 remaining non-pilot energy worlds to legacy-preserved 32x24 concept status', () => {
      const conceptWorldIds = [
        'mesa-foton',
        'mesa-termo',
        'mesa-magne',
        'mesa-aton',
        'mesa-kinetrix-world',
        'mesa-h2nova',
        'mesa-quantum-world',
        'mesa-gaia',
      ];

      for (const id of conceptWorldIds) {
        expect(isEnergyWorld(id)).toBe(true);
        const profile = resolveWorldProfile(id);
        expect(profile.implementationStatus).toBe('concept');
        expect(profile.rendererMode).toBe('legacy-preserved');
        expect(profile.logicalColumns).toBe(32);
        expect(profile.logicalRows).toBe(24);
        expect(profile.visualColumns).toBe(32);
        expect(profile.visualRows).toBe(24);

        const scenario = getScenarioById(id);
        expect(scenario.gridWidth).toBe(32);
        expect(scenario.gridDepth).toBe(24);
        expect(scenario.width).toBe(32);
        expect(scenario.depth).toBe(24);
      }
    });

    it('provides canonical camera presets for energy worlds', () => {
      const preset = getEnergyWorldCameraPreset('mesa-hydro-world');
      expect(preset).toBeDefined();
      expect(preset.fov).toBeGreaterThan(0);
    });
  });

  describe('Engine & Scenario Integration', () => {
    it('getTableFootprint returns 48x32 customMask for mesa-hydro-world', () => {
      const footprint = getTableFootprint('mesa-hydro-world', 48, 32);
      expect(footprint.columns).toBe(48);
      expect(footprint.rows).toBe(32);
      expect(footprint.footprintKind).toBe('customMask');
      expect(footprint.activeCellMask[5][5]).toBe(true);
      expect(footprint.activeCellMask[5][22]).toBe(false); // canal
    });

    it('scenario registry returns 48x32 definition for mesa-hydro-world', () => {
      const scenario = getScenarioById('mesa-hydro-world');
      expect(scenario.gridWidth).toBe(48);
      expect(scenario.gridDepth).toBe(32);
      expect(scenario.width).toBe(48);
      expect(scenario.depth).toBe(32);
    });

    it('prevents placing blocks in water canals in mesa-hydro-world', () => {
      // Placement over canal cell x: 22, y: 5 (z: 0)
      const invalidPlacement = isPlacementValid3D(
        'temp-block-1',
        'block-2x2',
        22,
        5,
        0,
        0,
        [],
        0,
        0,
        48,
        32,
        'mesa-hydro-world'
      );
      expect(invalidPlacement).toBe(false);

      // Placement on island x: 5, y: 5 (z: 0)
      const validPlacement = isPlacementValid3D(
        'temp-block-2',
        'block-2x2',
        5,
        5,
        0,
        0,
        [],
        0,
        0,
        48,
        32,
        'mesa-hydro-world'
      );
      expect(validPlacement).toBe(true);
    });

    it('preserves Mesa Orbi Clásica and Block City without degradation', () => {
      const clasica = getScenarioById('mesa-classic');
      expect(clasica.gridWidth).toBe(32);
      expect(clasica.gridDepth).toBe(24);

      const city = getScenarioById('mesa-block-city');
      expect(city.gridWidth).toBe(48);
      expect(city.gridDepth).toBe(32);
    });
  });

  describe('MASTER ENERGY-01-QA2 — HYDRO True 48x32 Certification', () => {
    it('certifies total grid cells equal 1536 (48x32)', () => {
      const profile = resolveWorldProfile('mesa-hydro-world');
      const mask = profile.activeCellMask;
      expect(mask.length).toBe(32);
      expect(mask[0].length).toBe(48);

      let totalCells = 0;
      let activeBuildableCells = 0;
      for (let r = 0; r < 32; r++) {
        for (let c = 0; c < 48; c++) {
          totalCells++;
          if (mask[r][c]) {
            activeBuildableCells++;
          }
        }
      }

      expect(totalCells).toBe(1536);
      expect(activeBuildableCells).toBeGreaterThan(0);
      expect(activeBuildableCells).toBeLessThan(1536);
    });

    it('certifies HUD label dynamically displays 48x32 for HYDRO', () => {
      const profile = resolveWorldProfile('mesa-hydro-world');
      expect(profile.hudLabel).toBe('MESA: 48x32');
    });

    it('certifies buildable cells exist in expanded 48x32 region beyond legacy 32x24 bounds', () => {
      let buildableInExpandedX = false;
      let buildableInExpandedZ = false;

      for (let r = 0; r < 32; r++) {
        for (let c = 0; c < 48; c++) {
          if (isHydroPilotCellActive(c, r)) {
            if (c >= 32) buildableInExpandedX = true;
            if (r >= 24) buildableInExpandedZ = true;
          }
        }
      }

      expect(buildableInExpandedX).toBe(true);
      expect(buildableInExpandedZ).toBe(true);
    });

    it('certifies valid block placement in expanded 48x32 buildable cells', () => {
      // Puerto Muelle / Isla Este expansion cell at x: 35, y: 20 (z: 0)
      const validExpandedPlacement = isPlacementValid3D(
        'expanded-test-block',
        'block-2x2',
        35,
        20,
        0,
        0,
        [],
        0,
        0,
        48,
        32,
        'mesa-hydro-world'
      );
      expect(validExpandedPlacement).toBe(true);
    });
  });
});
