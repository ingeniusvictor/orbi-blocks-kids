/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BuildProject, BlockInstance } from '../../types';
import { migrateColorId } from '../../data/energyColorCatalog';
import { getBlockDefinitionById, SHORT_DOOR_ID } from '../../data/blockCatalog';
import { calculateSupportHeight, check3DCellOverlap, getPlacementProfile } from '../../features/builder/engine/builderEngine3D';
import { resolveBuildSurface, worldToGrid } from '../../features/builder/utils/buildSurface';

const DB_NAME = 'OrbiBlocksKidsDB';
const DB_VERSION = 1;
const STORE_NAME = 'projects';

/** Versión del esquema de los proyectos que crea y guarda el juego. */
export const CURRENT_SCHEMA_VERSION = 3;

// Memory fallback store in case IndexedDB is blocked (e.g. Incognito) or fails
const memoryStore: Record<string, BuildProject> = {};

/** Creaciones que solo viven en memoria: se pierden al cerrar el juego. */
const unsavedProjectIds = new Set<string>();

export function hasUnsavedProjects(): boolean {
  return unsavedProjectIds.size > 0;
}

/** Avisa cuando cambia `hasUnsavedProjects`; un guardado al salir del taller termina después de salir. */
export function onUnsavedChange(listener: () => void): () => void {
  unsavedListeners.add(listener);
  return () => { unsavedListeners.delete(listener); };
}
const unsavedListeners = new Set<() => void>();

function markUnsaved(projectId: string, unsaved: boolean) {
  if (unsavedProjectIds.has(projectId) === unsaved) return;
  if (unsaved) unsavedProjectIds.add(projectId);
  else unsavedProjectIds.delete(projectId);
  unsavedListeners.forEach((listener) => listener());
}

let lastReadFailed = false;

/** `true` si la última lista de creaciones puede estar incompleta porque no se pudo leer el dispositivo. */
export function didProjectReadFail(): boolean {
  return lastReadFailed;
}

function horizontalOverlap(blockA: BlockInstance, blockB: BlockInstance): boolean {
  const profileA = getPlacementProfile(blockA.blockDefinitionId, blockA.rotation, blockA.rotationX || 0, blockA.rotationY || 0);
  const wA = profileA.dimensions.w;
  const dA = profileA.dimensions.d;

  const profileB = getPlacementProfile(blockB.blockDefinitionId, blockB.rotation, blockB.rotationX || 0, blockB.rotationY || 0);
  const wB = profileB.dimensions.w;
  const dB = profileB.dimensions.d;

  return (
    blockA.x < blockB.x + wB &&
    blockB.x < blockA.x + wA &&
    blockA.y < blockB.y + dB &&
    blockB.y < blockA.y + dA
  );
}

function getLegacyPlateHeight(plate: BlockInstance, originalBlocks: BlockInstance[]): number {
  for (const b of originalBlocks) {
    if (b.instanceId === plate.instanceId) continue;
    if (horizontalOverlap(plate, b)) {
      if (Math.abs(b.z - (plate.z + 0.25)) < 0.01) {
        return 0.25;
      }
      if (Math.abs(b.z - (plate.z + 0.3)) < 0.01) {
        return 0.3;
      }
    }
  }
  return 0.3; // Default fallback
}

function getLegacyHeight(block: BlockInstance, originalBlocks: BlockInstance[]): number {
  const blockId = block.blockDefinitionId;
  if (blockId === 'orbi_placa_1x2' || blockId === 'orbi_placa_1x4' || blockId === 'orbi_placa_2x2') {
    return getLegacyPlateHeight(block, originalBlocks);
  }
  const profile = getPlacementProfile(blockId, block.rotation, block.rotationX || 0, block.rotationY || 0);
  return profile.dimensions.h;
}

function getNewHeight(block: BlockInstance): number {
  const profile = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0);
  return profile.dimensions.h;
}

/**
 * La puerta `HABITAT-01` pasó de uno a tres pisos. Con sitio libre crece donde está; si otra
 * pieza ocupa ese espacio, se queda con la medida antigua y la creación se ve igual que antes.
 * No depende de `schemaVersion`: el taller no deja poner nada dentro de una puerta nueva.
 */
