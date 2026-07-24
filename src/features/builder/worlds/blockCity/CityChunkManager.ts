/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BLOCK_CITY_WORLD_DEFINITION, CityChunkDefinition, CityChunkId, CityChunkCoordinate, globalCellToChunk, globalGridToWorld } from './blockCityRegistry';

export type ChunkActivityState = "ACTIVE" | "VISIBLE" | "DORMANT";

export interface ChunkStatus {
  chunkId: string;
  coordinate: CityChunkCoordinate;
  state: ChunkActivityState;
  activeCellsCount: number;
  totalCellsCount: number;
  distanceToTarget: number;
  bounds: {
    minCol: number;
    maxCol: number;
    minRow: number;
    maxRow: number;
  };
}

/**
 * CityChunkManager handles real-time chunk lifecycle, activity levels,
 * proximity checks, and integrity audits.
 */
export class CityChunkManager {
  private static instance: CityChunkManager | null = null;
  private activeCellsCache: Record<string, number> = {};
  private chunkWorldCentersCache: Record<string, { x: number; z: number }> = {};

  public static getInstance(): CityChunkManager {
    if (!this.instance) {
      this.instance = new CityChunkManager();
    }
    return this.instance;
  }

  /**
   * Helper to count active cells inside a chunk definition.
   */
  public countActiveCells(chunk: CityChunkDefinition): number {
    if (this.activeCellsCache[chunk.id] !== undefined) {
      return this.activeCellsCache[chunk.id];
    }
    let count = 0;
    for (let r = 0; r < chunk.rows; r++) {
      for (let c = 0; c < chunk.columns; c++) {
        if (chunk.activeCellMask[r][c]) {
          count++;
        }
      }
    }
    this.activeCellsCache[chunk.id] = count;
    return count;
  }

  private getChunkWorldCenter(chunk: CityChunkDefinition): { x: number; z: number } {
    if (!this.chunkWorldCentersCache[chunk.id]) {
      const worldDef = BLOCK_CITY_WORLD_DEFINITION;
      const chunkCenterCol = chunk.bounds.minGlobalColumn + (chunk.columns / 2);
      const chunkCenterRow = chunk.bounds.minGlobalRow + (chunk.rows / 2);
      this.chunkWorldCentersCache[chunk.id] = globalGridToWorld(
        chunkCenterCol,
        chunkCenterRow,
        worldDef.globalColumns,
        worldDef.globalRows
      );
    }
    return this.chunkWorldCentersCache[chunk.id];
  }

  /**
   * Resolves the activity state for each chunk in Block City.
   * Proximity is determined relative to the OrbitControls 3D target coordinates.
   */
  public resolveChunkStates(
    controlsTarget: { x: number; z: number } | null,
    cameraPosition: { x: number; y: number; z: number } | null,
    selectedBlockCoord: { x: number; y: number } | null,
    isFullViewActive: boolean,
    previewBlockCoord: { x: number; y: number } | null = null
  ): ChunkStatus[] {
    const worldDef = BLOCK_CITY_WORLD_DEFINITION;
    
    // Target position of focus in 3D (either camera controls target, selected block, or world center)
    const focusX = selectedBlockCoord 
      ? (selectedBlockCoord.x + 0.5 - worldDef.globalColumns / 2)
      : (controlsTarget ? controlsTarget.x : 0);
    const focusZ = selectedBlockCoord
      ? (selectedBlockCoord.y + 0.5 - worldDef.globalRows / 2)
      : (controlsTarget ? controlsTarget.z : 0);

    return worldDef.chunks.map((chunk) => {
      // Get the world space center of the chunk using cached value
      const chunkWorld = this.getChunkWorldCenter(chunk);

      // Distance from focus to chunk center
      const dx = chunkWorld.x - focusX;
      const dz = chunkWorld.z - focusZ;
      const distanceToTarget = Math.sqrt(dx * dx + dz * dz);

      // Resolve Chunk Activity levels:
      let state: ChunkActivityState = "VISIBLE";

      if (isFullViewActive) {
        // Under full view mode, we keep important core/central chunks fully ACTIVE
        state = (chunk.id === "chunk_1_0" || chunk.id === "chunk_1_1") ? "ACTIVE" : "VISIBLE";
      } else {
        // Proximity rules:
        // 1. Chunks that contain the direct focus or are within 12 units are ACTIVE
        // 2. Chunks between 12 and 24 units are VISIBLE
        // 3. Chunks beyond 24 units are DORMANT (demonstrates future scalability)
        if (distanceToTarget < 12.0) {
          state = "ACTIVE";
        } else if (distanceToTarget < 24.0) {
          state = "VISIBLE";
        } else {
          state = "DORMANT";
        }
      }

      // If user is operating on a block in this chunk, force it to be ACTIVE
      if (selectedBlockCoord) {
        const blockChunkCoord = globalCellToChunk(selectedBlockCoord.x, selectedBlockCoord.y);
        if (chunk.coordinate.chunkX === blockChunkCoord.chunkX && chunk.coordinate.chunkZ === blockChunkCoord.chunkZ) {
          state = "ACTIVE";
        }
      }

      // If there's an active ghost preview block or drag operation, force that chunk to be ACTIVE
      if (previewBlockCoord) {
        const previewChunkCoord = globalCellToChunk(previewBlockCoord.x, previewBlockCoord.y);
        if (chunk.coordinate.chunkX === previewChunkCoord.chunkX && chunk.coordinate.chunkZ === previewChunkCoord.chunkZ) {
          state = "ACTIVE";
        }
      }

      return {
        chunkId: chunk.id,
        coordinate: chunk.coordinate,
        state,
        activeCellsCount: this.countActiveCells(chunk),
        totalCellsCount: chunk.columns * chunk.rows,
        distanceToTarget,
        bounds: {
          minCol: chunk.bounds.minGlobalColumn,
          maxCol: chunk.bounds.maxGlobalColumn,
          minRow: chunk.bounds.minGlobalRow,
          maxRow: chunk.bounds.maxGlobalRow
        }
      };
    });
  }

  /**
   * Run the "CHUNK INTEGRITY" automated test audit suite.
   */
  public runChunkIntegrityAudit(): {
    passed: boolean;
    totalChunks: number;
    expectedChunks: number;
    totalActiveCells: number;
    chunkDetails: { id: string; activeCells: number; integrityPassed: boolean }[];
    errors: string[];
  } {
    const worldDef = BLOCK_CITY_WORLD_DEFINITION;
    const errors: string[] = [];
    let passed = true;

    // 1. Check total chunks count (expected 6 for 48x32 with 16x16 size)
    const expectedChunks = 6;
    const totalChunks = worldDef.chunks.length;
    if (totalChunks !== expectedChunks) {
      errors.push(`Expected ${expectedChunks} chunks, but found ${totalChunks}.`);
      passed = false;
    }

    // 2. Check active cells per chunk
    let totalActiveCells = 0;
    const chunkDetails = worldDef.chunks.map((chunk) => {
      const activeCount = this.countActiveCells(chunk);
      totalActiveCells += activeCount;
      const integrityPassed = activeCount > 0; // Each chunk must contain some buildable cells
      if (!integrityPassed) {
        errors.push(`Chunk ${chunk.id} has 0 buildable active cells.`);
        passed = false;
      }
      return {
        id: chunk.id,
        activeCells: activeCount,
        integrityPassed
      };
    });

    return {
      passed,
      totalChunks,
      expectedChunks,
      totalActiveCells,
      chunkDetails,
      errors
    };
  }
}
