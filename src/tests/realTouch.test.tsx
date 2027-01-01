/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Toques como los de un aparato de verdad: el último movimiento llega pegado al dedo que se levanta,
 * React todavía no ha dibujado, y a veces Android corta un gesto sin avisar.
 */
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { DevicePanel } from '../features/adults/DevicePanel';
import BuilderCanvas3D from '../features/builder/components/BuilderCanvas3D';
import WalkControls from '../features/explorer/WalkControls';
import { createWalkInput } from '../features/explorer/walkRig';
import { noteError, readLastError, watchDevice } from '../shared/device/health';
import { RestingHand } from '../shared/device/restingHand';
import { BlockInstance } from '../types';

const WIDTH = 800, HEIGHT = 600;
const box = { x: 0, y: 0, left: 0, top: 0, right: WIDTH, bottom: HEIGHT, width: WIDTH, height: HEIGHT, toJSON: () => ({}) };

beforeEach(() => {
  localStorage.clear();
  window.matchMedia ??= (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(HEIGHT);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect);
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Un toque directo, sin dar tiempo a que React se ponga al día. */
function touch(type: string, target: EventTarget, x: number, y: number, pointerId = 1, isPrimary = true): void {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 });
  Object.defineProperties(event, { pointerId: { value: pointerId }, pointerType: { value: 'touch' }, isPrimary: { value: isPrimary } });
  target.dispatchEvent(event);
}

describe('Mover una pieza ya puesta', () => {
  const block: BlockInstance = {
    instanceId: 'a', blockDefinitionId: 'orbi_block_2x4', x: 46, y: 40, z: 0, rotation: 0, colorId: 'termo', zIndex: 1, createdAt: 0, updatedAt: 0
  };
  const start = async (extra: Partial<Parameters<typeof BuilderCanvas3D>[0]> = {}) => {
    const spot = createRef<{ x: number; y: number }>() as { current: { x: number; y: number } | null };
    const onUpdateBlock = vi.fn();
    const look = (x: number, y: number) => (
      // Las piezas que recibe no cambian nunca: así se ve todo cuando React va atrasado
      <BuilderCanvas3D
        blocks={[block]} selectedBlockId={null} onSelectBlock={() => {}} onUpdateBlock={onUpdateBlock} backgroundId="mesa" scenarioId="mesa-block-city"
        previewBlock={null} onUpdatePreviewPosition={() => {}} columns={96} rows={80} simple onTapPlace={() => {}}
        guide={{ ghost: null, point: { x, y, z: 0.6 }, whole: [] }} guideSpotRef={spot} {...extra}
      />
    );
    const view = render(look(0, 0));
    const see = async (x: number, y: number) => {
      spot.current = null;
      view.rerender(look(x, y));
      await waitFor(() => expect(spot.current).not.toBeNull());
      return spot.current!;
    };
    return { onUpdateBlock, from: await see(48, 41), to: await see(51, 43), canvas: view.container.querySelector('canvas')! };
  };

  it('queda donde se soltó aunque React no alcance a dibujar entre medio', async () => {
    const { onUpdateBlock, from, to, canvas } = await start();
    touch('pointerdown', canvas, from.x, from.y);
    touch('pointermove', canvas, to.x, to.y);
    touch('pointerup', canvas, to.x, to.y);
    expect(onUpdateBlock.mock.calls.at(-1)![0]).toMatchObject({ instanceId: 'a', x: 49, y: 42 });
  });

  it('un dedo del que nunca se supo que se levantó no la deja pegada', async () => {
    const { onUpdateBlock, from, to, canvas } = await start();
    touch('pointerdown', canvas, from.x, from.y, 1);
    touch('pointermove', canvas, from.x + 60, from.y + 20, 1);
    onUpdateBlock.mockClear();
    touch('pointerdown', canvas, from.x, from.y, 2);
    touch('pointermove', canvas, to.x, to.y, 2);
    touch('pointerup', canvas, to.x, to.y, 2);
    expect(onUpdateBlock.mock.calls.at(-1)![0]).toMatchObject({ x: 49, y: 42 });
  });

  it('se toma aunque el dedo caiga un poco al lado', async () => {
    const { onUpdateBlock, from, to, canvas } = await start();
    // La pieza mide 4 de ancho: se busca su borde y se toca 9 puntos más afuera
    const unit = (to.x - from.x) / 3;
    const edge = from.x + unit * 2 + 9;
    touch('pointerdown', canvas, edge, from.y);
    touch('pointermove', canvas, edge + unit * 3, from.y);
    touch('pointerup', canvas, edge + unit * 3, from.y);
    expect(onUpdateBlock).toHaveBeenCalled();
  });

  it('en «Más piezas» la que está en la mano también se lleva con el dedo', async () => {
    const onUpdatePreviewPosition = vi.fn();
    const { from, to, canvas } = await start({
      blocks: [], simple: false, onTapPlace: undefined, onUpdatePreviewPosition, previewBlock: { blockDefinitionId: 'block_1x1', colorId: 'termo', x: 47, y: 40, z: 0, rotation: 0 }
    });
    touch('pointerdown', canvas, from.x, from.y);
    touch('pointermove', canvas, to.x, to.y);
    touch('pointerup', canvas, to.x, to.y);
    const [[x0, y0], [x1, y1]] = [onUpdatePreviewPosition.mock.calls[0], onUpdatePreviewPosition.mock.calls.at(-1)!];
    expect([x1 - x0, y1 - y0]).toEqual([3, 2]);
  });
});

