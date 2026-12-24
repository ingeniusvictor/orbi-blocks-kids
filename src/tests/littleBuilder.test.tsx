import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import AdultsView from '../features/adults/AdultsView';
import WorkstationView from '../features/builder/WorkstationView';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from '../features/builder/data/motionStarterKit';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from '../features/builder/data/aviationCatalog';
import {
  check3DCellOverlap, getPlacementProfile, getTableFootprint, isPlacementValid3D, isSupported3D, rotateAssemblyQuarterTurn, rotateBlock3D
} from '../features/builder/engine/builderEngine3D';
import { validatePhysicalAssemblyIntegrity, validatePhysicalConnection } from '../features/builder/engine/physicalValidator';
import { LITTLE_PIECES, readBuilderLevel, writeBuilderLevel } from '../features/littleBuilder/builderLevel';
import { findFriendlySpot } from '../features/littleBuilder/friendlySpot';
import { getLittleCameraView, getLittleFocusBox } from '../features/littleBuilder/littleFraming';
import { findVehicles } from '../features/livingBuilds/vehicleAssembly';
import { getBlockDefinitionById } from '../data/blockCatalog';
import { soundManager } from '../shared/audio/SoundManager';
import { clearAllProjects } from '../shared/persistence/indexedDb';
import { BlockInstance } from '../types';

const piece = (id: string, def: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: id, blockDefinitionId: def, x, y, z, rotation, colorId: 'aero', zIndex: 0, createdAt: 0, updatedAt: 0
});
const spotFor = (definitionId: string, blocks: BlockInstance[], x: number, y: number, extra = {}) =>
  findFriendlySpot({ definitionId, rotation: 0, x, y, blocks, columns: 32, rows: 24, worldId: 'mesa-classic', reach: 3, ...extra });

const visibleButton = (name: string) => screen.getAllByLabelText(name)[0] as HTMLButtonElement;

beforeAll(() => {
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
});

describe('Pequeño constructor — el nivel', () => {
  beforeEach(() => window.localStorage.clear());

  it('quien nunca eligió empieza con lo sencillo, y la elección se recuerda', () => {
    expect(readBuilderLevel()).toBe('little');
    writeBuilderLevel('explorer');
    expect(readBuilderLevel()).toBe('explorer');
  });

  it('un adulto lo cambia desde su zona', () => {
    render(<AdultsView onBack={() => {}} />);
    const toggle = screen.getByRole('switch', { name: 'Pequeño constructor' });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(readBuilderLevel()).toBe('explorer');
  });

  it('son ocho piezas distintas que existen en el catálogo', () => {
    expect(new Set(LITTLE_PIECES.map(p => p.id)).size).toBe(8);
    LITTLE_PIECES.forEach(({ id }) => expect(getBlockDefinitionById(id).id).toBe(id));
  });
});

