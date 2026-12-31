/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Que lo que se construye juntos se vea entero, entre la ventana de quien enseña y los botones. La
 * cámara se acomoda sola únicamente si hace falta, y sin cambiar hacia dónde se estaba mirando.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';

export interface GuideViewport {
  width: number;
  height: number;
  /** Alto que ocupan, arriba, los botones y la ventana de la guía. */
  top: number;
  /** Alto de los botones de abajo. */
  bottom: number;
}

const NEAREST = 13;
const FARTHEST = 30;
/** Lo que siempre queda a la vista alrededor, para trabajar con el dedo. */
const ROOM = 1.5;
/** La flecha que baja hacia el lugar que brilla. */
const ARROW = 2.4;

export function getGuideBox(pieces: readonly BlockInstance[], columns: number, rows: number): THREE.Box3 {
  const box = new THREE.Box3();
  pieces.forEach(piece => {
    const { w, d, h } = getPlacementProfile(piece.blockDefinitionId, piece.rotation, 0, 0).dimensions;
    const [x, y, z] = [piece.x - columns / 2, piece.z || 0, piece.y - rows / 2];
    box.expandByPoint(new THREE.Vector3(x - ROOM, y, z - ROOM)).expandByPoint(new THREE.Vector3(x + w + ROOM, y + h + ARROW, z + d + ROOM));
  });
  return box;
}

const getCorners = ({ min, max }: THREE.Box3) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z));

function look(box: THREE.Box3, camera: THREE.Camera): THREE.Box3 {
  return new THREE.Box3().setFromPoints(getCorners(box).map(corner => corner.project(camera)));
}

const getLimits = ({ height, top, bottom }: GuideViewport) => ({ high: 1 - 2 * top / height, low: -1 + 2 * bottom / height });

/** ¿Se ve bien desde aquí? */
export function isInView(box: THREE.Box3, camera: THREE.Camera, viewport: GuideViewport): boolean {
  const seen = look(box, camera);
  const { high, low } = getLimits(viewport);
  return seen.max.z < 1 && seen.min.x > -0.97 && seen.max.x < 0.97 && seen.max.y < high + 0.03 && seen.min.y > low - 0.12;
}

export function getGuideView(box: THREE.Box3, from: { position: THREE.Vector3; target: THREE.Vector3 }, viewport: GuideViewport, fov: number): { position: THREE.Vector3; target: THREE.Vector3 } {
  const camera = new THREE.PerspectiveCamera(fov, viewport.width / viewport.height, 0.3, 1000);
  const now = from.position.clone().sub(from.target);
  const [flat, length] = [Math.hypot(now.x, now.z), now.length() || 1];
  const elevation = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(now.y / length, 0, 1)), 0.55, 0.95);
  const ahead = flat > 0.01 ? { x: now.x / flat, z: now.z / flat } : { x: 0, z: 1 };
  const direction = new THREE.Vector3(ahead.x * Math.cos(elevation), Math.sin(elevation), ahead.z * Math.cos(elevation));
  const target = box.getCenter(new THREE.Vector3()).setY(0);
  const { high, low } = getLimits(viewport);
  const halfView = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  let distance = THREE.MathUtils.clamp(length, NEAREST, FARTHEST);
  for (let i = 0; i < 30; i++) {
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const seen = look(box, camera);
    const aside = (seen.min.x + seen.max.x) / 2 * halfView * camera.aspect * distance;
    const forward = ((high + low) / 2 - (seen.min.y + seen.max.y) / 2) * halfView * distance / Math.sin(elevation);
    // A la derecha de la pantalla y hacia quien mira, sobre el suelo
    target.x += ahead.z * aside + ahead.x * forward;
    target.z += -ahead.x * aside + ahead.z * forward;
    const needed = distance * Math.max((seen.max.x - seen.min.x) / 1.8, (seen.max.y - seen.min.y) / Math.max(0.3, high - low));
    distance = THREE.MathUtils.clamp(needed, NEAREST, FARTHEST);
  }
  return { position: target.clone().addScaledVector(direction, distance), target };
}
