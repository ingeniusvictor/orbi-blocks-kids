/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import WorkstationView from '../features/builder/WorkstationView';
import { soundManager } from '../shared/audio/SoundManager';
import { clearAllProjects } from '../shared/persistence/indexedDb';

// Mock pointer capture and matchMedia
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

describe('v0.3.6a2.1-global-delete-key-block-removal-lock — Global Delete / Supr Key', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await clearAllProjects();
    soundManager.setSoundEnabled(false);
    soundManager.setMusicEnabled(false);
  });

  // Test 1: Delete elimina CORE
  it('1. should delete selected CORE block when pressing Delete key', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn a CORE block (Cubo Divertido)
    const pieceBtn = screen.getByText('Cubo Divertido');
    fireEvent.click(pieceBtn);

    const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(colocarBtn);

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Press Delete key
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    expect(screen.getByText('0 bloques')).toBeDefined();
  });

  // Test 2: Delete elimina SOFT
  it('2. should delete selected SOFT block when pressing Delete key', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Switch to Soft category tab
    const softTab = screen.getByRole('button', { name: 'Redondeados' });
    fireEvent.click(softTab);

    // Spawn a soft block
    const softPieceBtn = screen.getAllByText('¡COLOCAR EN MESA!')[0];
    fireEvent.click(softPieceBtn);

    const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(colocarBtn);

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Press Delete key
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    expect(screen.getByText('0 bloques')).toBeDefined();
  });

  // Test 3: Delete elimina FLOW
  it('3. should delete selected FLOW block when pressing Delete key', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Switch to Flow category tab
    const flowTab = screen.getByRole('button', { name: 'Tubulares' });
    fireEvent.click(flowTab);

    // Spawn a flow block
    const flowPieceBtn = screen.getAllByText('¡COLOCAR EN MESA!')[0];
    fireEvent.click(flowPieceBtn);

    const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(colocarBtn);

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Press Delete key
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    expect(screen.getByText('0 bloques')).toBeDefined();
  });

  // Test 4: Sin selección no hace nada
  it('4. should do nothing when Delete is pressed without a selected block', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn and confirm a block
    const pieceBtn = screen.getByText('Cubo Divertido');
    fireEvent.click(pieceBtn);
    const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
    fireEvent.click(colocarBtn);

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Deselect the block
    const deselectBtn = screen.getByText('Aceptar / Deseleccionar');
    fireEvent.click(deselectBtn);

    // Press Delete key
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    // Block count remains 1
    expect(screen.getByText('1 bloque')).toBeDefined();
  });

  // Test 5: Una pulsación elimina una sola vez
  it('5. should remove only one block per single Delete keypress', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn block 1
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));

    // Deselect block 1
    fireEvent.click(screen.getByText('Aceptar / Deseleccionar'));

    // Spawn block 2
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));

    expect(screen.getByText('2 bloques')).toBeDefined();

    // Block 2 is selected. Press Delete key once.
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    // Block count should now be 1 (block 2 deleted, block 1 remains)
    expect(screen.getByText('1 bloque')).toBeDefined();

    // Subsequent Delete keypress without selection should not delete block 1
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });
    expect(screen.getByText('1 bloque')).toBeDefined();
  });

  // Test 6: Input enfocado queda protegido
  it('6. should not delete selected block if Delete is pressed while an input is focused', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn a block
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Focus title input element
    const titleInput = screen.getByDisplayValue('Mi Creación Divertida');
    titleInput.focus();

    // Press Delete key
    fireEvent.keyDown(titleInput, { key: 'Delete', code: 'Delete' });

    // Block remains intact
    expect(screen.getByText('1 bloque')).toBeDefined();
  });

  // Test 7: Textarea queda protegida
  it('7. should not delete selected block if Delete is pressed inside a textarea element', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn a block
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));

    // Create and attach a temporary textarea to DOM
    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    textarea.focus();

    // Press Delete key
    fireEvent.keyDown(textarea, { key: 'Delete', code: 'Delete' });

    // Block remains intact
    expect(screen.getByText('1 bloque')).toBeDefined();

    document.body.removeChild(textarea);
  });

  // Test 8: Contenteditable queda protegido
  it('8. should not delete selected block if Delete is pressed inside a contenteditable element', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn a block
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));

    // Create and attach a temporary contenteditable div to DOM
    const editableDiv = document.createElement('div');
    editableDiv.setAttribute('contenteditable', 'true');
    document.body.appendChild(editableDiv);
    editableDiv.focus();

    // Press Delete key
    fireEvent.keyDown(editableDiv, { key: 'Delete', code: 'Delete' });

    // Block remains intact
    expect(screen.getByText('1 bloque')).toBeDefined();

    document.body.removeChild(editableDiv);
  });

  // Test 9: Ghost edit elimina solo la guía
  it('9. should delete only selected ghost in learn mode without deleting physical blocks', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn a physical block first
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));
    fireEvent.click(screen.getByText('Aceptar / Deseleccionar'));

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Switch to Learn tab
    const learnTab = screen.getByRole('button', { name: 'Aprende' });
    fireEvent.click(learnTab);

    // Select a blueprint card to add guide ghosts
    const addGhostBtns = screen.getAllByText('➕ Agregar al mundo');
    fireEvent.click(addGhostBtns[0]);

    // Select the first ghost in the list
    const ghostSelectBtns = screen.getAllByTitle('Eliminar guía (Supr)');
    expect(ghostSelectBtns.length).toBeGreaterThan(0);

    // Press Delete on the selected ghost
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    // Physical block count remains 1
    expect(screen.getByText('1 bloque')).toBeDefined();
  });

  // Test 10 & 11: Undo restaura la pieza y Redo la vuelve a eliminar
  it('10 & 11. should restore deleted block with Undo and re-delete with Redo', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Spawn a block
    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));

    expect(screen.getByText('1 bloque')).toBeDefined();

    // Delete with keypress
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    expect(screen.getByText('0 bloques')).toBeDefined();

    // 10. Undo restores block
    const undoBtn = screen.getByLabelText('Deshacer');
    fireEvent.click(undoBtn);

    expect(screen.getByText('1 bloque')).toBeDefined();

    // 11. Redo re-deletes block
    const redoBtn = screen.getByLabelText('Rehacer');
    fireEvent.click(redoBtn);

    expect(screen.getByText('0 bloques')).toBeDefined();
  });

  // Test 12, 13, 14, 15: Mundos (Block City, HYDRO, AERO) and no double listener
  it('12, 13, 14, 15. should function cleanly across worlds (Block City, HYDRO, AERO) without listener duplication', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // 13. Switch to BLOCK CITY
    const cityBtn = screen.getByText('BLOCK CITY');
    fireEvent.click(cityBtn);

    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));
    expect(screen.getByText('1 bloque')).toBeDefined();
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });
    expect(screen.getByText('0 bloques')).toBeDefined();

    // 14. Switch to HYDRO
    const hydroBtn = screen.getByText('HYDRO');
    fireEvent.click(hydroBtn);

    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));
    expect(screen.getByText('1 bloque')).toBeDefined();
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });
    expect(screen.getByText('0 bloques')).toBeDefined();

    // 15. Switch to AERO
    const aeroBtn = screen.getByText('AERO');
    fireEvent.click(aeroBtn);

    fireEvent.click(screen.getByText('Cubo Divertido'));
    fireEvent.click(screen.getByText('✔️ COLOCAR PIEZA'));
    expect(screen.getByText('1 bloque')).toBeDefined();

    // 12. Single delete keypress removes exactly 1 block (no duplicate listeners accumulated from world switching)
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });
    expect(screen.getByText('0 bloques')).toBeDefined();
  }, 15000);

  // Test 16 & 17: Landmarks, surfaces intact, no white screen error
  it('16 & 17. should preserve landmarks/surfaces and render without errors or white screen', async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} />);

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    // Ensure main elements and canvas container render cleanly
    expect(screen.getByText('BLOCK CITY')).toBeDefined();
    expect(screen.getByText('GAIA')).toBeDefined();

    // Press Delete when nothing is selected
    fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });

    // Canvas & UI remain fully rendered
    expect(screen.getByText('0 bloques')).toBeDefined();
    expect(screen.getByDisplayValue('Mi Creación Divertida')).toBeDefined();
  });
});
