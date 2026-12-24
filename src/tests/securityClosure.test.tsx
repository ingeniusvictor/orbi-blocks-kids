import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import AdultsView from '../features/adults/AdultsView';
import WorkstationView from '../features/builder/WorkstationView';
import GalleryView from '../features/gallery/GalleryView';
import { soundManager } from '../shared/audio/SoundManager';
import {
  clearAllProjects, deleteProject, getProjects, hasUnsavedProjects, retryUnsavedProjects, saveProject
} from '../shared/persistence/indexedDb';
import { BuildProject } from '../types';
import { FakeDisk, installFakeIndexedDb } from './fakeIndexedDb';

const project = (id: string): BuildProject => ({
  projectId: id, title: id, backgroundId: 'mesa_clara', scenarioId: 'mesa-classic', blocks: [], createdAt: 1, updatedAt: 1,
  schemaVersion: 3, tableProfile: 'canonical-large', tableSizeVersion: 1, columns: 32, rows: 24
} as BuildProject);

let disk: FakeDisk;

beforeAll(() => {
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
});
beforeEach(async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  soundManager.setSoundEnabled(false);
  disk = installFakeIndexedDb();
  await clearAllProjects();
});
afterEach(async () => {
  vi.useRealTimers();
  disk.mode = 'works';
  await clearAllProjects();
  vi.restoreAllMocks();
});

describe('Guardar dice la verdad', () => {
  it('solo confirma cuando la transacción entera terminó', async () => {
    expect(await saveProject(project('a'))).toBe(true);
    expect(disk.projects.has('a')).toBe(true);
    disk.mode = 'full';
    expect(await saveProject(project('b'))).toBe(false);
    expect(disk.projects.has('b')).toBe(false);
    expect(hasUnsavedProjects()).toBe(true);
  });

  it('lo no guardado sigue disponible y se guarda al reintentar', async () => {
    disk.mode = 'blocked';
    expect(await saveProject(project('a'))).toBe(false);
    expect((await getProjects()).map(p => p.projectId)).toEqual(['a']);
    expect(await retryUnsavedProjects()).toBe(false);
    disk.mode = 'works';
    expect(await retryUnsavedProjects()).toBe(true);
    expect(disk.projects.has('a')).toBe(true);
    expect(hasUnsavedProjects()).toBe(false);
  });

  it('borrar que falla no hace desaparecer la creación', async () => {
    await saveProject(project('a'));
    disk.mode = 'full';
    expect(await deleteProject('a')).toBe(false);
    expect(await clearAllProjects()).toBe(false);
    expect(disk.projects.has('a')).toBe(true);
    disk.mode = 'works';
    expect((await getProjects()).map(p => p.projectId)).toEqual(['a']);
    expect(await deleteProject('a')).toBe(true);
    expect(await getProjects()).toEqual([]);
  });
});

describe('Sin IndexedDB', () => {
  it('tampoco dice que guardó', async () => {
    Reflect.deleteProperty(window, 'indexedDB');
    expect(await saveProject(project('a'))).toBe(false);
    expect((await getProjects()).map(p => p.projectId)).toEqual(['a']);
    expect(await clearAllProjects()).toBe(true);
    expect(hasUnsavedProjects()).toBe(false);
  });
});

describe('El adulto se entera', () => {
  const settle = async (ms = 1200) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

  it.each(['little', 'explorer'] as const)('en el taller (%s) avisa si no se guarda y el aviso se va al lograrlo', async (initialLevel) => {
    vi.useFakeTimers();
    disk.mode = 'full';
    render(<WorkstationView projectId={null} onBack={() => {}} initialLevel={initialLevel} />);
    await settle();
    expect(screen.queryByText('Guardado')).toBeNull();
    fireEvent.click(screen.getByText('No se guardó'));
    fireEvent.click(screen.getByText('Intentar otra vez'));
    await settle(50);
    expect(screen.getByText('Todavía no se puede guardar.')).toBeDefined();
    disk.mode = 'works';
    fireEvent.click(screen.getByText('Intentar otra vez'));
    await settle(50);
    expect(screen.queryByText('No se guardó')).toBeNull();
    expect(disk.projects.size).toBe(1);
  });

  it('cerrar la pestaña pregunta solo si hay algo sin guardar', async () => {
    vi.useFakeTimers();
    const close = () => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; };
    const { unmount } = render(<WorkstationView projectId={null} onBack={() => {}} />);
    await settle();
    expect(screen.getByText('Guardado')).toBeDefined();
    expect(close()).toBe(false);
    unmount();
    disk.mode = 'full';
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    await settle();
    expect(close()).toBe(true);
  });

  it('en la galería avisa de lo no guardado y de lo que no se pudo leer', async () => {
    vi.useFakeTimers();
    disk.mode = 'blocked';
    await saveProject(project('a'));
    render(<GalleryView onBack={() => {}} onOpenProject={() => {}} onNewProject={() => {}} />);
    await settle(50);
    expect(screen.getByText('No se guardó')).toBeDefined();
    expect(screen.getByText(/No se pudieron abrir las creaciones guardadas/)).toBeDefined();
  });

  it('la zona de adultos no dice "borradas" si siguen ahí', async () => {
    await saveProject(project('a'));
    disk.mode = 'full';
    vi.useFakeTimers();
    render(<AdultsView onBack={() => {}} />);
    fireEvent.click(screen.getByText('Restablecer Datos Locales'));
    fireEvent.click(screen.getByText(/Sí, borrar/i));
    await settle(50);
    expect(screen.getByText(/No se pudieron borrar/)).toBeDefined();
    expect(screen.queryByText(/borradas con éxito/)).toBeNull();
  });
});

describe('Sin conexiones externas', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'tests' ? [] : files(path);
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });

  it('el código no nombra ninguna dirección de internet', () => {
    const external = [...files('src'), 'index.html'].flatMap((path) =>
      (readFileSync(path, 'utf8').match(/(?:https?:)?\/\/(?!www\.w3\.org)[a-z0-9-]+(?:\.[a-z0-9-]+)+\/?[^\s'")]*/gi) || []).map((url) => `${path}: ${url}`)
    );
    expect(external).toEqual([]);
  });

  it('el servidor de desarrollo no se abre a la red', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.dev).not.toContain('host');
  });
});
