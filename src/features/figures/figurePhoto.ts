/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Foto de una figura con el mismo dibujo 3D del juego. Las fotos ya hechas están en
 * `public/figuras`, para no dibujarlas en cada tableta. Si una figura cambia, su foto cambia de
 * nombre y `figures.test.ts` avisa que falta. Para rehacerlas, con `npm run dev` abierto:
 *   (await import('/src/features/figures/figurePhoto.ts')).takePhoto({ pieces: getPhotoPieces(figure) })
 */

import * as THREE from 'three';
import { getBlockDefinitionById } from '../../data/blockCatalog';
import { getColorById } from '../../data/colorCatalog';
import { createPhysicalVisualMesh } from '../builder/components/BuilderCanvas3D';
import { getBlock3DDimensions, getRotated3DDimensions } from '../builder/engine/builderEngine3D';
import { getRenderCenterHeight } from '../builder/engine/pieceTransform';
import { Figure } from './figures';

/** La figura armada, lista para la foto. */
export function buildPhotoScene(figure: Pick<Figure, 'pieces'>): THREE.Scene {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 9, 6);
  scene.add(sun);

  figure.pieces.forEach(piece => {
    const def = getBlockDefinitionById(piece.blockDefinitionId);
    const dims = getBlock3DDimensions(piece.blockDefinitionId);
    const color = getColorById(piece.colorId);
    const material = new THREE.MeshStandardMaterial({ color: color.hex, roughness: 0.4 });
    const mesh = createPhysicalVisualMesh(def, dims, material, parseInt(color.hex.slice(1), 16), false, 0, color, undefined, [], false, undefined, piece.mirrored);
    // El mismo lugar y los mismos giros que en el mundo
    const [turnX, turnY] = [piece.rotationX || 0, piece.rotationY || 0];
    const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, piece.rotation, turnX, turnY);
    mesh.position.set(piece.x + rw / 2, (piece.z || 0) + getRenderCenterHeight(dims, piece.z || 0, rh, piece.rotation, turnX, turnY), piece.y + rd / 2);
    mesh.rotation.set(THREE.MathUtils.degToRad(turnX), -THREE.MathUtils.degToRad(piece.rotation), THREE.MathUtils.degToRad(turnY));
    scene.add(mesh);
  });
  return scene;
}

export function takePhoto(figure: Pick<Figure, 'pieces'>, width = 320, height = 240): string {
  const scene = buildPhotoScene(figure);

  // Vista de frente y un poco desde arriba, encuadrada a la figura
  const box = new THREE.Box3().setFromObject(scene);
  const center = box.getCenter(new THREE.Vector3());
  const camera = new THREE.OrthographicCamera();
  camera.position.copy(center).add(new THREE.Vector3(0.75, 0.62, 1).multiplyScalar(60));
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const seen = new THREE.Box3();
  for (let i = 0; i < 8; i++) {
    seen.expandByPoint(new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z
    ).applyMatrix4(camera.matrixWorldInverse));
  }
  const middle = seen.getCenter(new THREE.Vector3());
  const size = seen.getSize(new THREE.Vector3());
  const half = Math.max(size.y, (size.x * height) / width, 3.2) * 0.54;
  Object.assign(camera, {
    left: middle.x - (half * width) / height, right: middle.x + (half * width) / height, top: middle.y + half, bottom: middle.y - half, near: 1, far: 200
  });
  camera.updateProjectionMatrix();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.render(scene, camera);
  const photo = renderer.domElement.toDataURL('image/webp', 0.86);
  renderer.dispose();
  renderer.forceContextLoss();
  return photo;
}
