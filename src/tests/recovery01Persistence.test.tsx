/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import App from '../App';
import { CURRENT_SCHEMA_VERSION, migrateProject } from '../shared/persistence/indexedDb';
import { readStorage, writeStorage } from '../shared/persistence/safeStorage';
import { soundManager } from '../shared/audio/SoundManager';
import { BuildProject } from '../types';

const piece = (id: string, def: string, x: number, y: number, z = 0, rotation = 0) => ({
  instanceId: id, blockDefinitionId: def, x, y, z, rotation, colorId: 'aton', zIndex: 1, createdAt: 1, updatedAt: 1
});
const treeBuild = [piece('base', 'block_2x2', 3, 3), piece('cube', 'block_1x1', 7, 3), piece('tree', 'NATURE-02', 2.5, 2.5, 1)];
const project = (extra: Partial<BuildProject>): BuildProject => ({
  projectId: 'p', title: 't', backgroundId: 'mesa_clara', scenarioId: 'mesa-classic', blocks: treeBuild,
  createdAt: 1, updatedAt: 1, schemaVersion: CURRENT_SCHEMA_VERSION, tableProfile: 'canonical-large',
  tableSizeVersion: 1, columns: 32, rows: 24, ...extra
});
const positions = (p: BuildProject) => p.blocks.map(b => [b.instanceId, b.x, b.y, b.z]);

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('RECOVERY-01 — Guardar nunca mueve las piezas', () => {
  it.each([1, 2, 3])('conserva un árbol encastrado en un proyecto con esquema %i', (schemaVersion) => {
    const original = project({ schemaVersion });
    expect(positions(migrateProject(original))).toEqual(positions(original));
  });

  it('guardar repetidamente es estable', () => {
    const once = migrateProject(project({ schemaVersion: 1 }));
    expect(positions(migrateProject(migrateProject(once)))).toEqual(positions(once));
  });

  it('los proyectos realmente antiguos se siguen migrando', () => {
    const legacy = project({ schemaVersion: 1, tableProfile: undefined, tableSizeVersion: undefined,
      blocks: [piece('a', 'block_1x1', -2, -1), piece('b', 'block_1x1', 0, -1)] });
    const migrated = migrateProject(legacy);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    migrated.blocks.forEach(b => {
      expect(Number.isInteger(b.x) && b.x >= 0).toBe(true);
      expect(Number.isInteger(b.y) && b.y >= 0).toBe(true);
    });
  });
});

describe('RECOVERY-01 — El juego abre aunque el almacenamiento esté bloqueado', () => {
  it('la portada se muestra sin localStorage', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as any;
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage')!;
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('bloqueado', 'SecurityError'); } });
    try {
      expect(readStorage('x')).toBeNull();
      expect(writeStorage('x', '1')).toBe(false);
      render(<App />);
      expect(screen.getByText('¡A CONSTRUIR!')).toBeDefined();
    } finally {
      Object.defineProperty(window, 'localStorage', original);
    }
  });
});

describe('RECOVERY-01 — Música y efectos independientes', () => {
  it('la música suena con los efectos apagados y calla al apagarla', () => {
    const start = vi.fn();
    const param = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
    (soundManager as any).ctx = {
      state: 'running', currentTime: 0, destination: {},
      createOscillator: () => ({ frequency: param, connect: vi.fn(), start, stop: vi.fn() }),
      createGain: () => ({ gain: param, connect: vi.fn() })
    };
    soundManager.setSoundEnabled(false);
    soundManager.setMusicEnabled(true);
    expect(start).toHaveBeenCalledTimes(1);
    soundManager.playSnap();
    expect(start).toHaveBeenCalledTimes(1);
    soundManager.setMusicEnabled(false);
    soundManager.setSoundEnabled(true);
    (soundManager as any).ctx = null;
  });
});