function keepShortDoors(project: BuildProject): BuildProject {
  const profileOf = (b: BlockInstance) =>
    getPlacementProfile(b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0);
  const isCrowded = (door: BlockInstance) => project.blocks.some(other =>
    other.instanceId !== door.instanceId
    && check3DCellOverlap(profileOf(door), door.x, door.y, door.z || 0, profileOf(other), other.x, other.y, other.z || 0)
  );
  const crowded = new Set(project.blocks.filter(b => b.blockDefinitionId === 'HABITAT-01' && isCrowded(b)));
  if (crowded.size === 0) return project;
  return { ...project, blocks: project.blocks.map(b => (crowded.has(b) ? { ...b, blockDefinitionId: SHORT_DOOR_ID } : b)) };
}

export function migrateProject(original: BuildProject): BuildProject {
  if (!original) return original;
  const project = keepShortDoors(original);
  let migrated = false;

  let tableProfile = project.tableProfile;
  let columns = project.columns;
  let rows = project.rows;
  let worldId = project.worldId;

  // Map legacy standard profile to expanded
  if (!tableProfile) {
    tableProfile = 'expanded';
    columns = 24;
    rows = 16;
    worldId = project.scenarioId || 'mesa-classic';
    migrated = true;
  } else if (tableProfile === 'standard') {
    tableProfile = 'expanded';
    columns = 24;
    rows = 16;
    worldId = project.worldId || project.scenarioId || 'mesa-classic';
    migrated = true;
  }

  if (!columns || !rows) {
    const surface = resolveBuildSurface({ worldId, tableProfile });
    columns = surface.columns;
    rows = surface.rows;
    migrated = true;
  }

  const originalBlocks = [...project.blocks];
  let heightsChanged = false;
  
  let blocksTemp = project.blocks.map(block => {
    let blockId = block.blockDefinitionId;
    let colorId = migrateColorId(block.colorId);
    let changed = false;

    if (blockId === 'orbi_placa_1x2') {
      blockId = 'core-half-1x2';
      heightsChanged = true;
      changed = true;
    } else if (blockId === 'orbi_placa_1x4') {
      blockId = 'core-half-1x4';
      heightsChanged = true;
      changed = true;
    } else if (blockId === 'orbi_placa_2x2') {
      blockId = 'core-half-2x2';
      heightsChanged = true;
      changed = true;
    } else if (blockId === 'curva_l_2x2' || blockId === 'orbi_curva_l_2x2') {
      blockId = 'EDU-N09';
      changed = true;
    }

    if (colorId !== block.colorId) {
      changed = true;
    }

    if (changed) {
      migrated = true;
      return { ...block, blockDefinitionId: blockId, colorId };
    }
    return block;
  });

  // Defensive v0.3.3a1 coordinate migration
  // Las mesas canónicas (`tableSizeVersion`) son posteriores a ese formato: en ellas una
  // coordenada fraccionaria es un encastre legítimo (árbol, techo, giro de 45°) y nunca
  // debe recentrarse, porque eso desarma la construcción del niño.
  const usesLegacyCoordinates = project.schemaVersion < 3 && !project.tableSizeVersion;
  let blocksNeedMigration = false;
  for (const b of blocksTemp) {
    if (b.x < 0 || b.y < 0 || b.x >= columns || b.y >= rows || b.x % 1 !== 0 || b.y % 1 !== 0) {
      blocksNeedMigration = true;
      break;
    }
  }

  if (usesLegacyCoordinates && blocksNeedMigration) {
    const surface = resolveBuildSurface({ worldId, tableProfile });
    let migratedBlocks = blocksTemp.map(block => {
      let newX = block.x;
      let newY = block.y;
      // If the coordinate is in world-space (e.g. fractional or negative or off-center), convert it
      if (block.x < 0 || block.y < 0 || block.x % 1 !== 0 || block.y % 1 !== 0) {
        const gridPos = worldToGrid(block.x, block.y, surface);
        newX = gridPos.column;
        newY = gridPos.row;
      }
      newX = Math.max(0, Math.min(newX, surface.columns - 1));
      newY = Math.max(0, Math.min(newY, surface.rows - 1));
      return { ...block, x: newX, y: newY };
    });

    // Recentrar el conjunto
    let minGridX = Infinity;
    let maxGridX = -Infinity;
    let minGridY = Infinity;
    let maxGridY = -Infinity;
    migratedBlocks.forEach(b => {
      if (b.x < minGridX) minGridX = b.x;
      if (b.x > maxGridX) maxGridX = b.x;
      if (b.y < minGridY) minGridY = b.y;
      if (b.y > maxGridY) maxGridY = b.y;
    });

    if (minGridX !== Infinity) {
      const groupWidth = maxGridX - minGridX + 1;
      const groupDepth = maxGridY - minGridY + 1;
      const targetMinX = Math.floor((surface.columns - groupWidth) / 2);
      const targetMinY = Math.floor((surface.rows - groupDepth) / 2);
      const shiftX = targetMinX - minGridX;
      const shiftY = targetMinY - minGridY;

      migratedBlocks = migratedBlocks.map(b => ({
        ...b,
        x: Math.max(0, Math.min(b.x + shiftX, surface.columns - 1)),
        y: Math.max(0, Math.min(b.y + shiftY, surface.rows - 1))
      }));
    }
    blocksTemp = migratedBlocks;
    migrated = true;
  }

  // Las alturas solo se recalculan si cambió el formato o el alto de alguna pieza.
  if (usesLegacyCoordinates || heightsChanged) {
    // Sort blocks by original z coordinate ascending to do bottom-up height recalculation
    const sorted = [...blocksTemp].sort((a, b) => {
      const origA = originalBlocks.find(ob => ob.instanceId === a.instanceId)!;
      const origB = originalBlocks.find(ob => ob.instanceId === b.instanceId)!;
      return (origA.z || 0) - (origB.z || 0);
    });
    
    const placed: typeof blocksTemp = [];
    
    for (const block of sorted) {
      const origBlock = originalBlocks.find(ob => ob.instanceId === block.instanceId);
      let newZ = origBlock ? (origBlock.z || 0) : 0;

      if (origBlock && origBlock.z > 0) {
        let maxNewTop = 0;
        let hasSupport = false;

        for (const processed of placed) {
          const origProcessed = originalBlocks.find(ob => ob.instanceId === processed.instanceId);
          if (origProcessed && horizontalOverlap(origBlock, origProcessed)) {
            const legacyH = getLegacyHeight(origProcessed, originalBlocks);
            // Only count if processed block was underneath the current block originally
            if (origProcessed.z + legacyH <= origBlock.z + 0.01) {
              const newTop = processed.z + getNewHeight(processed);
              if (newTop > maxNewTop) {
                maxNewTop = newTop;
              }
              hasSupport = true;
            }
          }
        }

        if (hasSupport) {
          newZ = maxNewTop;
        }
      }

      placed.push({
        ...block,
        z: newZ,
        zIndex: Math.round(newZ * 10)
      });
    }
    blocksTemp = placed;
  }

  // Ensure functionalState is initialized for universal pieces
  blocksTemp = blocksTemp.map(block => {
    const def = getBlockDefinitionById(block.blockDefinitionId);
    if (def?.universalSpec && !block.functionalState) {
      migrated = true;
      const jointVals: Record<string, number> = {};
      if (def.universalSpec.joints) {
        def.universalSpec.joints.forEach((j: any) => {
          jointVals[j.id] = j.defaultValue;
        });
      }
      return {
        ...block,
        functionalState: {
          pieceInstanceId: block.instanceId,
          jointValues: jointVals,
          interactionVersion: 1
        },
        jointValues: jointVals
      };
    }
    return block;
  });

  if (project.schemaVersion < 3 || migrated) {
    return {
      ...project,
      blocks: blocksTemp,
      tableProfile: tableProfile as any,
      columns,
      rows,
      worldId,
      schemaVersion: 3,
      updatedAt: Date.now()
    };
  }

  return project;
}

