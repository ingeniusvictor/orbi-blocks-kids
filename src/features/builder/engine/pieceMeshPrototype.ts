/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Una pieza ORBI se modela con unas 30 mallas pequeñas (paredes, tapa, cilindros, cúpulas,
 * receptores). Dibujarlas por separado es lo que frena las construcciones grandes.
 *
 * Aquí se fusionan las mallas fijas que comparten material, una sola vez por tipo de pieza,
 * y cada pieza colocada reutiliza esa geometría. El resultado dibujado es el mismo: mismos
 * vértices, normales y materiales. Las partes móviles (ruedas y hojas de puerta) quedan separadas.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MERGED_ATTRIBUTES = ['position', 'normal', 'uv'];

function isMovingPart(object: THREE.Object3D): boolean {
  return Boolean(object.userData?.isMotionWheel || object.userData?.isDoorLeaf);
}

function canMerge(object: THREE.Object3D): object is THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh) return false;
  return (
    object.visible &&
    object.renderOrder === 0 &&
    !Array.isArray(object.material) &&
    Object.keys(object.geometry.morphAttributes).length === 0 &&
    MERGED_ATTRIBUTES.every(name => object.geometry.getAttribute(name)) &&
    !object.geometry.getAttribute('color')
  );
}

/** Fusiona las mallas fijas de `root` por material. Modifica y devuelve el mismo grupo. */
export function mergeFixedMeshes<T extends THREE.Object3D>(root: T): T {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();

  const byMaterial = new Map<THREE.Material, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  const movingParts: THREE.Object3D[] = [];
  const collect = (object: THREE.Object3D) => {
    for (const child of object.children) {
      if (isMovingPart(child)) {
        movingParts.push(child);
        continue;
      }
      // Una malla reflejada invertiría sus caras al fusionarla: se deja como está.
      if (canMerge(child) && child.children.length === 0 && child.matrixWorld.determinant() * root.matrixWorld.determinant() > 0) {
        const group = byMaterial.get(child.material);
        if (group) group.push(child);
        else byMaterial.set(child.material, [child]);
      }
      collect(child);
    }
  };
  collect(root);

  byMaterial.forEach((meshes, material) => {
    if (meshes.length < 2) return;
    const parts = meshes.map(mesh => {
      const part = mesh.geometry.clone();
      if (!part.index) part.setIndex(Array.from({ length: part.getAttribute('position').count }, (_, i) => i));
      Object.keys(part.attributes).forEach(name => {
        if (!MERGED_ATTRIBUTES.includes(name)) part.deleteAttribute(name);
      });
      return part.applyMatrix4(toRoot.clone().multiply(mesh.matrixWorld));
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach(part => part.dispose());
    if (!merged) return;

    meshes.forEach(mesh => {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    });
    root.add(new THREE.Mesh(merged, material));
  });

  movingParts.forEach(mergeFixedMeshes);
  return root;
}

/** Copia la estructura compartiendo geometrías y materiales con el prototipo. */
export function instantiatePrototype(source: THREE.Object3D): THREE.Object3D {
  const copy = source instanceof THREE.Mesh
    ? new THREE.Mesh(source.geometry, source.material)
    : new THREE.Group();
  copy.name = source.name;
  copy.visible = source.visible;
  copy.renderOrder = source.renderOrder;
  copy.position.copy(source.position);
  copy.rotation.copy(source.rotation);
  copy.scale.copy(source.scale);
  if (isMovingPart(source)) copy.userData = { ...source.userData };
  source.children.forEach(child => copy.add(instantiatePrototype(child)));
  return copy;
}

/** Prototipos listos para reutilizar, uno por combinación visible de pieza, color y estado. */
export class PiecePrototypeCache {
  private prototypes = new Map<string, THREE.Object3D>();

  get(key: string, build: () => THREE.Object3D): THREE.Object3D {
    let prototype = this.prototypes.get(key);
    if (!prototype) {
      prototype = mergeFixedMeshes(build());
      this.prototypes.set(key, prototype);
    }
    return instantiatePrototype(prototype);
  }

  forEach(visit: (prototype: THREE.Object3D) => void): void {
    this.prototypes.forEach(visit);
  }

  clear(): void {
    this.prototypes.forEach(prototype => prototype.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => m.dispose());
    }));
    this.prototypes.clear();
  }
}