describe('Pasear con el dedo', () => {
  const start = () => {
    const input = { current: createWalkInput() };
    render(<WalkControls input={input} onExit={() => {}} />);
    return { input, pad: screen.getByLabelText('Caminar'), world: screen.getByTestId('mirar') };
  };
  const send = (...args: Parameters<typeof touch>) => act(() => touch(...args));

  it('el disco sigue al dedo nuevo aunque el anterior quedara perdido', () => {
    const { input, pad } = start();
    send('pointerdown', pad, WIDTH / 2, 0, 1);
    expect(input.current.forward).toBeCloseTo(1);
    send('pointerdown', pad, WIDTH, HEIGHT / 2, 2);
    expect(input.current).toMatchObject({ right: 1 });
    send('pointerup', window, WIDTH, HEIGHT / 2, 2);
    expect([input.current.right, Math.abs(input.current.forward)]).toEqual([0, 0]);
  });

  it('un toque nuevo en otra parte detiene lo que quedó andando solo', () => {
    const { input, pad, world } = start();
    send('pointerdown', pad, WIDTH / 2, 0, 1);
    send('pointerdown', world, 10, 10, 2);
    expect(Math.abs(input.current.forward)).toBe(0);
  });

  it('tocar el suelo lo manda ahí y arrastrar mira alrededor', () => {
    const { input, world } = start();
    send('pointerdown', world, WIDTH * 0.75, HEIGHT / 2);
    send('pointerup', window, WIDTH * 0.75 + 3, HEIGHT / 2);
    expect(input.current.goTo?.x).toBeCloseTo(0.5, 1);
    expect(input.current.goTo?.y).toBeCloseTo(0, 1);
    input.current.goTo = null;
    send('pointerdown', world, 100, 100, 2);
    send('pointermove', window, 200, 100, 2);
    send('pointerup', window, 200, 100, 2);
    expect(input.current.goTo).toBeNull();
    expect(input.current.look).toBeGreaterThan(0.5);
  });

  it('un dedo que parte en ENERGY se lo lleva, y tocarlo lo hace saltar', () => {
    vi.useFakeTimers();
    try {
      const { input, world } = start();
      input.current.seen = { x: 0, y: 0, reach: 0.1 };
      send('pointerdown', world, WIDTH / 2 + 20, HEIGHT / 2);
      expect(input.current.lead).toBeNull();
      send('pointermove', window, WIDTH, HEIGHT / 2);
      expect(input.current.lead).toMatchObject({ x: 1 });
      expect(input.current.look).toBe(0);
      send('pointercancel', window, WIDTH, HEIGHT / 2);
      expect(input.current.lead).toBeNull();
      send('pointerdown', world, WIDTH / 2, HEIGHT / 2, 3);
      send('pointerup', window, WIDTH / 2, HEIGHT / 2, 3);
      expect(input.current).toMatchObject({ jump: true, goTo: null });
      act(() => { vi.advanceTimersByTime(300); });
      expect(input.current.jump).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Datos para pedir ayuda', () => {
  it('la mano olvida a los dedos anteriores', () => {
    const hand = new RestingHand();
    hand.down(1, 0, 0);
    hand.clear();
    expect(hand.size).toBe(0);
  });

  it('«Este aparato» muestra los toques cortados y el último error, sin repetirlo', () => {
    watchDevice();
    touch('pointerdown', window, 1, 1, 1);
    touch('pointerdown', window, 9, 9, 2, false);
    touch('pointercancel', window, 1, 1, 1);
    const write = vi.spyOn(Storage.prototype, 'setItem');
    for (let i = 0; i < 5; i++) noteError(new Error('se cayó un adorno'), 'cuadro');
    expect(write.mock.calls.length).toBeLessThanOrEqual(1);
    expect(readLastError()).toContain('cuadro se cayó un adorno');
    render(<DevicePanel />);
    expect(screen.getByText(/1 cortados por el sistema · hasta 2 dedos/)).toBeTruthy();
    expect(screen.getByText(/se cayó un adorno/)).toBeTruthy();
  });
});
