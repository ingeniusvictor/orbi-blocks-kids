/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  AERO_WORLD_DEFINITION,
  isAeroCellActive,
  getAeroSubzoneAtCell,
  AERO_HAS_BUILDABLE_CELLS_OUTSIDE_LEGACY_32x24,
} from './aeroWorld';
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

describe('MASTER ENERGY-02 — AERO Thematic World 48x32 & Wind Districts Certification Lock', () => {
  describe('AERO 48x32 World Definition & Districts', () => {
    it('has canonical 48x32 dimensions, pilot status, and energy-framework mode', () => {
      expect(AERO_WORLD_DEFINITION.logicalSize).toEqual({ width: 48, depth: 32 });
      expect(AERO_WORLD_DEFINITION.worldId).toBe('mesa-aero');
      expect(AERO_WORLD_DEFINITION.energyId).toBe('aero');
      expect(AERO_WORLD_DEFINITION.implementationStatus).toBe('pilot');
      expect(AERO_WORLD_DEFINITION.rendererMode).toBe('energy-framework');
      expect(AERO_WORLD_DEFINITION.boardShape).toBe('organic');
    });

    it('defines 5 canonical districts + wind corridors and bridges', () => {
      const districtIds = AERO_WORLD_DEFINITION.districts.map((d) => d.id);
      expect(districtIds).toContain('aero-plaza-viento');
      expect(districtIds).toContain('aero-parque-turbinas');
      expect(districtIds).toContain('aero-terminal');
      expect(districtIds).toContain('aero-miradores-cielo');
      expect(districtIds).toContain('aero-zona-libre');
      expect(districtIds).toContain('aero-corredor-viento-principal');
      expect(districtIds).toContain('aero-corredor-viento-transversal');
      expect(districtIds).toContain('aero-puente-central');
    });

    it('contains animated wind turbines and landmark decorations', () => {
      const decTypes = AERO_WORLD_DEFINITION.decorations.map((d) => d.type);
      expect(decTypes).toContain('wind-turbine');
      expect(decTypes).toContain('orbi-monument');
      expect(decTypes).toContain('terminal-station');
      expect(decTypes).toContain('entrance-arch');
      expect(decTypes).toContain('star-marker');
    });
  });

  describe('Active Cell Mask & Organic Silhouette', () => {
    it('produces an exact 32 rows x 48 columns matrix with 1536 total cells', () => {
      let totalCells = 0;
      let activeBuildableCells = 0;
      let inactiveCells = 0;

      for (let r = 0; r < 32; r++) {
        for (let c = 0; c < 48; c++) {
          totalCells++;
          if (isAeroCellActive(c, r, 48, 32)) {
            activeBuildableCells++;
          } else {
            inactiveCells++;
          }
        }
      }

      expect(totalCells).toBe(1536);
      expect(activeBuildableCells).toBeGreaterThan(600);
      expect(inactiveCells).toBeGreaterThan(200);
    });

    it('has a non-rectangular organic silhouette with outer corner cutouts', () => {
      expect(isAeroCellActive(0, 0)).toBe(false);
      expect(isAeroCellActive(47, 0)).toBe(false);
      expect(isAeroCellActive(0, 31)).toBe(false);
      expect(isAeroCellActive(47, 31)).toBe(false);
    });

    it('correctly classifies smooth wind corridors as non-buildable', () => {
      // Main wind corridor cell at x: 23, z: 5
      expect(isAeroCellActive(23, 5)).toBe(false);
      // Transversal wind stream at x: 10, z: 14
      expect(isAeroCellActive(10, 14)).toBe(false);
    });

    it('correctly classifies elevated turbine park and free zone as buildable studs', () => {
      // Parque de turbinas cell at x: 5, z: 5
      expect(isAeroCellActive(5, 5)).toBe(true);
      // Zona libre cell at x: 5, z: 20
      expect(isAeroCellActive(5, 20)).toBe(true);
      // Terminal aero cell at x: 30, z: 5
      expect(isAeroCellActive(30, 5)).toBe(true);
      // Miradores cell at x: 30, z: 20
      expect(isAeroCellActive(30, 20)).toBe(true);
    });

    it('certifies buildable stud cells exist outside legacy 32x24 region', () => {
      expect(AERO_HAS_BUILDABLE_CELLS_OUTSIDE_LEGACY_32x24).toBe(true);

      let outsideLeft = false;
      let outsideRight = false;
      let outsideTop = false;
      let outsideBottom = false;

      for (let r = 0; r < 32; r++) {
        for (let c = 0; c < 48; c++) {
          if (isAeroCellActive(c, r)) {
            if (c < 8) outsideLeft = true;
            if (c >= 40) outsideRight = true;
            if (r < 4) outsideTop = true;
            if (r >= 28) outsideBottom = true;
          }
        }
      }

      expect(outsideLeft).toBe(true);
      expect(outsideRight).toBe(true);
      expect(outsideTop).toBe(true);
      expect(outsideBottom).toBe(true);
    });
  });

  describe('Registry & World Profile Synchronization', () => {
    it('resolves mesa-aero as 48x32 with pilot status and energy-framework renderer mode', () => {
      const profile = resolveWorldProfile('mesa-aero');
      expect(profile.worldId).toBe('mesa-aero');
      expect(profile.implementationStatus).toBe('pilot');
      expect(profile.rendererMode).toBe('energy-framework');
      expect(profile.logicalColumns).toBe(48);
      expect(profile.logicalRows).toBe(32);
      expect(profile.visualColumns).toBe(48);
      expect(profile.visualRows).toBe(32);
      expect(profile.hudLabel).toBe('MESA: 48x32');
      expect(profile.activeCellMask.length).toBe(32);
      expect(profile.activeCellMask[0].length).toBe(48);
    });

    it('preserves HYDRO as a pilot 48x32 world', () => {
      const hydroProfile = resolveWorldProfile('mesa-hydro-world');
      expect(hydroProfile.implementationStatus).toBe('pilot');
      expect(hydroProfile.rendererMode).toBe('energy-framework');
      expect(hydroProfile.logicalColumns).toBe(48);
      expect(hydroProfile.logicalRows).toBe(32);
    });

    it('keeps all 8 non-pilot energy worlds isolated as 32x24 legacy concepts', () => {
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
        const profile = resolveWorldProfile(id);
        expect(profile.implementationStatus).toBe('concept');
        expect(profile.rendererMode).toBe('legacy-preserved');
        expect(profile.logicalColumns).toBe(32);
        expect(profile.logicalRows).toBe(24);

        const scenario = getScenarioById(id);
        expect(scenario.gridWidth).toBe(32);
        expect(scenario.gridDepth).toBe(24);
      }
    });

    it('provides AERO camera preset with customized offset and fov', () => {
      const preset = getEnergyWorldCameraPreset('mesa-aero');
      expect(preset).toBeDefined();
      expect(preset.offsetRatioX).toBe(-0.32);
      expect(preset.offsetRatioY).toBe(0.58);
      expect(preset.offsetRatioZ).toBe(0.76);
      expect(preset.fov).toBe(44);
    });
  });

  describe('Placement & Footprint Engine', () => {
    it('getTableFootprint returns 48x32 customMask for mesa-aero', () => {
      const footprint = getTableFootprint('mesa-aero', 48, 32);
      expect(footprint.columns).toBe(48);
      expect(footprint.rows).toBe(32);
      expect(footprint.footprintKind).toBe('customMask');
      expect(footprint.activeCellMask[5][5]).toBe(true);
      expect(footprint.activeCellMask[5][23]).toBe(false); // wind corridor
    });

    it('prevents placing blocks inside wind corridors in mesa-aero', () => {
      const invalidPlacement = isPlacementValid3D(
        'aero-block-1',
        'block-2x2',
        23,
        5,
        0,
        0,
        [],
        0,
        0,
        48,
        32,
        'mesa-aero'
      );
      expect(invalidPlacement).toBe(false);
    });

    it('allows placing blocks on valid studs inside expanded 48x32 AERO regions', () => {
      const validExpandedPlacement = isPlacementValid3D(
        'aero-block-2',
        'block-2x2',
        4,
        5,
        0,
        0,
        [],
        0,
        0,
        48,
        32,
        'mesa-aero'
      );
      expect(validExpandedPlacement).toBe(true);

      const validTerminalPlacement = isPlacementValid3D(
        'aero-block-3',
        'block-2x2',
        42,
        5,
        0,
        0,
        [],
        0,
        0,
        48,
        32,
        'mesa-aero'
      );
      expect(validTerminalPlacement).toBe(true);
    });
  });
});
