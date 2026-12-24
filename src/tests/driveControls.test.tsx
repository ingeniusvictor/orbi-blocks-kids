/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import DriveControls from '../features/livingBuilds/DriveControls';

function setup() {
  const input = { current: { throttle: 0, steer: 0 } };
  const onHorn = vi.fn();
  const onExit = vi.fn();
  const view = render(<DriveControls input={input} onHorn={onHorn} onExit={onExit} />);
  return { input, onHorn, onExit, view };
}

afterEach(cleanup);

describe('Mandos para conducir', () => {
  it('acelera y dobla a la vez con dos dedos, y suelta cada uno por separado', () => {
    const { input } = setup();
    const forward = screen.getByLabelText('Avanzar');
    const right = screen.getByLabelText('Doblar a la derecha');
    fireEvent.pointerDown(forward, { pointerId: 1 });
    fireEvent.pointerDown(right, { pointerId: 2 });
    expect(input.current).toEqual({ throttle: 1, steer: 1 });
    fireEvent.pointerUp(right, { pointerId: 2 });
    expect(input.current).toEqual({ throttle: 1, steer: 0 });
    fireEvent.pointerCancel(forward, { pointerId: 1 });
    expect(input.current).toEqual({ throttle: 0, steer: 0 });
  });

  it('responde a flechas y a WASD, y Escape vuelve a construir', () => {
    const { input, onExit } = setup();
    fireEvent.keyDown(window, { code: 'ArrowDown' });
    fireEvent.keyDown(window, { code: 'KeyA' });
    expect(input.current).toEqual({ throttle: -1, steer: -1 });
    fireEvent.keyUp(window, { code: 'ArrowDown' });
    fireEvent.keyUp(window, { code: 'KeyA' });
    expect(input.current).toEqual({ throttle: 0, steer: 0 });
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('el vehículo no sigue solo si se cambia de ventana o se deja de conducir', () => {
    const { input, view } = setup();
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    fireEvent.blur(window);
    expect(input.current.throttle).toBe(0);
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    view.unmount();
    expect(input.current).toEqual({ throttle: 0, steer: 0 });
  });

  it('bocina y salida tienen nombre para lectores de pantalla', () => {
    const { onHorn, onExit } = setup();
    fireEvent.pointerDown(screen.getByLabelText('Bocina'));
    fireEvent.click(screen.getByLabelText('Volver a construir'));
    expect(onHorn).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});
