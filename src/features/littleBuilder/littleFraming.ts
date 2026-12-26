/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { getPlacementProfile, getTableFootprint } from '../builder/engine/builderEngine3D';
import { isWholeWorld } from '../wholeWorld/wholeWorld';

/** Zona central que siempre se ve: con ella una pieza 2x2 mide unos 48 px en un móvil. */
const CENTRAL_COLUMNS = 16;
const CENTRAL_ROWS = 10;
/** En un mundo entero se puede construir muy lejos: más que esto no se abre la vista. */
const WIDEST = { x: 40, z: 30 };
/** Franjas de pantalla con botones, que no deben tapar lo construido. */
const TOP_BUTTONS_PX = 48;
const BOTTOM_BUTTONS_PX = 104;

export interface LittleFramingContext {
  worldId: string;
  columns: number;
  rows: number;
  viewportWidth: number;
  viewportHeight: number;
  fov: number;
  blocks: BlockInstance[];
}

/** Caja que hay que ver, en unidades de escena: el centro de la mesa y todo lo construido. */
export function getLittleFocusBox({ worldId, columns, rows, blocks }: Pick<LittleFramingContext, 'worldId' | 'columns' | 'rows' | 'blocks'>): THREE.Box3 {
  const { worldBounds: table, center } = getTableFootprint(worldId, columns, rows);
  const box = new THREE.Box3(
    new THREE.Vector3(Math.max(table.minX, center.x - CENTRAL_COLUMNS / 2), 0, Math.max(table.minDepth, center.depth - CENTRAL_ROWS / 2)),
    new THREE.Vector3(Math.min(table.maxX, center.x + CENTRAL_COLUMNS / 2), 2, Math.min(table.maxDepth, center.depth + CENTRAL_ROWS / 2))
  );
  const whole = isWholeWorld(worldId);
  // Lo último que se puso siempre se ve; lo demás, mientras quepa sin verse diminuto
  if (whole && blocks.length) box.makeEmpty();
  const wanted = whole ? [...blocks].reverse() : blocks;
  wanted.forEach((block) => {
    const { w, d, h } = getPlacementProfile(
      block.blockDefinitionId, block.rotation || 0, block.rotationX || 0, block.rotationY || 0
    ).dimensions;
    const [x, y, z] = [block.x - columns / 2, block.z || 0, block.y - rows / 2];
    const wider = box.clone().expandByPoint(new THREE.Vector3(x, y, z)).expandByPoint(new THREE.Vector3(x + w, y + h, z + d));
    if (!whole || (wider.max.x - wider.min.x <= WIDEST.x && wider.max.z - wider.min.z <= WIDEST.z)) box.copy(wider);
  });
  if (!whole) return box;
  // Alrededor de lo construido queda el mismo sitio libre que en el centro
  const middle = box.isEmpty() ? new THREE.Vector3(center.x, 0, center.depth) : box.getCenter(new THREE.Vector3());
  return box
    .expandByPoint(new THREE.Vector3(middle.x - CENTRAL_COLUMNS / 2, 0, middle.z - CENTRAL_ROWS / 2))
    .expandByPoint(new THREE.Vector3(middle.x + CENTRAL_COLUMNS / 2, 2, middle.z + CENTRAL_ROWS / 2));
}

/** Encuadre que llena el espacio libre entre los botones, sea cual sea la forma de la pantalla. */
export function getLittleCameraView(context: LittleFramingContext) {
  const { viewportWidth, viewportHeight, fov } = context;
  const box = getLittleFocusBox(context);
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(
    i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z
  ));

  const camera = new THREE.PerspectiveCamera(fov, viewportWidth / viewportHeight, 0.3, 1000);
  // En vertical se mira más desde arriba: aprovecha el alto y el dedo acierta mejor
  const elevation = viewportWidth < viewportHeight ? 0.9 : 0.6;
  const direction = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
  const target = new THREE.Vector3((box.min.x + box.max.x) / 2, 0, (box.min.z + box.max.z) / 2);
  let distance = 40;

  const top = 1 - (2 * TOP_BUTTONS_PX) / viewportHeight;
  const bottom = Math.min(0, -1 + (2 * BOTTOM_BUTTONS_PX) / viewportHeight);
  const halfView = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  for (let i = 0; i < 30; i++) {
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const seen = new THREE.Box3().setFromPoints(corners.map((corner) => corner.clone().project(camera)));
    target.x += ((seen.min.x + seen.max.x) / 2) * halfView * camera.aspect * distance;
    target.z += ((top + bottom) / 2 - (seen.min.y + seen.max.y) / 2) * halfView * distance / Math.sin(elevation);
    distance = THREE.MathUtils.clamp(
      distance * Math.max((seen.max.x - seen.min.x) / 1.88, (seen.max.y - seen.min.y) / (top - bottom)), 6, 200
    );
  }
  return {
    position: target.clone().addScaledVector(direction, distance),
    target,
    distance
  };
}
