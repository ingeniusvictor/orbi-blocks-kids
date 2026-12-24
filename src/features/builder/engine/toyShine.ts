/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reflejos de juguete: una habitación oscura con una ventana y una luz alta, dibujada por código.
 * Es de luz blanca para no cambiar el color de ninguna energía, y solo la reciben las piezas:
 * los mundos y la mesa se ven igual que antes.
 */

import * as THREE from 'three';

const ROOM_LIGHT = 0.03;
const SHINE = 1.1;

/** La línea de three.js con la que el reflejo, además de brillar, ilumina toda la pieza. */
export const ROOM_FILL_LIGHT = 'iblIrradiance += getIBLIrradiance( geometryNormal );';

/** Solo brillo: si la habitación también iluminara, los colores se lavarían y GAIA se quemaría. */
function keepOnlyShine(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <lights_fragment_maps>',
    THREE.ShaderChunk.lights_fragment_maps.replace(ROOM_FILL_LIGHT, '')
  );
}

export class ToyRoom {
  /** Compartida por todas las piezas: girarla una vez las gira a todas. */
  readonly rotation = new THREE.Euler();

  constructor(readonly reflections: THREE.Texture, private readonly release: () => void = () => {}) {}

  /**
   * Las luces quedan siempre del lado de quien mira. Así las reflejan las cúpulas de los botones y
   * nunca las tapas planas, que desde el lado contrario se verían casi blancas.
   */
  follow(camera: THREE.Camera): void {
    // La derecha de la cámara, que sigue siendo clara aunque mire recto hacia abajo
    const [rightX, , rightZ] = camera.matrixWorld.elements;
    this.rotation.y = Math.atan2(-rightZ, rightX);
  }

  dispose(): void {
    this.release();
  }
}

/** `null` si no hay WebGL de verdad; las piezas se dibujan entonces sin reflejos. */
export function createToyRoom(renderer: THREE.WebGLRenderer): ToyRoom | null {
  if (!renderer.capabilities) return null;
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const add = (light: number, size: [number, number, number], at: [number, number, number]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(light), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    room.add(mesh);
  };
  // El lado de la cámara es +Z. Nada brilla justo arriba ni al fondo: se reflejaría en las tapas
  add(ROOM_LIGHT, [20, 12, 20], [0, 0, 0]);
  add(14, [8, 0.1, 3.4], [1, 5.8, 5.6]);
  for (const x of [2.2, 5.2]) for (const y of [2.4, 4.8]) add(8, [2.6, 2, 0.1], [x, y, 9.8]);

  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.02);
  generator.dispose();
  room.traverse(object => { if (object instanceof THREE.Mesh) object.material.dispose(); });
  box.dispose();
  return new ToyRoom(target.texture, () => target.dispose());
}

export function giveToyShine<T extends THREE.Object3D>(piece: T, room: ToyRoom | null): T {
  if (!room) return piece;
  piece.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => {
      if (!(material instanceof THREE.MeshStandardMaterial)) return;
      material.envMap = room.reflections;
      material.envMapRotation = room.rotation;
      material.envMapIntensity = SHINE;
      material.onBeforeCompile = keepOnlyShine;
    });
  });
  return piece;
}