describe('Pequeño constructor — colocar sin puntería', () => {
  it.each(LITTLE_PIECES.map(p => p.id))('%s se puede poner cinco veces seguidas en el mismo sitio', (id) => {
    const blocks: BlockInstance[] = [];
    for (let i = 0; i < 5; i++) {
      const spot = spotFor(id, blocks, 15, 11, { reach: 32 });
      expect(spot).not.toBeNull();
      const placed = piece(`p${i}`, id, spot!.x, spot!.y, spot!.z);
      expect(isPlacementValid3D('', id, placed.x, placed.y, placed.z!, 0, blocks, 0, 0, 32, 24, 'mesa-classic')).toBe(true);
      expect(isSupported3D('', id, placed.x, placed.y, placed.z!, 0, blocks)).toBe(true);
      blocks.push(placed);
      expect(validatePhysicalConnection(placed, blocks).success).toBe(true);
    }
  });

  it('cualquier par de piezas de la bandeja se puede combinar', () => {
    for (const { id: below } of LITTLE_PIECES) {
      for (const { id: above } of LITTLE_PIECES) {
        const base = [piece('base', below, 15, 11)];
        const spot = spotFor(above, base, 15, 11);
        expect(spot, `${above} sobre ${below}`).not.toBeNull();
        const placed = piece('encima', above, spot!.x, spot!.y, spot!.z);
        expect(validatePhysicalConnection(placed, [...base, placed]).success, `${above} sobre ${below}`).toBe(true);
      }
    }
  });

  it('chasis y cabina en el centro forman un auto que anda', () => {
    const chassis = piece('c', 'motion-01-chassis-2x4', 14, 11);
    const cab = spotFor('motion-06-train-cab-2x2', [chassis], 15, 11)!;
    expect(cab.z).toBe(1);
    expect(findVehicles([chassis, piece('k', 'motion-06-train-cab-2x2', cab.x, cab.y, cab.z)])).toHaveLength(1);
  });

  it('un toque fuera del borde se corrige y uno sin lugar cerca se rechaza', () => {
    expect(spotFor('block_2x2', [], 40, 10)).toEqual({ x: 30, y: 10, z: 0 });
    // Las esquinas de la mesa son redondeadas: ahí no hay botón donde encajar
    expect(spotFor('block_2x2', [], 40, -5)).toEqual({ x: 29, y: 0, z: 0 });
    const { activeCellMask } = getTableFootprint('mesa-hydro-world', 32, 24);
    const hole = activeCellMask.flatMap((row, y) => row.map((active, x) => ({ active, x, y }))).find(c => !c.active);
    if (hole) {
      const spot = spotFor('block_2x2', [], hole.x, hole.y, { worldId: 'mesa-hydro-world', reach: 32 })!;
      expect(isPlacementValid3D('', 'block_2x2', spot.x, spot.y, spot.z, 0, [], 0, 0, 32, 24, 'mesa-hydro-world')).toBe(true);
    }
    expect(spotFor('orbi_block_2x4', [], 0, 0, { columns: 3 })).toBeNull();
  });
});

describe('Pequeño constructor — girar', () => {
  it('gira de a cuartos de vuelta', () => {
    expect(rotateBlock3D(piece('a', 'orbi_block_2x4', 10, 10), 'Z', [], 32, 24, 'mesa-classic', 90)!.rotation).toBe(90);
    expect(rotateBlock3D(piece('a', 'orbi_block_2x4', 10, 10), 'Z', [], 32, 24, 'mesa-classic')!.rotation).toBe(45);
  });

  it.each([['tren', ORBI_MOTION_TRAIN_STARTER_BLOCKS], ['avión', ORBI_AVIATION_PLANE_STARTER_BLOCKS]])(
    'el %s de ejemplo gira entero, sin desarmarse, y a la cuarta vuelve a su sitio', (_, starter) => {
      const start = starter.map((b, i) => ({ ...b, instanceId: b.instanceId || `s${i}`, x: b.x + 4, y: b.y + 4 }));
      const overlaps = (blocks: BlockInstance[]) => {
        const profiles = blocks.map(b => getPlacementProfile(b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0));
        let count = 0;
        blocks.forEach((a, i) => blocks.slice(i + 1).forEach((b, j) => {
          if (check3DCellOverlap(profiles[i], a.x, a.y, a.z || 0, profiles[i + 1 + j], b.x, b.y, b.z || 0)) count++;
        }));
        return count;
      };
      let turned = start;
      for (let turn = 1; turn <= 4; turn++) {
        turned = rotateAssemblyQuarterTurn(turned, 48, 48);
        expect(overlaps(turned), `vuelta ${turn}`).toBe(overlaps(start));
        expect(validatePhysicalAssemblyIntegrity(turned).success, `vuelta ${turn}`).toBe(validatePhysicalAssemblyIntegrity(start).success);
        expect(new Set(turned.map((b, i) => (b.rotation - start[i].rotation + 360) % 360))).toEqual(new Set([(turn * 90) % 360]));
      }
      const [dx, dy] = [turned[0].x - start[0].x, turned[0].y - start[0].y];
      expect(Math.abs(dx) <= 1 && Math.abs(dy) <= 1).toBe(true);
      turned.forEach((b, i) => expect([b.x - dx, b.y - dy, b.z]).toEqual([start[i].x, start[i].y, start[i].z]));
    }
  );
});

