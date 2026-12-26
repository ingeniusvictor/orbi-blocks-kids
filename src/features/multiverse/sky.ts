/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { createRandom } from './brickKit';

/** Bóveda con degradado del horizonte hacia arriba y, en el espacio, también hacia abajo. */
export function createSkyDome(top: string, horizon: string, radius: number, bottom = horizon): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(radius, 24, 48);
  const height = geometry.getAttribute('position');
  const [middle, high, low, mixed] = [horizon, top, bottom, horizon].map(color => new THREE.Color(color));
  const colors = new Float32Array(height.count * 3);
  for (let i = 0; i < height.count; i++) {
    const up = height.getY(i) / radius;
    mixed.copy(middle).lerp(up > 0 ? high : low, Math.pow(Math.min(1, Math.abs(up)), 0.65)).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false
  }));
  dome.renderOrder = -1;
  dome.raycast = () => {};
  return dome;
}

/** Estrellas quietas: nada parpadea. */
export function createStars(count: number, radius: number, size: number): THREE.Points {
  const random = createRandom(7);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tones = ['#ffffff', '#fff1b8', '#bfe3ff', '#ffd1f3'].map(tone => new THREE.Color(tone));
  for (let i = 0; i < count; i++) {
    const turn = random() * Math.PI * 2;
    const up = random() * 1.5 - 0.5;
    const flat = Math.sqrt(Math.max(0, 1 - up * up));
    positions.set([Math.cos(turn) * flat * radius, up * radius, Math.sin(turn) * flat * radius], i * 3);
    tones[Math.floor(random() * tones.length)].toArray(colors, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  stars.renderOrder = -1;
  stars.raycast = () => {};
  return stars;
}

export function disposeDrawing(object: THREE.Object3D): void {
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh || child instanceof THREE.Points)) return;
    child.geometry.dispose();
    (Array.isArray(child.material) ? child.material : [child.material]).forEach(material => material.dispose());
  });
}
