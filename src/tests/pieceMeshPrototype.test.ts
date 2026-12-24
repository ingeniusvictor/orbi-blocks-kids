import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BLOCKS } from '../data/blockCatalog';
import { createPhysicalVisualMesh } from '../features/builder/components/BuilderCanvas3D';
import { PiecePrototypeCache } from '../features/builder/engine/pieceMeshPrototype';

const build = (id: string, mirrored = false) => {
  const def = BLOCKS.find(b => b.id === id)!;
  const dims = { w: def.dimensions.width, d: def.dimensions.depth, h: def.dimensions.height };
  return createPhysicalVisualMesh(
    def, dims, new THREE.MeshStandardMaterial({ color: 0x3366ff }), 0x3366ff, false, 0, {},
    undefined, [], false, undefined, mirrored
  );
};

/** Lo que se ve: por cada color, cuántos triángulos hay, su área y dónde están. */
function describeDrawing(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const byLook = new Map<string, number[]>();
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const m = object.material as THREE.MeshStandardMaterial;
    const look = `${m.color?.getHexString()}_${m.opacity}_${m.roughness}_${m.metalness}`;
    const sum = byLook.get(look) ?? [0, 0, 0, 0, 0];
    byLook.set(look, sum);
    const position = object.geometry.getAttribute('position');
    const index = object.geometry.index;
    const count = index ? index.count : position.count;
    const at = (i: number, v: THREE.Vector3) =>
      v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(object.matrixWorld);
    for (let i = 0; i < count; i += 3) {
      at(i, a); at(i + 1, b); at(i + 2, c);
      const area = new THREE.Triangle(a, b, c).getArea();
      sum[0]++;
      sum[1] += area;
      sum[2] += area * (a.x + b.x + c.x);
      sum[3] += area * (a.y + b.y + c.y);
      sum[4] += area * (a.z + b.z + c.z);
    }
  });
  return byLook;
}

const countMeshes = (root: THREE.Object3D) => {
  let n = 0;
  root.traverse(o => { if (o instanceof THREE.Mesh) n++; });
  return n;
};

describe('Geometría compartida entre piezas iguales', () => {
  it.each([false, true])('dibuja lo mismo que la pieza original en todo el catálogo (espejo: %s)', mirrored => {
    const cache = new PiecePrototypeCache();
    for (const def of BLOCKS) {
      const expected = describeDrawing(build(def.id, mirrored));
      const actual = describeDrawing(cache.get(def.id, () => build(def.id, mirrored)));
      expect([...actual.keys()].sort(), def.id).toEqual([...expected.keys()].sort());
      expected.forEach((sum, look) => {
        actual.get(look)!.forEach((value, i) => expect(value, `${def.id} ${look} ${i}`).toBeCloseTo(sum[i], 2));
      });
    }
  });

  it('reduce las mallas y las reutiliza entre piezas iguales', () => {
    const cache = new PiecePrototypeCache();
    const original = build('block_2x2');
    const first = cache.get('k', () => build('block_2x2'));
    const second = cache.get('k', () => { throw new Error('no debe reconstruirse'); });
    expect(countMeshes(original)).toBeGreaterThan(15);
    expect(countMeshes(first)).toBe(1);
    expect((second.children[0] as THREE.Mesh).geometry).toBe((first.children[0] as THREE.Mesh).geometry);
    expect(second.children[0]).not.toBe(first.children[0]);
  });

  it('las ruedas conservan su giro propio en cada pieza', () => {
    const wheelsOf = (root: THREE.Object3D) => {
      const found: THREE.Object3D[] = [];
      root.traverse(o => { if (o.userData.isMotionWheel) found.push(o); });
      return found;
    };
    const vehicle = BLOCKS.find(b => wheelsOf(build(b.id)).length > 0)!;
    const cache = new PiecePrototypeCache();
    const first = wheelsOf(cache.get('w', () => build(vehicle.id)));
    const second = wheelsOf(cache.get('w', () => build(vehicle.id)));
    expect(first.length).toBe(wheelsOf(build(vehicle.id)).length);
    first[0].rotation.z = 1;
    expect(second[0].rotation.z).toBe(0);
  });
});