function isIndexedDBSupported(): boolean {
  try {
    return 'indexedDB' in window && window.indexedDB !== null;
  } catch {
    return false;
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBSupported()) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(request.error || new Error('Failed to open database'));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'projectId' });
      }
    };
  });
}

/**
 * Escribe y espera a que el navegador confirme la transacción completa. Que la petición
 * termine bien no basta: sin espacio, el fallo llega después, al cerrar la transacción.
 */
async function writeToDisk(write: (store: IDBObjectStore) => void): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('Transaction aborted'));
      write(transaction.objectStore(STORE_NAME));
    });
  } finally {
    db.close();
  }
}

/**
 * Guarda una creación. Devuelve `false` si no quedó en el dispositivo: sigue disponible
 * en memoria mientras el juego esté abierto, y hay que decirlo.
 */
export async function saveProject(project: BuildProject): Promise<boolean> {
  const migrated = migrateProject(project);
  // Update timestamp
  migrated.updatedAt = Date.now();
  
  // Save to memory cache regardless
  memoryStore[migrated.projectId] = migrated;

  try {
    await writeToDisk((store) => store.put(migrated));
    markUnsaved(migrated.projectId, false);
    return true;
  } catch (error) {
    console.warn('IndexedDB failed, project saved in memory instead:', error);
    markUnsaved(migrated.projectId, true);
    return false;
  }
}

