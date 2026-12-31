/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackupPanel } from '../features/adults/BackupPanel';
import { getFigure } from '../features/figures/figures';
import { FigureShelf } from '../features/figures/FigureShelf';
import { createFigureId, forgetAllFigures, keepFigure, loadOwnFigures, MOST_FIGURES, nameFigure, OwnFigure, toFigurePieces } from '../features/figures/ownFigures';
import { createBackup, getBackupName, planImport, readBackup } from '../shared/persistence/backup';
import * as projects from '../shared/persistence/indexedDb';
import { BlockInstance, BuildProject } from '../types';

const PHOTO = 'data:image/webp;base64,AAAA';
const blocksOf = (id: string, x = 40, y = 36): BlockInstance[] => getFigure(id)!.pieces.map((piece, i) => ({
  ...piece, instanceId: `${id}-${i}`, x: piece.x + x, y: piece.y + y, assemblyId: 'asm', starterBuildType: id, createdAt: 5, updatedAt: 6
}));
const own = (id: string, name = 'Mi auto', figure = 'car'): OwnFigure => ({ id, name, pieces: toFigurePieces(blocksOf(figure)), photo: PHOTO, createdAt: 1 });
const project = (projectId: string, blocks = blocksOf('house'), title = 'Mi ciudad'): BuildProject => ({
  projectId, title, backgroundId: 'mesa', scenarioId: 'mesa-gaia', blocks, createdAt: 1, updatedAt: 2, schemaVersion: 3,
  tableProfile: 'canonical-large', columns: 96, rows: 80, tableSizeVersion: 1, cameraPosition: { x: 0, y: 14, z: 24 }, cameraTarget: { x: 0, y: 0, z: 0 }
});

beforeEach(() => {
  vi.stubGlobal('indexedDB', undefined);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(async () => {
  cleanup();
  await forgetAllFigures();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Mis figuras', () => {
  it('se guarda la forma exacta, sin recordar de dónde salió', () => {
    const pieces = toFigurePieces(blocksOf('car'));
    expect(Math.min(...pieces.map(({ x }) => x))).toBeGreaterThanOrEqual(0);
    expect(pieces).toHaveLength(getFigure('car')!.pieces.length);
    pieces.forEach((piece, i) => {
      const source = getFigure('car')!.pieces[i];
      expect(piece).toMatchObject({ blockDefinitionId: source.blockDefinitionId, colorId: source.colorId, rotation: source.rotation });
      expect(Object.keys(piece)).not.toEqual(expect.arrayContaining(['instanceId']));
      expect(piece).not.toHaveProperty('assemblyId');
      expect(piece).not.toHaveProperty('starterBuildType');
    });
  });

  it('les pone un nombre que se entiende, sin que nadie escriba', () => {
    const name = (id: string, others: OwnFigure[] = []) => nameFigure(toFigurePieces(blocksOf(id)), others);
    expect(['car', 'house', 'duck', 'tree', 'helicopter'].map(id => name(id))).toEqual(['Mi auto', 'Mi casa', 'Mi amigo', 'Mi árbol', 'Mi nave']);
    expect(name('car', [own('a')])).toBe('Mi auto 2');
  });

  it('va primero en el estante; sacarla se pregunta antes', async () => {
    await keepFigure(own('una'));
    const onPick = vi.fn();
    render(<FigureShelf onPick={onPick} />);
    const mine = await screen.findByLabelText('Mis figuras');
    expect(mine.compareDocumentPosition(screen.getByLabelText('Ciudad')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByText('Mi auto'));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'una', own: true }));
    fireEvent.click(screen.getByLabelText('Sacar «Mi auto» del estante'));
    fireEvent.click(screen.getByLabelText('No, dejarla'));
    expect(screen.getByText('Mi auto')).toBeDefined();
    fireEvent.click(screen.getByLabelText('Sacar «Mi auto» del estante'));
    await act(async () => { fireEvent.click(screen.getByLabelText('Sí, sacarla')); });
    await waitFor(() => expect(screen.queryByLabelText('Mis figuras')).toBeNull());
  });

  it('sin figuras propias el estante es el de siempre', () => {
    render(<FigureShelf onPick={() => {}} />);
    expect(screen.queryByLabelText('Mis figuras')).toBeNull();
    expect(createFigureId()).not.toBe(createFigureId());
  });
});