describe('Pequeño constructor — la mesa a la vista', () => {
  it.each([['móvil', 390, 540], ['móvil horizontal', 524, 390], ['tableta', 768, 624], ['computador', 880, 800]])(
    'en %s todo lo construido queda dentro, sin meterse bajo los botones', (_, viewportWidth, viewportHeight) => {
      const scenes: BlockInstance[][] = [[], [piece('a', 'block_2x2', 0, 0), piece('b', 'block_alto_1x1', 31, 23), piece('c', 'block_2x2', 15, 11, 9)]];
      for (const blocks of scenes) {
        const view = { worldId: 'mesa-classic', columns: 32, rows: 24, viewportWidth, viewportHeight, fov: 45, blocks };
        const { position, target } = getLittleCameraView(view);
        const camera = new THREE.PerspectiveCamera(45, viewportWidth / viewportHeight, 0.3, 1000);
        camera.position.copy(position);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        const box = getLittleFocusBox(view);
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          const seen = new THREE.Vector3(x, y, z).project(camera);
          expect(Math.abs(seen.x)).toBeLessThan(1);
          const fromBottom = ((seen.y + 1) / 2) * viewportHeight;
          expect(fromBottom).toBeGreaterThan(96);
          expect(fromBottom).toBeLessThan(viewportHeight - 40);
        }
      }
    }
  );
});

describe('Pequeño constructor — en el taller', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    window.localStorage.clear();
    soundManager.setSoundEnabled(false);
    await clearAllProjects();
  });

  const open = async () => {
    render(<WorkstationView projectId={null} onBack={() => {}} initialLevel="little" />);
    await act(async () => { vi.advanceTimersByTime(100); });
  };
  const count = () => screen.getByText(/^\d+ bloques?$/).textContent;

  it('coloca, deshace y borra solo con botones grandes', async () => {
    await open();
    expect(visibleButton('Poner la pieza').disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Bloque cuadrado'));
    fireEvent.click(visibleButton('Poner la pieza'));
    fireEvent.click(screen.getByLabelText('Rampa'));
    fireEvent.click(visibleButton('Poner la pieza'));
    expect(count()).toBe('2 bloques');
    fireEvent.click(screen.getByLabelText('Borrar'));
    expect(count()).toBe('1 bloque');
    const undo = screen.getAllByLabelText('Deshacer').at(-1)!;
    fireEvent.click(undo);
    expect(count()).toBe('2 bloques');
  });

  it('deshacer con una pieza en la mano la suelta y no toca lo construido', async () => {
    await open();
    fireEvent.click(screen.getByLabelText('Bloque cuadrado'));
    fireEvent.click(visibleButton('Poner la pieza'));
    fireEvent.click(screen.getByLabelText('Ventana'));
    fireEvent.click(screen.getAllByLabelText('Deshacer').at(-1)!);
    expect(count()).toBe('1 bloque');
    expect(visibleButton('Poner la pieza').disabled).toBe(true);
  });

  it('al armar un auto aparece ▶ y "Más piezas" abre el taller completo sin perder nada', async () => {
    await open();
    fireEvent.click(screen.getByLabelText('Ruedas del auto'));
    fireEvent.click(visibleButton('Poner la pieza'));
    fireEvent.click(screen.getByLabelText('Cabina del auto'));
    fireEvent.click(visibleButton('Poner la pieza'));
    expect(screen.getByLabelText('Conducir mi vehículo')).toBeDefined();
    fireEvent.click(screen.getByLabelText('Más piezas'));
    expect(screen.queryByLabelText('Ruedas del auto')).toBeNull();
    expect(count()).toBe('2 bloques');
    expect(readBuilderLevel()).toBe('explorer');
  });
});
