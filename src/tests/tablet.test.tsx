/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El juego como app en una tableta: Atrás, mano apoyada, fluidez, guardar al salir y copia de seguridad.
 */

import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import App from '../App';
import VERSION from '../../version.json';
import { DevicePanel } from '../features/adults/DevicePanel';
import { goBack, useBack } from '../shared/device/back';
import { choosePicture, FluidityMeter, getPictureStep, PICTURE_STEPS, readFluidity, startLight } from '../shared/device/fluidity';
import { listenToAndroid, saveFile } from '../shared/device/nativeApp';
import { RestingHand } from '../shared/device/restingHand';
import { soundManager } from '../shared/audio/SoundManager';

beforeEach(() => {
  localStorage.clear();
  window.matchMedia ??= (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
});
afterEach(() => {
  cleanup();
  delete window.OrbiApp;
});

describe('Botón Atrás', () => {
  it('en la portada no cierra nada: decide la app', () => {
    listenToAndroid();
    render(<App />);
    expect(window.__orbiBack!()).toBe(false);
  });

  it('vuelve a la portada desde otra pantalla', () => {
    listenToAndroid();
    render(<App />);
    fireEvent.click(screen.getByText('Mis Creaciones'));
    expect(screen.queryByText('BLOCKS KIDS')).toBeNull();
    act(() => { expect(window.__orbiBack!()).toBe(true); });
    expect(screen.getByText('BLOCKS KIDS')).toBeTruthy();
    expect(window.__orbiBack!()).toBe(false);
  });

  it('cierra primero lo último que se abrió', () => {
    const [screenBack, windowBack] = [vi.fn(), vi.fn()];
    const view = renderHook(() => useBack(true, screenBack));
    const dialog = renderHook(({ open }) => useBack(open, windowBack), { initialProps: { open: true } });
    goBack();
    expect(windowBack).toHaveBeenCalledOnce();
    expect(screenBack).not.toHaveBeenCalled();
    dialog.rerender({ open: false });
    goBack();
    expect(screenBack).toHaveBeenCalledOnce();
    view.unmount();
    expect(goBack()).toBe(false);
  });

  it('la portada muestra la versión', () => {
    render(<App />);
    expect(screen.getByText(`Versión ${VERSION.code}`)).toBeTruthy();
  });
});

describe('Mano apoyada', () => {
  it('una palma quieta no cuenta como segundo dedo', () => {
    const hand = new RestingHand();
    hand.down(1, 100, 100);
    hand.down(2, 300, 300);
    expect(hand.areOthersResting(2)).toBe(true);
    expect(hand.move(1, 104, 103)).toBe(false);
    expect(hand.move(2, 380, 300)).toBe(false);
    expect(hand.isMoving(2)).toBe(true);
  });

  it('dos dedos que se mueven sí mueven la cámara', () => {
    const hand = new RestingHand();
    hand.down(1, 100, 100);
    hand.down(2, 300, 300);
    expect(hand.move(1, 60, 100)).toBe(false);
    expect(hand.move(2, 340, 300)).toBe(true);
    hand.up(1);
    expect(hand.size).toBe(1);
    expect(hand.move(2, 400, 300)).toBe(false);
  });
});

describe('Fluidez', () => {
  const feed = (meter: FluidityMeter, seconds: number, frames: number) => {
    const steps: number[] = [];
    for (let i = 0; i < frames; i++) {
      const step = meter.feed(seconds);
      if (step !== null) steps.push(step);
    }
    return steps;
  };

  it('no toca la imagen si va bien', () => {
    expect(feed(new FluidityMeter(), 1 / 60, 2000)).toEqual([]);
    expect(getPictureStep()).toBe(0);
    expect(readFluidity().fps).toBe(60);
  });

  it('baja de a un paso hasta que el juego va fluido, y lo recuerda', () => {
    const meter = new FluidityMeter();
    expect(feed(meter, 1 / 20, 150)).toEqual([1]);
    expect(feed(meter, 1 / 26, 150)).toEqual([2]);
    expect(feed(meter, 1 / 45, 2000)).toEqual([]);
    expect(new FluidityMeter().step).toBe(2);
  });

  it('si aligerar no ayuda, recupera la imagen y no insiste', () => {
    const meter = new FluidityMeter();
    expect(feed(meter, 1 / 20, 5000)).toEqual([1, 2, 3, 1]);
  });

  it('no confunde una carga con un aparato lento', () => {
    expect(feed(new FluidityMeter(), 0.9, 500)).toEqual([]);
  });

  it('respeta lo que elige el adulto', () => {
    choosePicture('nice');
    expect(feed(new FluidityMeter(), 1 / 15, 2000)).toEqual([]);
    expect(getPictureStep()).toBe(0);
    choosePicture('fast');
    expect(getPictureStep()).toBe(PICTURE_STEPS.length - 1);
    choosePicture('auto');
    expect(getPictureStep()).toBe(0);
  });

  it('tras una caída gráfica vuelve con lo más liviano', () => {
    startLight();
    expect(getPictureStep()).toBe(PICTURE_STEPS.length - 1);
  });

  it('la zona de adultos deja elegir la imagen y muestra los datos del aparato', () => {
    render(<DevicePanel />);
    fireEvent.click(screen.getByRole('radio', { name: /Más rápida/ }));
    expect(readFluidity().mode).toBe('fast');
    expect(screen.getByText('Chip gráfico')).toBeTruthy();
    expect(screen.getByText(new RegExp(`^${VERSION.code} \\(`))).toBeTruthy();
  });
});

describe('Copia de seguridad en la app', () => {
  it('le pide a Android dónde guardar y espera la respuesta', async () => {
    const native = vi.fn();
    window.OrbiApp = { saveFile: native };
    const saved = saveFile('copia.json', '{"a":1}');
    expect(native).toHaveBeenCalledWith('copia.json', '{"a":1}');
    window.__orbiSaved!(true);
    await expect(saved).resolves.toBe(true);
    const regretted = saveFile('copia.json', '{}');
    window.__orbiSaved!(false);
    await expect(regretted).resolves.toBe(false);
  });
});

describe('Sonido al salir', () => {
  it('nada suena con el juego escondido', () => {
    const suspend = vi.fn();
    const spy = vi.spyOn(soundManager as unknown as { ctx: unknown }, 'ctx', 'get' as never);
    spy.mockReturnValue({ suspend, state: 'running' } as never);
    soundManager.setAway(true);
    expect(suspend).toHaveBeenCalled();
    expect(soundManager.openVoice()).toBeNull();
    soundManager.setAway(false);
    spy.mockRestore();
  });
});

describe('Proyecto Android', () => {
  const read = (path: string) => readFileSync(path, 'utf8');

  it('no pide ningún permiso y conserva el paquete', () => {
    const manifest = read('android/AndroidManifest.template.xml');
    expect(manifest).not.toContain('uses-permission');
    expect(manifest).toContain('package="com.orbiecosystem.blockskids"');
    expect(manifest).toContain('android:targetSdkVersion="36"');
  });

  it('la llave de firma nunca va al repositorio', () => {
    expect(read('.gitignore')).toContain('android/keys/');
  });

  it('la app y el juego usan los mismos nombres', () => {
    const activity = read('android/src/com/orbiecosystem/blockskids/MainActivity.java');
    for (const name of ['"OrbiApp"', '__orbiBack', '__orbiSaved', '?ligero=1', 'void saveFile(']) expect(activity).toContain(name);
  });
});
