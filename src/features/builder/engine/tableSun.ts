/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El sol del taller: siempre viene del mismo lado y su sombra cubre la mesa entera, de la
 * clásica a la ciudad. Una pieza sin sombra parece flotar.
 */

import * as THREE from 'three';

/** De dónde viene la luz. No cambia con la mesa ni con la cámara. */
export const SUN_DIRECTION = new THREE.Vector3(8, 15, 6).normalize();
/** Altura hasta la que una construcción recibe sombra completa en el borde de la mesa. */
const SHADED_HEIGHT = 6;
/** Altura máxima de lo que puede dar sombra. */
const TALLEST = 40;
/** Separación en unidades de la escena para que una superficie no se sombree a sí misma. */
const DEPTH_MARGIN = 0.006;

export function fitSunToTable(sun: THREE.DirectionalLight, columns: number, rows: number): void {
  const distance = Math.hypot(columns, rows) / 2 + TALLEST;
  sun.position.copy(SUN_DIRECTION).multiplyScalar(distance);
  sun.target.position.set(0, 0, 0);
  sun.target.updateMatrixWorld();
  sun.updateMatrixWorld();

  const view = new THREE.Matrix4().lookAt(sun.position, sun.target.position, sun.shadow.camera.up).setPosition(sun.position).invert();
  const seen = new THREE.Box3();
  for (const x of [-columns / 2, columns / 2]) for (const z of [-rows / 2, rows / 2]) for (const y of [-1, SHADED_HEIGHT]) {
    seen.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(view));
  }
  const { camera } = sun.shadow;
  camera.left = seen.min.x;
  camera.right = seen.max.x;
  camera.bottom = seen.min.y;
  camera.top = seen.max.y;
  camera.near = 0.5;
  camera.far = -seen.min.z + 1;
  camera.updateProjectionMatrix();
  sun.shadow.bias = -DEPTH_MARGIN / (camera.far - camera.near);
}
