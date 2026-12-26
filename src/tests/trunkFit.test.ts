import { describe, expect, it } from 'vitest';
import { findFriendlySpot } from '../features/littleBuilder/friendlySpot';
import { isPlacementValid3D, isSupported3D, moveBlock3D, rotateBlock3D } from '../features/builder/engine/builderEngine3D';
import { validatePhysicalConnection } from '../features/builder/engine/physicalValidator';
import { fitOnTrunk, stepOnGrid } from '../features/builder/engine/trunkFit';
import { getMission, getMissionPicture, getMissionProgress } from '../features/missions/missions';
import { getConnectedGroups } from '../features/livingBuilds/vehicleAssembly';
import { migrateProject } from '../shared/persistence/indexedDb';
import { BlockInstance, BuildProject } from '../types';

const CANOPY = 'orbi_copa_arbol';
const COLUMN = 'block_alto_1x1';
let count = 0;
const piece = (blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `p${count++}`, blockDefinitionId, x, y, z, rotation, colorId: 'aton', zIndex: 0, createdAt: 0, updatedAt: 0
});
const place = (definitionId: string, x: number, y: number, blocks: BlockInstance[]) =>
  findFriendlySpot({ definitionId, rotation: 0, x, y, blocks, columns: 32, rows: 24, worldId: 'mesa-classic', reach: 3 });
const move = (block: BlockInstance, dx: number, dy: number, blocks: BlockInstance[]) =>
  moveBlock3D(block, dx, dy, 0, blocks, false, 32, 24, 'mesa-classic');
const isSound = (block: BlockInstance, others: BlockInstance[]) =>
  isPlacementValid3D('', block.blockDefinitionId, block.x, block.y, block.z!, block.rotation, others, 0, 0, 32, 24, 'mesa-classic')
  && isSupported3D('', block.blockDefinitionId, block.x, block.y, block.z!, block.rotation, others)
  && validatePhysicalConnection(block, [...others, block]).success;

