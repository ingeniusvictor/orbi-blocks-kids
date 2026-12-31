/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import { isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { getGuideLines, getHeroGuideLines, GUIDE } from '../features/guide/guideLines';
import { HeroTalk } from '../features/heroTalk/HeroTalk';
import { NEIGHBOURS, pickVoice, say } from '../features/heroTalk/heroVoice';
import { getAllLines, getLesson, getLine } from '../features/heroTalk/lessons';
import { LessonPicture } from '../features/heroTalk/LessonPicture';
import { getNeighbourLines } from '../features/neighbours/wishes';
import { getPortalByWorldId, PORTAL_WORLDS } from '../features/multiverse/worlds';
import { getStage, getTalkView, WholeLandscape } from '../features/wholeWorld/WholeLandscape';
import { WORLD_COLUMNS, WORLD_ROWS } from '../features/wholeWorld/wholeWorld';
import { soundManager } from '../shared/audio/SoundManager';

const FOTON = getPortalByWorldId('mesa-foton')!;
const lesson = getLesson('foton')!;
const voice = (lang: string, localService = true) => ({ lang, localService, name: lang }) as SpeechSynthesisVoice;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  soundManager.setSoundEnabled(true);
  soundManager.setVoicesEnabled(true);
});

const withVoices = (...voices: SpeechSynthesisVoice[]) => {
  const synth = { getVoices: () => voices, speak: vi.fn(), cancel: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
  return synth;
};
const open = () => {
  const onClose = vi.fn();
  render(<HeroTalk world={FOTON} lesson={lesson} onClose={onClose} />);
  return onClose;
};

describe('Lo que cuenta un héroe', () => {
  it('cada mundo tiene el suyo: cuatro ventanas con frases cortas y lo que un adulto debe saber', () => {
    expect(getLesson(undefined)).toBeUndefined();
    PORTAL_WORLDS.forEach(({ id }) => {
      const { pages, more, lines } = getLesson(id)!;
      expect(pages, id).toHaveLength(4);
      pages.forEach(page => expect(page.text.split(' ').length, page.text).toBeLessThanOrEqual(20));
      expect(more.length, id).toBeGreaterThan(80);
      [lines.hello, lines.invite, ...lines.praise, ...lines.fact].forEach(text => expect(text.split(' ').length, text).toBeLessThanOrEqual(16));
    });
  });

  it('lo que puede ser peligroso se avisa a los adultos', () => {
    const warnings = { foton: /nunca se mira directo al Sol/, hydro: /siempre con un adulto/, termo: /queman/, magne: /peligrosos si se tragan/, aton: /no se acerquen/, h2nova: /inflamable/, city: /no se tocan/ };
    Object.entries(warnings).forEach(([id, warning]) => expect(getLesson(id)!.more, id).toMatch(warning));
  });

  it('lo que propone cada uno se puede construir pieza por pieza', () => {
    PORTAL_WORLDS.forEach(({ id, worldId }) => {
      const idea = getLesson(id)!.pages[3].picture;
      if (typeof idea === 'string') throw new Error('se esperaban piezas');
      idea.forEach((block, i) => expect(isPlacementValid3D(
        '', block.blockDefinitionId, block.x, block.y, block.z!, block.rotation, idea.slice(0, i), 0, 0, WORLD_COLUMNS, WORLD_ROWS, worldId
      ), `${id} ${block.blockDefinitionId} ${block.x},${block.y},${block.z}`).toBe(true));
    });
  });

  it('todos los dibujos existen, y tres se pueden tocar', () => {
    PORTAL_WORLDS.flatMap(({ id }) => getLesson(id)!.pages).forEach(({ picture }) => {
      if (typeof picture !== 'string') return;
      render(<LessonPicture name={picture} />);
      expect(screen.getByTestId(`lesson-${picture}`).childNodes.length, picture).toBeGreaterThan(0);
      cleanup();
    });
    render(<LessonPicture name="switch" />);
    fireEvent.click(screen.getByLabelText('Apagar la luz'));
    fireEvent.click(screen.getByLabelText('Encender la luz'));
    expect(screen.getByLabelText('Apagar la luz')).toBeDefined();
  });

  it('las frases van cambiando', () => {
    expect(new Set([0, 1, 2].map(turn => getLine(lesson, 'praise', turn).text)).size).toBe(3);
    expect(getLine(lesson, 'invite', 5)).toEqual(getLine(lesson, 'invite', 6));
  });
});

describe('Las ventanas', () => {
  it('se avanza y se vuelve tocando, y la última invita a construir', () => {
    const onClose = open();
    expect(screen.getByRole('heading').textContent).toBe('¡Hola! Soy FOTON');
    fireEvent.click(screen.getByLabelText('Seguir'));
    expect(screen.getByTestId('lesson-panel')).toBeDefined();
    fireEvent.click(screen.getByLabelText('Volver'));
    expect(screen.getByTestId('lesson-sun')).toBeDefined();
    fireEvent.click(screen.getByLabelText('Seguir'));
    fireEvent.click(screen.getByLabelText('Seguir'));
    fireEvent.click(screen.getByLabelText('Seguir'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('¡A construir!'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('se cierra en cualquier momento, y las teclas del taller no llegan a la creación', () => {
    const workshop = vi.fn();
    window.addEventListener('keydown', workshop);
    const onClose = open();
    fireEvent.keyDown(document.body, { key: 'Delete' });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.click(screen.getByLabelText('Cerrar'));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(workshop).not.toHaveBeenCalled();
    window.removeEventListener('keydown', workshop);
  });
});

describe('La voz', () => {
  it('solo usa voces en español que funcionan dentro del aparato', () => {
    expect(pickVoice([voice('en-US'), voice('es-MX', false)])).toBeNull();
    expect(pickVoice([voice('es-ES'), voice('es_US'), voice('es-MX'), voice('es-CL', false)])?.lang).toBe('es-MX');
  });

  it('cada frase está grabada, con el mismo texto que se lee', () => {
    const book = JSON.parse(readFileSync('public/voces/frases.json', 'utf8'));
    const voices = {
      ...Object.fromEntries(PORTAL_WORLDS.map(({ id }) => [id, [...getAllLines(getLesson(id)!), ...getHeroGuideLines(id)]])),
      [NEIGHBOURS]: getNeighbourLines(), [GUIDE]: getGuideLines()
    };
    let bytes = 0;
    Object.entries(voices).forEach(([who, lines]) => {
      expect(Object.keys(book[who]).sort(), who).toEqual(lines.map(({ key }) => key).sort());
      lines.forEach(({ key, text }) => {
        expect(book[who][key], `${who}/${key}: falta grabarla de nuevo con scripts/voces/grabar.py`).toBe(text);
        bytes += statSync(`public/voces/${who}/${key}.mp3`).size;
      });
    });
    // Se descargan de a una, cuando se van a oír
    expect(bytes).toBeLessThan(14_000_000);
  });

  it('sin grabación la dice el aparato: cada ventana, otra vez si se pide, y calla al cerrar', async () => {
    const synth = withVoices(voice('es-MX'));
    open();
    await vi.waitFor(() => expect(synth.speak).toHaveBeenCalledOnce());
    expect(synth.speak.mock.calls[0][0].text).toMatch(/^¡Hola! Soy Fotón\. Soy la energía/);
    fireEvent.click(screen.getByLabelText('Escuchar otra vez'));
    await vi.waitFor(() => expect(synth.speak).toHaveBeenCalledTimes(2));
    synth.cancel.mockClear();
    cleanup();
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('sin voz, o apagada por un adulto, queda en silencio y se entiende igual', async () => {
    const synth = withVoices(voice('es-MX'));
    for (const turnOff of [() => soundManager.setSoundEnabled(false), () => { soundManager.setSoundEnabled(true); soundManager.setVoicesEnabled(false); }]) {
      turnOff();
      open();
      await new Promise(done => setTimeout(done, 20));
      expect(synth.speak).not.toHaveBeenCalled();
      expect(screen.queryByLabelText('Escuchar otra vez')).toBeNull();
      expect(screen.getByText(lesson.pages[0].text)).toBeDefined();
      cleanup();
    }
  });

  it('con grabación suena el archivo del héroe, y solo si dice lo mismo que se lee', async () => {
    const synth = withVoices(voice('es-MX'));
    const started: string[] = [];
    const node = () => ({ connect: (to: unknown) => to, getByteTimeDomainData: () => {}, fftSize: 0 });
    vi.spyOn(soundManager, 'openVoice').mockReturnValue({
      ctx: {
        createBufferSource: () => { const source = { buffer: null as unknown as { path: string }, playbackRate: { value: 1 }, onended: null, connect: (to: unknown) => to, start: () => { started.push(source.buffer.path); }, stop: () => {} }; return source; },
        createAnalyser: node, decodeAudioData: async (data: unknown) => data
      } as unknown as AudioContext, output: node() as unknown as AudioNode
    });
    const line = getAllLines(lesson)[1];
    vi.stubGlobal('fetch', vi.fn(async (path: string) => ({ ok: true, json: async () => ({ foton: { [line.key]: line.text } }), arrayBuffer: async () => ({ path }) })));
    const heard = vi.fn();
    await say('foton', line, heard);
    await say('foton', { ...line, text: 'Otra cosa' }, heard);
    expect(started).toEqual(['voces/foton/p2.mp3']);
    expect(synth.speak.mock.calls.map(([said]) => said.text)).toEqual(['Otra cosa']);
    expect(heard).toHaveBeenCalledWith(true);
    vi.restoreAllMocks();
  });
});

describe('Tocar al héroe', () => {
  it('responde donde esté: de pie en su pedestal, y no donde no hay nadie', () => {
    // GAIA no espera a que baje un modelo
    const land = new WholeLandscape('mesa-gaia');
    const { hero } = getStage('mesa-gaia');
    const { position, target } = getTalkView('mesa-gaia', 1024, 768);
    const ray = new THREE.Ray(position, target.clone().sub(position).normalize());
    expect(land.isHeroTouched(ray)).toBe(true);
    expect(land.isHeroTouched(new THREE.Ray(new THREE.Vector3(hero.x + 20, 8, hero.z + 20), new THREE.Vector3(0, 0, -1)))).toBe(false);
    land.dispose();
  });
});
