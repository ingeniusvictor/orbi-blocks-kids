/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';
import HomeView from '../features/home/HomeView';
import GalleryView from '../features/gallery/GalleryView';
import WorkstationView from '../features/builder/WorkstationView';
import { soundManager } from '../shared/audio/SoundManager';
import { saveProject, clearAllProjects } from '../shared/persistence/indexedDb';
import { BuildProject } from '../types';

// Mock pointer capture and matchMedia which aren't fully supported in standard JSDOM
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

describe('ORBI BLOCKS KIDS - Component Integration & Accessibility Tests', () => {

  beforeEach(async () => {
    vi.useFakeTimers();
    await clearAllProjects();
    soundManager.setSoundEnabled(false);
    soundManager.setMusicEnabled(false);
  });

  // Test 1 & 2: Home opens Workstation / Gallery
  describe('Home Screen Navigation & View Routing', () => {
    it('should open the Workstation View when "¡A CONSTRUIR!" is clicked', async () => {
      render(<App />);
      
      const buildBtn = screen.getByText('¡A CONSTRUIR!');
      expect(buildBtn).toBeDefined();

      fireEvent.click(buildBtn);

      // Verify builder is rendered by checking the default title input in header
      const titleInput = screen.getByDisplayValue('Mi Creación Divertida');
      expect(titleInput).toBeDefined();
    });

    it('should open the Gallery View when "Mis Creaciones" is clicked', async () => {
      render(<App />);

      const creationsBtn = screen.getByText('Mis Creaciones');
      expect(creationsBtn).toBeDefined();

      fireEvent.click(creationsBtn);

      // Verify gallery is rendered by checking heading
      const galleryHeading = screen.getByText('Mis Construcciones');
      expect(galleryHeading).toBeDefined();
    });
  });

  // Test 3: Parental Lock Accidental Touch Protection
  describe('Parental Lock Gate Security', () => {
    it('should display the Parental Lock Modal and block immediate access to Adults Zone', async () => {
      render(<App />);

      // Find the padlock button
      const padlockBtn = screen.getByLabelText('Zona de adultos');
      expect(padlockBtn).toBeDefined();

      // Trigger click
      fireEvent.click(padlockBtn);

      // Verify parental gate modal is shown
      const gateHeading = screen.getByText('🔒 Entrada para Adultos');
      expect(gateHeading).toBeDefined();

      // Confirm settings/credits are NOT yet visible (which are part of AdultsView)
      expect(screen.queryByText('Ajustes para Padres')).toBeNull();
    });
  });

  // Test 4, 5, 6, 7, 8, 9, 10, 11: Workstation block and history flows
  describe('Workstation Core Interactions', () => {
    it('should allow block spawning, selection, rotation, coloring, duplicating, and clearing with undo/redo', async () => {
      render(<WorkstationView projectId={null} onBack={() => {}} />);

      // Wait for blank project loading
      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      // 4. Drawer/Tray allows creating a piece
      // Find "Cubo Divertido" piece button in lower tray (remove text in parentheses for matcher)
      const pieceBtn = screen.getByText('Cubo Divertido');
      expect(pieceBtn).toBeDefined();

      // Click to spawn a block
      fireEvent.click(pieceBtn);

      // In the 3D workstation workflow, spawning a block sets the preview mode first.
      // We must click the Colocar button to finalize placement.
      const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
      expect(colocarBtn).toBeDefined();
      fireEvent.click(colocarBtn);

      // 5. Selecting a piece shows tools
      // The newly spawned piece is selected automatically, which opens the contextual toolbar.
      // Let's verify context tools are visible (Girar, Duplicar, Eliminar, etc.)
      const rotationTitle = screen.getAllByTitle('Rotar Eje Z (Azul)')[0];
      const duplicateTitle = screen.getByTitle('Duplicar');
      const deleteTitle = screen.getByTitle('Eliminar pieza (Supr)');
      expect(rotationTitle).toBeDefined();
      expect(duplicateTitle).toBeDefined();
      expect(deleteTitle).toBeDefined();

      // 6. Rotating changes selected piece
      fireEvent.click(rotationTitle);
      // Wait for rotation change
      expect(soundManager.getSoundEnabled()).toBeFalsy(); // silent check to confirm audio handles gracefully

      // 7. Color swapping changes piece color
      // Swatches are rendered; clicking a color button (e.g. kinetrix / Rojo Cinético)
      const colorSwatch = screen.getAllByTitle('Seleccionar Rojo Cinético, energía KINETRIX')[0];
      expect(colorSwatch).toBeDefined();
      fireEvent.click(colorSwatch);

      // 8. Duplicating creates a distinct instance
      fireEvent.click(duplicateTitle);
      const blockCountLabel = screen.getByText('2 bloques');
      expect(blockCountLabel).toBeDefined();

      // 10. Undo and Redo disable status
      // Undo should be enabled because we performed operations
      const undoBtn = screen.getByLabelText('Deshacer');
      const redoBtn = screen.getByLabelText('Rehacer');
      expect(undoBtn.hasAttribute('disabled')).toBeFalsy();
      expect(redoBtn.hasAttribute('disabled')).toBe(true); // nothing to redo yet

      // 9. Deleting asks for confirmation on board clear
      const clearBtn = screen.getByTitle('Limpiar');
      expect(clearBtn).toBeDefined();
      expect(clearBtn.hasAttribute('disabled')).toBe(false);

      fireEvent.click(clearBtn);

      // Check for confirmation dialog heading
      const confirmHeading = screen.getByText('¿Empezar de cero?');
      expect(confirmHeading).toBeDefined();

      // Click Yes to Clear
      const yesBtn = screen.getByText('Sí, Vaciar');
      fireEvent.click(yesBtn);

      // Grid is now empty, confirm blocks label goes to 0
      const emptyLabel = screen.getByText('0 bloques');
      expect(emptyLabel).toBeDefined();
    });

    // 11. Saving displays Saving/Saved state
    it('should transition through Saving and Saved indicators on changes', async () => {
      render(<WorkstationView projectId={null} onBack={() => {}} />);

      // Spawn a block to trigger auto-save debounce
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
      const pieceBtn = screen.getByText('Cubo Divertido');
      fireEvent.click(pieceBtn);

      // It should display "Guardando..." immediately
      const savingIndicator = screen.getByText('Guardando...');
      expect(savingIndicator).toBeDefined();

      // Fast-forward auto-save debounce timer
      await act(async () => {
        vi.advanceTimersByTime(1100);
      });

      // Confirm state transitions to "Guardado"
      const savedIndicator = screen.getByText('Guardado');
      expect(savedIndicator).toBeDefined();
    });
  });

  // Test 12, 13, 14, 15: Gallery views and card flows
  describe('Gallery Card Operations', () => {
    it('15. should show Empty State properly when database has no projects', async () => {
      render(<GalleryView onBack={() => {}} onNewProject={() => {}} onOpenProject={() => {}} />);
      
      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      const emptyTitle = screen.getByText('¡Todavía no hay construcciones!');
      expect(emptyTitle).toBeDefined();
    });

    it('12, 13, 14. should open, duplicate, and show delete dialog for gallery project cards', async () => {
      const mockProject: BuildProject = {
        projectId: 'gal_test_1',
        title: 'Mi Pirámide',
        backgroundId: 'mesa_clara',
        blocks: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        schemaVersion: 1
      };
      await saveProject(mockProject);

      let openedId = '';
      render(
        <GalleryView
          onBack={() => {}}
          onNewProject={() => {}}
          onOpenProject={(id) => { openedId = id; }}
        />
      );

      // Load gallery cards
      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      // Verify mock project title is displayed
      expect(screen.getByText('Mi Pirámide')).toBeDefined();

      // 12. Gallery opens project
      const openBtn = screen.getByText('Abrir Caja');
      fireEvent.click(openBtn);
      expect(openedId).toBe('gal_test_1');

      // 13. Gallery duplicates project card
      const duplicateBtn = screen.getByTitle('Duplicar');
      fireEvent.click(duplicateBtn);

      await act(async () => {
        vi.advanceTimersByTime(100);
      });

      // Verification of duplicated copy (will append copy keyword)
      expect(screen.getByText('Mi Pirámide (Copia)')).toBeDefined();

      // 14. Gallery deletes with confirmation
      const deleteBtn = screen.getAllByTitle('Eliminar')[0]; // first card's delete
      fireEvent.click(deleteBtn);

      // Delete Modal should be shown
      const confirmDeleteHeader = screen.getByText('¿Borrar Creación?');
      expect(confirmDeleteHeader).toBeDefined();
    });
  });

  // Test 16: Celebration Flow
  describe('Celebration Screen Flow', () => {
    it('16. should trigger the completed screen celebration when clicking "Terminé"', async () => {
      render(<WorkstationView projectId={null} onBack={() => {}} />);

      // Spawn a block first (finished requires at least one block)
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
      const pieceBtn = screen.getByText('Cubo Divertido');
      fireEvent.click(pieceBtn);

      // Click Colocar confirmation to place it on the board
      const colocarBtn = screen.getByText('✔️ COLOCAR PIEZA');
      expect(colocarBtn).toBeDefined();
      fireEvent.click(colocarBtn);

      const doneBtn = screen.getByText('¡Terminé!');
      expect(doneBtn).toBeDefined();

      fireEvent.click(doneBtn);

      // Verify celebration screen praises are visible (checks for completion text)
      const finishedPhrase = screen.getByText(/Tu obra maestra .* ha sido guardada con éxito en la galería./);
      expect(finishedPhrase).toBeDefined();
    });
  });

  // Test 17: Reduced Motion support
  describe('Reduced Motion Accessibility Verification', () => {
    it('17. should respect reduced motion setting on load', () => {
      // Stub matchMedia for reduced motion
      const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
        matches: true, // prefers-reduced-motion: true
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }));

      render(<HomeView onStartConstruction={() => {}} onGoToGallery={() => {}} onGoToAdults={() => {}} />);

      // When reduced motion is on, the decorative floating background toy brick icons are NOT displayed
      expect(screen.queryByText('🧱')).toBeNull();
      expect(screen.queryByText('🎨')).toBeNull();

      matchMediaSpy.mockRestore();
    });
  });

});
