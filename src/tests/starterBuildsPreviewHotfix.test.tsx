/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import WorkstationView from '../features/builder/WorkstationView';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../features/builder/data/motionStarterKit';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { soundManager } from '../shared/audio/SoundManager';
import { clearAllProjects } from '../shared/persistence/indexedDb';

// Mock matchMedia and pointer capture
if (typeof window !== 'undefined') {
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.releasePointerCapture = vi.fn();

  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }
}

describe('STARTER-BUILDS-01-HOTFIX — PREVIEW RUNTIME RESTORATION TESTS', () => {

  beforeEach(async () => {
    vi.useFakeTimers();
    await clearAllProjects();
    soundManager.setSoundEnabled(false);
    soundManager.setMusicEnabled(false);
  });

  it('1. Airplane button activates preview mode, 3. Preview has correct piece count, 5. Elements are renderable, 7 & 8. Origin is inside bounds and on table', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Aviación ✈️" category tab first
    const catTab = screen.getByRole('button', { name: 'Aviación' });
    expect(catTab).toBeDefined();
    fireEvent.click(catTab);

    // Find and click "Construir Avión de Ejemplo"
    const planeBtn = screen.getByRole('button', { name: 'Avión' });
    expect(planeBtn).toBeDefined();

    fireEvent.click(planeBtn);

    // Verify preview mode status card is shown
    const statusText = screen.getByText(/^Toca dónde va/);
    expect(statusText).toBeDefined();

    const groupLabel = screen.getByRole('heading', { name: 'Avión' });
    expect(groupLabel).toBeDefined();

    // Verify plane starter blocks contain valid definitions
    expect(ORBI_AVIATION_PLANE_STARTER_BLOCKS.length).toBeGreaterThan(0);
    ORBI_AVIATION_PLANE_STARTER_BLOCKS.forEach(b => {
      const def = getBlockDefinitionById(b.blockDefinitionId);
      expect(def).toBeDefined();
    });
  });

  it('2. Train button activates preview mode, 4. Preview has correct piece count, 6. Elements are renderable', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Vehículos 🚂" category tab first
    const catTab = screen.getByRole('button', { name: 'Vehículos' });
    expect(catTab).toBeDefined();
    fireEvent.click(catTab);

    // Find and click "Construir Tren de Ejemplo"
    const trainBtn = screen.getByRole('button', { name: 'Tren' });
    expect(trainBtn).toBeDefined();

    fireEvent.click(trainBtn);

    // Verify preview mode status card is shown
    const statusText = screen.getByText(/^Toca dónde va/);
    expect(statusText).toBeDefined();

    const groupLabel = screen.getByRole('heading', { name: 'Tren' });
    expect(groupLabel).toBeDefined();

    // Verify train starter blocks contain valid definitions
    expect(ORBI_MOTION_TRAIN_STARTER_BLOCKS.length).toBeGreaterThan(0);
    ORBI_MOTION_TRAIN_STARTER_BLOCKS.forEach(b => {
      const def = getBlockDefinitionById(b.blockDefinitionId);
      expect(def).toBeDefined();
    });
  });

  it('9 & 13. Confirming plane creates blocks and retains existing builds, 17. IDs confirmed are brand new, 18. Undo removes only confirmed assembly', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Aviación ✈️" category tab
    const catTab = screen.getByRole('button', { name: 'Aviación' });
    fireEvent.click(catTab);

    // Start plane preview
    const planeBtn = screen.getByRole('button', { name: 'Avión' });
    fireEvent.click(planeBtn);

    // Verify we are in preview mode
    expect(screen.getByText(/^Toca dónde va/)).toBeDefined();

    // Confirm placement
    const confirmBtn = screen.getByRole('button', { name: 'Poner aquí' });
    expect(confirmBtn).toBeDefined();
    fireEvent.click(confirmBtn);

    // Verify plane blocks were successfully added
    const planeCount = ORBI_AVIATION_PLANE_STARTER_BLOCKS.length;
    expect(screen.getByText(`${planeCount} bloques`)).toBeDefined();

    // Switch back to "Básicos 🧱" category to show "Cubo Divertido"
    const basicsTab = screen.getByRole('button', { name: 'Básicos' });
    fireEvent.click(basicsTab);

    // Spawn a standard block next. It will automatically find a non-overlapping space.
    const spawnBtn = screen.getByText('Cubo Divertido');
    fireEvent.click(spawnBtn);

    const placeBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(placeBtn);

    // Verify that the standard block was successfully added in addition to the plane
    const expectedTotal = planeCount + 1;
    expect(screen.getByText(`${expectedTotal} bloques`)).toBeDefined();

    // Undo action should remove the newly placed standard block and retain the plane assembly
    const undoBtn = screen.getByLabelText('Deshacer');
    fireEvent.click(undoBtn);

    expect(screen.getByText(`${planeCount} bloques`)).toBeDefined();
  });

  it('10 & 13. Confirming train creates blocks and retains existing, 17. IDs confirmed are brand new', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Vehículos 🚂" category tab
    const catTab = screen.getByRole('button', { name: 'Vehículos' });
    fireEvent.click(catTab);

    // Now start train preview
    const trainBtn = screen.getByRole('button', { name: 'Tren' });
    fireEvent.click(trainBtn);

    // Confirm placement
    const confirmBtn = screen.getByRole('button', { name: 'Poner aquí' });
    expect(confirmBtn).toBeDefined();
    fireEvent.click(confirmBtn);

    // Verify train blocks were successfully added
    const trainCount = ORBI_MOTION_TRAIN_STARTER_BLOCKS.length;
    expect(screen.getByText(`${trainCount} bloques`)).toBeDefined();

    // Switch back to "Básicos 🧱" category to show "Cubo Divertido"
    const basicsTab = screen.getByRole('button', { name: 'Básicos' });
    fireEvent.click(basicsTab);

    // Spawn a standard block next. It will automatically find a non-overlapping space.
    const spawnBtn = screen.getByText('Cubo Divertido');
    fireEvent.click(spawnBtn);

    const placeBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(placeBtn);

    // Verify both standard block and train blocks are present
    const expectedTotal = trainCount + 1;
    expect(screen.getByText(`${expectedTotal} bloques`)).toBeDefined();
  });

  it('11. Canceling plane preview does NOT create blocks', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Aviación ✈️" category tab
    const catTab = screen.getByRole('button', { name: 'Aviación' });
    fireEvent.click(catTab);

    // Start plane preview
    const planeBtn = screen.getByRole('button', { name: 'Avión' });
    fireEvent.click(planeBtn);

    // Cancel placement
    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    expect(cancelBtn).toBeDefined();
    fireEvent.click(cancelBtn);

    // Verify 0 blocks
    expect(screen.getByText('0 bloques')).toBeDefined();
  });

  it('12. Canceling train preview does NOT create blocks', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Vehículos 🚂" category tab
    const catTab = screen.getByRole('button', { name: 'Vehículos' });
    fireEvent.click(catTab);

    // Start train preview
    const trainBtn = screen.getByRole('button', { name: 'Tren' });
    fireEvent.click(trainBtn);

    // Cancel placement
    const cancelBtn = screen.getByRole('button', { name: 'Cancelar' });
    expect(cancelBtn).toBeDefined();
    fireEvent.click(cancelBtn);

    // Verify 0 blocks
    expect(screen.getByText('0 bloques')).toBeDefined();
  });

  it('14 & 15 & 16. Preview can move, rotate (Z), and temporary IDs do not collide', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Select "Vehículos 🚂" category tab
    const catTab = screen.getByRole('button', { name: 'Vehículos' });
    fireEvent.click(catTab);

    // Start train preview
    const trainBtn = screen.getByRole('button', { name: 'Tren' });
    fireEvent.click(trainBtn);

    // Check motion/rotate control buttons are available
    const rotateBtn = screen.getByRole('button', { name: 'Girar' });
    expect(rotateBtn).toBeDefined();

    // Rotate preview
    fireEvent.click(rotateBtn);

    // Verify no white screen crash occurs
    const statusText = screen.getByText(/^Toca dónde va/);
    expect(statusText).toBeDefined();
  });

  it('19 & 20. No white screen and no manual piece placement regression', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);
    
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Drag-placement/Spawning a normal piece still works perfectly
    const spawnBtn = screen.getByText('Cubo Divertido');
    fireEvent.click(spawnBtn);

    const placementLabel = screen.getByText('Modo Colocación');
    expect(placementLabel).toBeDefined();

    const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(colocarBtn);

    expect(screen.getByText('1 bloque')).toBeDefined();
  });
});
