/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import { isPlacementValid3D } from '../features/builder/engine/builderEngine3D';
import { HeroTalk } from '../features/heroTalk/HeroTalk';
import { pickVoice } from '../features/heroTalk/heroVoice';
import { getLesson } from '../features/heroTalk/lessons';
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
  it('por ahora solo FOTON, en tres ventanas con frases cortas', () => {
    expect(PORTAL_WORLDS.filter(world => getLesson(world.id)).map(world => world.id)).toEqual(['foton']);
    expect(getLesson(undefined)).toBeUndefined();
    expect(lesson.pages).toHaveLength(3);
    lesson.pages.forEach(page => expect(page.text.split(' ').length).toBeLessThanOrEqual(20));
    expect(lesson.more).toMatch(/nunca se mira directo al Sol/);
  });

  it('la casa que propone se puede construir pieza por pieza', () => {
    const house = lesson.pages[2].picture;
    if (typeof house === 'string') throw new Error('se esperaban piezas');
    house.forEach((block, i) => expect(isPlacementValid3D(
      '', block.blockDefinitionId, block.x, block.y, block.z!, block.rotation, house.slice(0, i), 0, 0, WORLD_COLUMNS, WORLD_ROWS, 'mesa-foton'
    ), `${block.blockDefinitionId} ${block.x},${block.y},${block.z}`).toBe(true));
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

  it('dice cada ventana, la repite si se pide y calla al cerrar', () => {
    const synth = withVoices(voice('es-MX'));
    open();
    expect(synth.speak.mock.calls[0][0].text).toMatch(/^¡Hola! Soy Fotón\. Soy la energía/);
    fireEvent.click(screen.getByLabelText('Escuchar otra vez'));
    expect(synth.speak).toHaveBeenCalledTimes(2);
    synth.cancel.mockClear();
    cleanup();
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('sin voz, o con el sonido apagado por un adulto, queda en silencio y se entiende igual', () => {
    const synth = withVoices(voice('es-MX'));
    soundManager.setSoundEnabled(false);
    open();
    expect(synth.speak).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Escuchar otra vez')).toBeNull();
    expect(screen.getByText(lesson.pages[0].text)).toBeDefined();
  });
});

describe('Tocar al héroe', () => {
  it('responde donde está de pie, pero no si se construyó en su lugar', () => {
    const land = new WholeLandscape('mesa-foton');
    const { hero } = getStage('mesa-foton');
    const { position, target } = getTalkView('mesa-foton', 1024, 768);
    const ray = new THREE.Ray(position, target.clone().sub(position).normalize());
    expect(land.isHeroTouched(ray)).toBe(true);
    expect(land.isHeroTouched(new THREE.Ray(new THREE.Vector3(hero.x + 20, 8, hero.z + 20), new THREE.Vector3(0, 0, -1)))).toBe(false);
    const camera = new THREE.PerspectiveCamera();
    camera.position.copy(position);
    land.makeRoom([new THREE.Box2(new THREE.Vector2(hero.x, hero.z), new THREE.Vector2(hero.x + 2, hero.z + 2))]);
    land.update(0.1, camera, true, target);
    expect(land.isHeroTouched(ray)).toBe(false);
    land.dispose();
  });
});