describe('Copia de seguridad', () => {
  it('ida y vuelta: todo vuelve igual', () => {
    const all = { projects: [project('a'), project('b', blocksOf('castle'))], figures: [own('una')] };
    const back = readBackup(createBackup(all))!;
    expect(back.skipped).toBe(0);
    expect(back.projects).toEqual(all.projects);
    expect(back.figures).toEqual(all.figures);
    expect(getBackupName(new Date(2026, 11, 31))).toBe('ORBI-Blocks-Kids_copia_2026-12-31.json');
  });

  it('un archivo ajeno o roto no se acepta', () => {
    ['', 'hola', '[]', '{}', '{"app":"otro","version":1,"projects":[],"figures":[]}', '{"app":"orbi-blocks-kids","version":99,"projects":[],"figures":[]}']
      .forEach(text => expect(readBackup(text), text).toBeNull());
  });

  it('lo que viene con algo raro se deja fuera entero, y se cuenta', () => {
    const wrong = (change: object) => ({ ...project('x'), blocks: [{ ...blocksOf('car')[0], ...change }] });
    const text = createBackup({
      projects: [project('bien'), wrong({ blockDefinitionId: 'no-existe' }), wrong({ x: 'NaN' }), wrong({ y: 1e9 }), { ...project('dup'), blocks: [blocksOf('car')[0], blocksOf('car')[0]] }] as BuildProject[],
      figures: [own('bien'), { ...own('mala'), photo: 'https://ejemplo.com/foto.png' }, { ...own('otra'), photo: 'data:image/svg+xml;base64,AAAA' }]
    });
    const back = readBackup(text)!;
    expect(back.projects.map(({ projectId }) => projectId)).toEqual(['bien']);
    expect(back.figures.map(({ id }) => id)).toEqual(['bien']);
    expect(back.skipped).toBe(6);
  });

  it('no deja pasar campos que no conoce ni imágenes de internet', () => {
    const back = readBackup(createBackup({ projects: [{ ...project('a'), thumbnailDataUrl: 'https://ejemplo.com/x.png', truco: '<script>' } as BuildProject], figures: [] }))!;
    expect(back.projects[0]).not.toHaveProperty('truco');
    expect(back.projects[0].thumbnailDataUrl).toBeUndefined();
  });

  it('traerla solo agrega: lo idéntico no se repite y lo que cambió entra aparte', () => {
    const here = { projects: [project('a'), project('b')], figures: [own('una')] };
    const plan = planImport({ projects: [project('a'), project('b', blocksOf('castle')), project('c')], figures: [own('una'), own('gemela'), own('dos', 'Mi casa', 'house')] }, here, 'z');
    expect(plan.repeated).toBe(3);
    expect(plan.projects.map(({ projectId, title }) => [projectId, title])).toEqual([['b-z-1', 'Mi ciudad (copia)'], ['c', 'Mi ciudad']]);
    expect(plan.figures.map(({ id }) => id)).toEqual(['dos']);
    const full = planImport({ projects: [], figures: [own('dos', 'Mi casa', 'house')] }, { projects: [], figures: Array.from({ length: MOST_FIGURES }, (_, i) => own(`n${i}`)) });
    expect(full.figures).toEqual([]);
  });

  it('el adulto baja su copia y la trae de vuelta en otro dispositivo', async () => {
    vi.spyOn(projects, 'getProjects').mockResolvedValue([project('a')]);
    await keepFigure(own('una'));
    let file: Blob | null = null;
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (blob: Blob) => { file = blob; return 'blob:copia'; }, revokeObjectURL: () => {} }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<BackupPanel />);
    await act(async () => { fireEvent.click(screen.getByText('Guardar una copia')); });
    expect((await screen.findByRole('status')).textContent).toMatch(/1 creación y 1 figura propia/);
    expect(click).toHaveBeenCalledOnce();
    const text = await new Promise<string>(done => { const reader = new FileReader(); reader.onload = () => done(String(reader.result)); reader.readAsText(file!); });

    await forgetAllFigures();
    vi.spyOn(projects, 'getProjects').mockResolvedValue([]);
    const save = vi.spyOn(projects, 'saveProject').mockResolvedValue(true);
    const bring = async (content: string) => act(async () => { fireEvent.change(screen.getByLabelText('Archivo de la copia'), { target: { files: [{ size: content.length, text: async () => content }] } }); });
    await bring('esto no es');
    expect(screen.getByRole('status').textContent).toMatch(/No se cambió nada/);
    expect(save).not.toHaveBeenCalled();
    await bring(text);
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Se agregaron 1 creación y 1 figura propia/));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ projectId: 'a' }));
    expect(await loadOwnFigures()).toHaveLength(1);
  });
});
