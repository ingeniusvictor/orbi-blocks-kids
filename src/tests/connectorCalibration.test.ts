/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { OrbiConnectorSpec } from '../features/builder/specs/orbiConnectorSpec';
import { CALIBRATION_BLOCKS, CALIBRATION_PREVIEW } from '../features/builder/specs/calibrationCases';
import { getBlockDefinitionById } from '../data/blockCatalog';

describe('ORBI BLOCKS KIDS - Connector Geometry Calibration Test Suite (v0.2.2a3)', () => {

  // 1. Validar valores de la especificación OrbiConnectorSpec
  it('should have a valid, calibrated OrbiConnectorSpec defining core digital canon parameters', () => {
    // Verificar dimensiones básicas
    expect(OrbiConnectorSpec.boardConnectorDiameter).toBeGreaterThan(0);
    expect(OrbiConnectorSpec.boardConnectorHeight).toBeGreaterThan(0);
    expect(OrbiConnectorSpec.topConnectorDiameter).toBeGreaterThan(0);
    expect(OrbiConnectorSpec.topConnectorHeight).toBeGreaterThan(0);
  });

  // 2. Validar que la holgura (Clearance) es segura y uniforme
  it('should guarantee a child-friendly, tight-fitting logical clearance between sockets and studs', () => {
    // El socket debe albergar de forma holgada pero justa al botón
    expect(OrbiConnectorSpec.socketInnerDiameter).toBeGreaterThan(OrbiConnectorSpec.boardConnectorDiameter);
    expect(OrbiConnectorSpec.socketInnerDiameter).toBeGreaterThan(OrbiConnectorSpec.topConnectorDiameter);

    const boardClearance = OrbiConnectorSpec.socketInnerDiameter - OrbiConnectorSpec.boardConnectorDiameter;
    const blockClearance = OrbiConnectorSpec.socketInnerDiameter - OrbiConnectorSpec.topConnectorDiameter;

    // Verificar que las holguras estén calibradas entre 0.01 y 0.09 unidades lógicas (ajuste óptimo sin clipping)
    expect(boardClearance).toBeGreaterThanOrEqual(0.01);
    expect(boardClearance).toBeLessThanOrEqual(0.09);

    expect(blockClearance).toBeGreaterThanOrEqual(0.01);
    expect(blockClearance).toBeLessThanOrEqual(0.09);
  });

  // 3. Validar profundidades de inserción visual para evitar flotación o hundimiento
  it('should verify insertion depth offsets are within valid mathematical bounds', () => {
    // La inserción de la pieza en el tablero no debe superar el alto del botón del tablero
    expect(OrbiConnectorSpec.visualInsertionDepthBoardToPiece).toBeGreaterThan(0);
    expect(OrbiConnectorSpec.visualInsertionDepthBoardToPiece).toBeLessThan(OrbiConnectorSpec.boardConnectorHeight);

    // La inserción de pieza a pieza no debe superar el alto del botón de la pieza
    expect(OrbiConnectorSpec.visualInsertionDepthPieceToPiece).toBeGreaterThan(0);
    expect(OrbiConnectorSpec.visualInsertionDepthPieceToPiece).toBeLessThan(OrbiConnectorSpec.topConnectorHeight);
  });

  // 4. Validar integridad de las piezas de calibración estáticas (bento de prueba)
  it('should have a fully structured set of static calibration blocks spanning 1x1, 1x2, and 2x2', () => {
    expect(CALIBRATION_BLOCKS.length).toBeGreaterThanOrEqual(5);

    // Deben existir bloques representativos de todas las categorías claves en la mesa
    const blockIds = CALIBRATION_BLOCKS.map(b => b.blockDefinitionId);
    expect(blockIds).toContain('block_1x1');
    expect(blockIds).toContain('block_1x2');
    expect(blockIds).toContain('block_2x2');

    // Verificar que todas las definiciones de bloques carguen correctamente del catálogo
    CALIBRATION_BLOCKS.forEach(instance => {
      const def = getBlockDefinitionById(instance.blockDefinitionId);
      expect(def).toBeDefined();
      expect(def.id).toBe(instance.blockDefinitionId);
    });
  });

  // 5. Validar integridad de la pieza preview fantasma en el set de calibración
  it('should correctly configure the static ghost preview block for comparison', () => {
    expect(CALIBRATION_PREVIEW).toBeDefined();
    expect(CALIBRATION_PREVIEW.blockDefinitionId).toBe('block_2x2');
    expect(CALIBRATION_PREVIEW.colorId).toBe('gaia');
    
    // Verificar que esté en la posición de comparación designada (columna X=6, fila Y=4)
    expect(CALIBRATION_PREVIEW.x).toBe(6);
    expect(CALIBRATION_PREVIEW.y).toBe(4);
  });

});
