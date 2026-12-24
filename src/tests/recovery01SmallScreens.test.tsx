import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import HomeView from '../features/home/HomeView';
import { getWorldCameraPreset } from '../features/builder/components/BuilderCanvas3D';

describe('Defectos encontrados jugando', () => {
  beforeAll(() => {
    window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  });

  it('el anillo de progreso no se queda con los toques del candado de adultos', () => {
    render(<HomeView onStartConstruction={() => {}} onGoToGallery={() => {}} onGoToAdults={() => {}} />);
    fireEvent.click(screen.getByLabelText('Zona de adultos'));
    const padlock = screen.getByLabelText('Mantener para desbloquear');
    const ring = padlock.parentElement!.querySelector('svg')!;
    expect(ring.getAttribute('class')).toContain('pointer-events-none');
  });

  it.each([
    ['móvil vertical', 366, 740],
    ['tablet vertical', 700, 1000],
    ['computador', 670, 690]
  ])('la mesa entera queda dentro del alcance de la cámara en %s', (_, viewportWidth, viewportHeight) => {
    for (const [world, columns, rows] of [['mesa-classic', 32, 24], ['mesa-block-city', 48, 32]] as const) {
      const { position, target, far } = getWorldCameraPreset(world, { viewportWidth, viewportHeight, columns, rows });
      const distance = Math.hypot(position.x - target.x, position.y - target.y, position.z - target.z);
      expect(far).toBeGreaterThan(distance + Math.hypot(columns, rows) / 2);
    }
  });
});
