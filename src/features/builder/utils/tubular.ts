/**
 * Canonical connections generator for ORBI FLOW connected tubular chain pieces.
 * Maps the physical/visual connections between individual nodes in a tubular piece.
 */
export function getTubularConnections(
  blockId: string | undefined,
  cells: Array<{ x: number; z: number }>
): Array<[number, number]> {
  // Explicit mapping for standard T-junction and open 4P pieces to prevent unwanted connections
  if (blockId === 'EDU-N06') {
    return [
      [0, 1], // (0,0) to (1,0)
      [1, 2], // (1,0) to (2,0)
      [1, 3]  // (1,0) to (1,1)
    ];
  }

  if (blockId === 'EDU-N09' || blockId === 'EDU-N13' || blockId === 'EDU-N14') {
    return [
      [0, 1],
      [1, 2],
      [2, 3]
    ];
  }

  // Check if cells form a sequential path (each cell is adjacent or diagonal to the next)
  let isSequential = true;
  for (let i = 0; i < cells.length - 1; i++) {
    const dx = Math.abs(cells[i].x - cells[i + 1].x);
    const dz = Math.abs(cells[i].z - cells[i + 1].z);
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 1.5) {
      isSequential = false;
      break;
    }
  }

  if (isSequential && cells.length > 1) {
    const connections: Array<[number, number]> = [];
    for (let i = 0; i < cells.length - 1; i++) {
      connections.push([i, i + 1]);
    }
    return connections;
  }

  // Fallback: connect any pairs that are within adjacent or diagonal reach (dist <= 1.45)
  const connections: Array<[number, number]> = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const dx = Math.abs(cells[i].x - cells[j].x);
      const dz = Math.abs(cells[i].z - cells[j].z);
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > 0.1 && dist <= 1.45) {
        connections.push([i, j]);
      }
    }
  }
  return connections;
}
