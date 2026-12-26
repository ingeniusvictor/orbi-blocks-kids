import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BLOCKS, getBlockDefinitionById, SHORT_DOOR_ID } from '../data/blockCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { calculateSupportHeight, getBlock3DDimensions } from '../features/builder/engine/builderEngine3D';
import { getOrbiConnectorMapForBlock } from '../features/builder/engine/physicalValidator';
import { migrateProject } from '../shared/persistence/indexedDb';
import { BlockInstance, BuildProject } from '../types';

const DOOR = 'HABITAT-01';
const CAB = 'motion-06-train-cab-2x2';

const piece = (instanceId: string, blockDefinitionId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId, blockDefinitionId, x, y, z, rotation, colorId: 'magne'
}) as BlockInstance;

const project = (blocks: BlockInstance[], schemaVersion = 3): BuildProject => ({
  projectId: 'p', title: 'Casa', backgroundId: 'mesa_clara', scenarioId: 'mesa-classic', blocks,
  createdAt: 1, updatedAt: 1, schemaVersion, tableProfile: 'canonical-large', tableSizeVersion: 1, columns: 32, rows: 24
}) as BuildProject;

const draw = (id: string) => {
  const def = getBlockDefinitionById(id);
  return createPhysicalVisualMesh(def, getBlock3DDimensions(id), new THREE.MeshStandardMaterial(), 0x888888, false, 0, { id: 'magne', hex: '#888888' } as any);
};
const places = (p: BuildProject) => p.blocks.map(b => [b.instanceId, b.x, b.y, b.z, b.rotation]);
const doorIds = (p: BuildProject) => p.blocks.filter(b => b.blockDefinitionId.startsWith(DOOR)).map(b => b.blockDefinitionId);

describe('Cabina ORBI 2x2', () => {
  it('se dibuja como un cuerpo de 2x2x2, no como una puerta', () => {
    const drawing = draw(CAB);
    const size = new THREE.Box3().setFromObject(drawing).getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(1.9);
    expect(size.x).toBeLessThan(2.15);
    expect(size.z).toBeGreaterThan(1.9);
    expect(size.z).toBeLessThan(2.15);
    // De arriba abajo mide lo mismo que cualquier pieza de dos pisos
    const tall = new THREE.Box3().setFromObject(draw('block_alto_1x1')).getSize(new THREE.Vector3());
    expect(size.y).toBeCloseTo(tall.y, 2);
    let hinged = 0;
    drawing.traverse(o => { if (o.userData.isDoorLeaf) hinged++; });
    expect(hinged).toBe(0);
  });

  it('tiene cuatro ventanas y conserva su medida, su nombre interno y sus conectores', () => {
    let glass = 0;
    draw(CAB).traverse(o => {
      if (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent) glass++;
    });
    expect(glass).toBe(4);
    expect(getBlockDefinitionById(CAB).id).toBe(CAB);
    expect(getBlockDefinitionById(CAB).dimensions).toEqual({ width: 2, depth: 2, height: 2 });
    const map = getOrbiConnectorMapForBlock(CAB);
    expect([map.topStuds.length, map.bottomSockets.length]).toEqual([4, 4]);
  });
});

describe('Puerta HABITAT-01', () => {
  it('ocupa los tres pisos con los que se dibuja', () => {
    expect(getBlockDefinitionById(DOOR).dimensions).toEqual({ width: 2, depth: 1, height: 3 });
    expect(getOrbiConnectorMapForBlock(DOOR).topStuds.every(s => s.localOffset[2] === 3)).toBe(true);
  });

  it('lo que se pone encima queda sobre el dintel, y sobre la puerta antigua, donde siempre', () => {
    const on = (door: string) => calculateSupportHeight('n', 'block_1x2', 5, 5, 0, [piece('d', door, 5, 5)]);
    expect([on(DOOR), on(SHORT_DOOR_ID)]).toEqual([3, 1]);
  });

  it('la medida antigua no aparece en la bandeja', () => {
    expect(BLOCKS.some(b => b.id === SHORT_DOOR_ID)).toBe(false);
    expect(getBlockDefinitionById(SHORT_DOOR_ID).dimensions).toEqual({ width: 2, depth: 1, height: 1 });
  });
});

describe('Creaciones guardadas con la puerta antigua', () => {
  it('con sitio libre, la puerta crece sin moverse', () => {
    const saved = project([piece('d', DOOR, 5, 5), piece('a', 'block_2x2', 7, 5), piece('b', 'block_2x2', 5, 5, 3)]);
    expect(migrateProject(saved)).toMatchObject({ blocks: saved.blocks.map(b => ({ instanceId: b.instanceId, blockDefinitionId: b.blockDefinitionId })) });
    expect(places(migrateProject(saved))).toEqual(places(saved));
  });

  it.each([1, 2, 3])('con algo apoyado encima, nada se mueve ni se pierde (esquema %i)', (schemaVersion) => {
    const saved = project([piece('d', DOOR, 5, 5), piece('techo', 'block_2x2', 5, 5, 1), piece('arbol', 'NATURE-01', 5, 5, 2)], schemaVersion);
    const loaded = migrateProject(saved);
    expect(places(loaded)).toEqual(places(saved));
    expect(doorIds(loaded)).toEqual([SHORT_DOOR_ID]);
    expect(migrateProject(loaded).blocks).toEqual(loaded.blocks);
  });

  it('decide puerta por puerta y respeta los giros', () => {
    // Girada a 90° ocupa 1x2: la pieza de la casilla (5, 6) está encima; la de (6, 5), solo al lado
    const crowded = project([piece('d', DOOR, 5, 5, 0, 90), piece('e', DOOR, 12, 12), piece('a', 'block_1x1', 5, 6, 1)]);
    expect(doorIds(migrateProject(crowded))).toEqual([SHORT_DOOR_ID, DOOR]);
    const free = project([piece('d', DOOR, 5, 5, 0, 90), piece('a', 'block_1x1', 6, 5, 1)]);
    expect(doorIds(migrateProject(free))).toEqual([DOOR]);
  });

  it('no cambia el proyecto original', () => {
    const saved = project([piece('d', DOOR, 5, 5), piece('a', 'block_2x2', 5, 5, 1)]);
    const copy = JSON.parse(JSON.stringify(saved));
    migrateProject(saved);
    expect(saved).toEqual(copy);
  });
});