describe('La copa del árbol y su tronco', () => {
  // El caso real: columna en (13, 6) y copa en (13, 6), corrida media casilla en cada eje
  const trunk = piece(COLUMN, 13, 6);

  it.each([[13, 6], [12, 6], [13, 5], [12, 5]])('tocando en (%i, %i) queda centrada sobre la columna', (x, y) => {
    const spot = place(CANOPY, x, y, [trunk])!;
    expect(spot).toEqual({ x: 12.5, y: 5.5, z: 2 });
    expect(isSound({ ...piece(CANOPY, 0, 0), ...spot }, [trunk])).toBe(true);
  });

  it.each(['block_1x1', 'NATURE-01', COLUMN])('sirve cualquier tronco de 1x1: %s', id => {
    expect(place(CANOPY, 13, 6, [piece(id, 13, 6)])).toMatchObject({ x: 12.5, y: 5.5 });
  });

  it('sobre la mesa, una base de 2x2 o dos columnas sigue en la cuadrícula', () => {
    expect(place(CANOPY, 13, 6, [])).toEqual({ x: 13, y: 6, z: 0 });
    expect(place(CANOPY, 13, 6, [piece('block_2x2', 13, 6)])).toEqual({ x: 13, y: 6, z: 1 });
    expect(place(CANOPY, 13, 6, [trunk, piece(COLUMN, 14, 6)])).toEqual({ x: 13, y: 6, z: 2 });
  });

  it('si al centrarse chocaría con una vecina o saldría de la mesa, no se corre', () => {
    const wall = [piece(COLUMN, 12, 6), piece(COLUMN, 12, 6, 2)];
    expect(place(CANOPY, 13, 6, [trunk, ...wall])).toEqual({ x: 13, y: 6, z: 2 });
    expect(place(CANOPY, 0, 10, [piece(COLUMN, 0, 10)])).toEqual({ x: 0, y: 10, z: 2 });
  });

  it('las demás piezas no cambian', () => {
    expect(fitOnTrunk({ definitionId: 'block_2x2', x: 13, y: 6, rotation: 0, blocks: [trunk], columns: 32, rows: 24 })).toBeNull();
    expect(place('block_2x2', 13, 6, [trunk])).toEqual({ x: 13, y: 6, z: 2 });
    expect(stepOnGrid('NATURE-02', 9.5, 1)).toBe(10.5);
  });

  it('encima del árbol se puede seguir construyendo, y otra copa comparte el eje', () => {
    const canopy = piece(CANOPY, 12.5, 5.5, 2);
    for (const id of ['block_1x1', 'block_2x2', CANOPY]) {
      const spot = place(id, 13, 6, [trunk, canopy])!;
      expect(spot.z).toBe(4);
      expect(isSound({ ...piece(id, 0, 0), ...spot }, [trunk, canopy])).toBe(true);
    }
    expect(place(CANOPY, 13, 6, [trunk, canopy])).toMatchObject({ x: 12.5, y: 5.5 });
  });

  it.each([[1, 0], [-1, 0], [0, 1], [0, -1]])('con las flechas (%i, %i) baja del tronco a la cuadrícula', (dx, dy) => {
    const canopy = piece(CANOPY, 12.5, 5.5, 2);
    const off = move(canopy, dx, dy, [trunk, canopy]);
    expect(Number.isInteger(off.x) && Number.isInteger(off.y)).toBe(true);
    expect(off.z).toBe(0);
    expect(isPlacementValid3D('', CANOPY, off.x, off.y, 0, 0, [trunk])).toBe(true);
  });

  it('con las flechas pasa de un tronco al de al lado y se centra en él', () => {
    const next = piece(COLUMN, 15, 6);
    const canopy = piece(CANOPY, 14.5, 5.5, 2);
    expect(move(canopy, -1, 0, [trunk, next, canopy])).toMatchObject({ x: 12.5, y: 5.5, z: 2 });
  });

  it('se puede girar sin perder el centro', () => {
    const canopy = piece(CANOPY, 12.5, 5.5, 2);
    expect(rotateBlock3D(canopy, 'Z', [trunk, canopy], 32, 24, 'mesa-classic', 90)).toMatchObject({ x: 12.5, y: 5.5, rotation: 90 });
  });

  it('árbol centrado: una sola construcción, y guardar y abrir no lo mueve', () => {
    const blocks = [trunk, piece(CANOPY, 12.5, 5.5, 2)];
    expect(getConnectedGroups(blocks)).toHaveLength(1);
    const project = { projectId: 'a', title: 'A', scenarioId: 'mesa-classic', blocks, columns: 32, rows: 24, schemaVersion: 3, tableProfile: 'canonical-large', tableSizeVersion: 1 } as unknown as BuildProject;
    expect(migrateProject(project).blocks.map(b => [b.x, b.y, b.z])).toEqual([[13, 6, 0], [12.5, 5.5, 2]]);
  });

  it('un árbol antiguo se abre donde estaba', () => {
    const blocks = [trunk, piece(CANOPY, 13, 6, 2)];
    const project = { projectId: 'a', title: 'A', scenarioId: 'mesa-classic', blocks, columns: 32, rows: 24, schemaVersion: 3, tableProfile: 'canonical-large', tableSizeVersion: 1 } as unknown as BuildProject;
    expect(migrateProject(project).blocks.map(b => [b.x, b.y, b.z])).toEqual([[13, 6, 0], [13, 6, 2]]);
  });

  it('la idea de GAIA dibuja los árboles centrados y sigue valiendo', () => {
    const gaia = getMission('gaia')!;
    const picture = getMissionPicture(gaia);
    expect(getMissionProgress(gaia, picture)).toBe(gaia.goal);
    for (let i = 0; i < picture.length; i += 2) {
      expect([picture[i + 1].x, picture[i + 1].y]).toEqual([picture[i].x - 0.5, picture[i].y - 0.5]);
    }
  });
});
