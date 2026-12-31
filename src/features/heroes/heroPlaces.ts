/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dónde se pone un héroe para mirar sin estorbar: a un lado y más allá de lo que se construye,
 * dentro de la vista y por encima de los techos.
 */

import * as THREE from 'three';

/** Lo que llama la atención de un héroe, en la escena. */
export interface Sight { at: THREE.Vector3; radius: number }

/** Alto de lo más alto que hay cerca de un punto. */
export type GetTop = (x: number, z: number, reach: number) => number;

const over = (value: number, most: number) => Math.max(0, value - most);

/** Entre varios lugares elige el que mejor se ve y menos tapa. `turn` cambia de lado los empates. */
export function chooseSpot({ at, radius }: Sight, camera: THREE.Camera, getTop: GetTop, turn = 0): THREE.Vector3 {
  camera.updateMatrixWorld();
  const away = new THREE.Vector3(at.x - camera.position.x, 0, at.z - camera.position.z);
  if (away.lengthSq() < 1e-6) away.set(0, 0, -1);
  away.normalize();
  const right = new THREE.Vector3(-away.z, 0, away.x);
  const seen = at.clone().project(camera);
  let best = at.clone().setY(at.y + 6);
  let least = Infinity;
  for (const side of turn % 2 ? [-1, 1] : [1, -1]) for (const wide of [1, 0.6, 0.3]) for (const back of [1, 0.45, 0, -0.7]) for (const up of [2.5, 5, 8]) {
    const spot = at.clone().addScaledVector(right, side * (radius + 2.5 + 4.5 * wide)).addScaledVector(away, radius * 0.5 + 5 * back);
    spot.y = Math.max(getTop(spot.x, spot.z, 2.5) + 3.6, at.y + up);
    const { x, y, z } = spot.clone().project(camera);
    if (Math.abs(z) > 1) continue;
    const hidden = over(Math.abs(x), 0.74) * 8 + over(y, 0.5) * 8 + over(0.02 - y, 0) * 5;
    const covering = over(0.22 - Math.abs(x - seen.x), 0) * 3;
    const cost = hidden + covering + (1 - back) * 0.12 + (1 - wide) * 0.05 + Math.abs(up - 5) * 0.03 + (side === (turn % 2 ? -1 : 1) ? 0 : 0.02);
    if (cost < least) [best, least] = [spot, cost];
  }
  return best;
}

/**
 * Dónde enseña alguien de medio alto `half` que vive en `home`, visto desde `eye`. Si algo construido
 * lo taparía, se adelanta por la misma línea y se achica igual: en la pantalla queda en su lugar.
 * `size` 1 es en su pedestal.
 */
export function findStage(home: THREE.Vector3, eye: THREE.Vector3, half: number, getTop: GetTop): { at: THREE.Vector3; size: number } {
  const on = (s: number) => eye.clone().lerp(home, s);
  const isClear = (size: number) => {
    const stand = on(size);
    if (getTop(stand.x, stand.z, 3 * size) > stand.y - half * size * 0.7) return false;
    // Basta con que se vea de la mitad para arriba: abajo va la ventana
    for (let s = 0.08; s < size; s += 0.03) { const { x, y, z } = on(s); if (getTop(x, z, 4.5 * s) > y) return false; }
    return true;
  };
  for (let size = 1; size > 0.2; size -= 0.05) if (isClear(size)) return { at: on(size), size };
  return { at: on(0.2), size: 0.2 };
}

/** ¿Sigue a la vista y sin ponerse delante de lo que se construye? */
export function isWellPlaced(spot: THREE.Vector3, sight: Sight, camera: THREE.Camera): boolean {
  const { x, y, z } = spot.clone().project(camera);
  if (Math.abs(z) > 1 || Math.abs(x) > 0.95 || y > 0.9 || y < -0.4) return false;
  const near = spot.distanceTo(camera.position);
  return near > 8 && near > sight.at.distanceTo(camera.position) * 0.66;
}

/** Mapa de alturas del mundo: todo lo construido y lo que ya estaba, casilla por casilla. */
export class HeightMap {
  private readonly tops: Float32Array;

  constructor(private readonly columns: number, private readonly rows: number) {
    this.tops = new Float32Array(columns * rows);
  }

  /** `areas` en la escena: `x` es lo ancho e `y` lo profundo. */
  fill(areas: readonly { box: THREE.Box2; top: number }[]): void {
    const { columns, rows, tops } = this;
    tops.fill(0);
    areas.forEach(({ box, top }) => {
      const [x0, x1] = [box.min.x, box.max.x].map(x => THREE.MathUtils.clamp(Math.floor(x + columns / 2), 0, columns - 1));
      const [y0, y1] = [box.min.y, box.max.y].map(y => THREE.MathUtils.clamp(Math.floor(y + rows / 2), 0, rows - 1));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tops[y * columns + x] = Math.max(tops[y * columns + x], top);
    });
  }

  getTop: GetTop = (x, z, reach) => {
    const { columns, rows, tops } = this;
    let top = 0;
    const [column, row] = [Math.floor(x + columns / 2), Math.floor(z + rows / 2)];
    const steps = Math.ceil(reach);
    for (let y = Math.max(0, row - steps); y <= Math.min(rows - 1, row + steps); y++) {
      for (let c = Math.max(0, column - steps); c <= Math.min(columns - 1, column + steps); c++) top = Math.max(top, tops[y * columns + c]);
    }
    return top;
  };
}