/** Reintenta las creaciones que quedaron solo en memoria. `true` si ya no queda ninguna. */
export async function retryUnsavedProjects(): Promise<boolean> {
  for (const projectId of [...unsavedProjectIds]) {
    const project = memoryStore[projectId];
    if (!project) {
      markUnsaved(projectId, false);
      continue;
    }
    try {
      await writeToDisk((store) => store.put(project));
      markUnsaved(projectId, false);
    } catch {
      return false;
    }
  }
  return true;
}

export async function getProjects(): Promise<BuildProject[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        lastReadFailed = false;
        const dbProjects = (request.result as BuildProject[]).map(migrateProject);
        // Sort by updatedAt descending
        dbProjects.sort((a, b) => b.updatedAt - a.updatedAt);
        
        // Merge with memory projects
        const allProjectsMap: Record<string, BuildProject> = {};
        Object.keys(memoryStore).forEach(k => {
          allProjectsMap[k] = migrateProject(memoryStore[k]);
        });
        dbProjects.forEach(p => {
          if (!allProjectsMap[p.projectId] || allProjectsMap[p.projectId].updatedAt < p.updatedAt) {
            allProjectsMap[p.projectId] = p;
          }
        });

        const mergedList = Object.values(allProjectsMap);
        mergedList.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(mergedList);
      };

      request.onerror = () => {
        lastReadFailed = true;
        // Fallback to memory
        const list = Object.values(memoryStore).map(migrateProject);
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(list);
      };
    });
  } catch (error) {
    console.warn('IndexedDB failed, loaded projects from memory instead:', error);
    lastReadFailed = isIndexedDBSupported();
    const list = Object.values(memoryStore).map(migrateProject);
    list.sort((a, b) => b.updatedAt - a.updatedAt);
    return list;
  }
}

export async function getProject(projectId: string): Promise<BuildProject | null> {
  // Check memory store first
  if (memoryStore[projectId]) {
    return migrateProject(memoryStore[projectId]);
  }

  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(projectId);

      request.onsuccess = () => {
        const project = request.result ? migrateProject(request.result) : null;
        if (project) {
          memoryStore[projectId] = project; // cache it
        }
        resolve(project);
      };
      request.onerror = () => {
        resolve(null);
      };
    });
  } catch (error) {
    return null;
  }
}

/** Devuelve `false` si la creación sigue en el dispositivo. */
export async function deleteProject(projectId: string): Promise<boolean> {
  return eraseFromDisk([projectId], (store) => store.delete(projectId));
}

/** Devuelve `false` si las creaciones siguen en el dispositivo. */
export async function clearAllProjects(): Promise<boolean> {
  return eraseFromDisk(Object.keys(memoryStore), (store) => store.clear());
}

async function eraseFromDisk(projectIds: string[], erase: (store: IDBObjectStore) => void): Promise<boolean> {
  try {
    // Sin IndexedDB nunca hubo nada en disco: basta con olvidar la copia en memoria
    if (isIndexedDBSupported()) await writeToDisk(erase);
  } catch (error) {
    console.warn('IndexedDB delete failed:', error);
    // Lo que nunca llegó al disco sí se puede borrar del todo
    if (!projectIds.length || !projectIds.every((id) => unsavedProjectIds.has(id))) return false;
  }
  projectIds.forEach((id) => {
    delete memoryStore[id];
    markUnsaved(id, false);
  });
  return true;
}
