/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dibuja el suelo de un mundo entero: una sola lámina con el color de cada casilla y botones con
 * volumen solo cerca de quien mira. Más lejos el botón va pintado en la lámina y no se nota.
 */

import * as THREE from 'three';
import { orbiBoardConnectorVisualSpec as spec } from '../builder/specs/orbiConnectorVisualSpec';
import { WorldFloor } from './worldFloor';

/** Puntos de dibujo por casilla. */
const DETAIL = 8;
const CHUNK = 8;
/** Hasta qué distancia de la cámara se ven los botones redondos y los sencillos. */
const ROUND_REACH = 17;
const SIMPLE_REACH = 46;

const WHITE = new THREE.Color('#ffffff');

interface Chunk { x: number; z: number; round: THREE.InstancedMesh; simple: THREE.InstancedMesh }

/** Mismo contorno que el botón de las mesas, con menos lados. */
function createStud(sides: number, rings: number): THREE.BufferGeometry {
  const radius = spec.baseplateStudDiameterRatio / 2;
  const [height, dome] = [spec.baseplateStudHeightRatio, spec.baseplateStudDomeHeightRatio];
  // Pared recta y dos puntos casi juntos donde empieza la cúpula: el borde se ve firme, no derretido
  const points = [new THREE.Vector2(radius * 1.06, 0), new THREE.Vector2(radius, height - dome - 0.01)];
  for (let i = 0; i <= rings; i++) {
    const angle = (i / rings) * (Math.PI / 2);
    points.push(new THREE.Vector2(radius * Math.cos(angle), height - dome + dome * Math.sin(angle)));
  }
  return new THREE.LatheGeometry(points, sides);
}

function paint({ columns, rows, cells }: WorldFloor): THREE.DataTexture {
  const [width, height] = [columns * DETAIL, rows * DETAIL];
  const data = new Uint8Array(width * height * 4);
  const colors = new Map<string, [number, number, number]>();
  const rgb = (hex: string) => {
    let found = colors.get(hex);
    if (!found) colors.set(hex, found = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number]);
    return found;
  };
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const { color, smooth } = cells[row * columns + column];
    const tone = rgb(color);
    for (let v = 0; v < DETAIL; v++) for (let u = 0; u < DETAIL; u++) {
      const [px, py] = [(u + 0.5) / DETAIL - 0.5, (v + 0.5) / DETAIL - 0.5];
      const inStud = Math.hypot(px, py) < 0.34;
      // Donde hay botones el fondo va un poco más oscuro; el botón pintado lleva su luz arriba
      const shade = smooth ? 1 : inStud ? 1.04 - py * 0.2 : u === 0 || v === 0 ? 0.84 : 0.91;
      const at = ((row * DETAIL + v) * width + column * DETAIL + u) * 4;
      for (let i = 0; i < 3; i++) data[at + i] = Math.min(255, tone[i] * shade);
      data[at + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export class WholeFloor {
  readonly group = new THREE.Group();
  private readonly sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private readonly round = createStud(16, 4);
  private readonly simple = createStud(8, 1);
  private readonly plastic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0 });
  private readonly chunks: Chunk[] = [];

  constructor(floor: WorldFloor) {
    const { columns, rows, cells } = floor;
    this.group.name = 'whole_floor';
    // Las filas crecen hacia la cámara, igual que las casillas
    const plane = new THREE.PlaneGeometry(columns, rows).rotateX(-Math.PI / 2);
    const uv = plane.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    this.sheet = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map: paint(floor), roughness: 0.65, metalness: 0 }));
    this.sheet.receiveShadow = true;
    this.group.add(this.sheet);

    const [matrix, color] = [new THREE.Matrix4(), new THREE.Color()];
    for (let top = 0; top < rows; top += CHUNK) for (let left = 0; left < columns; left += CHUNK) {
      const studs: [number, number, string][] = [];
      for (let row = top; row < Math.min(rows, top + CHUNK); row++) for (let column = left; column < Math.min(columns, left + CHUNK); column++) {
        const cell = cells[row * columns + column];
        if (!cell.smooth) studs.push([column + 0.5 - columns / 2, row + 0.5 - rows / 2, cell.color]);
      }
      if (!studs.length) continue;
      const round = new THREE.InstancedMesh(this.round, this.plastic, studs.length);
      studs.forEach(([x, z, tone], i) => {
        round.setMatrixAt(i, matrix.makeTranslation(x, 0, z));
        round.setColorAt(i, color.set(tone).lerp(WHITE, 0.07));
      });
      round.computeBoundingSphere();
      const simple = new THREE.InstancedMesh(this.simple, this.plastic, studs.length);
      simple.instanceMatrix = round.instanceMatrix;
      simple.instanceColor = round.instanceColor;
      simple.boundingSphere = round.boundingSphere!.clone();
      [round, simple].forEach(mesh => {
        mesh.receiveShadow = true;
        mesh.visible = false;
        mesh.raycast = () => {};
        this.group.add(mesh);
      });
      this.chunks.push({ x: left + CHUNK / 2 - columns / 2, z: top + CHUNK / 2 - rows / 2, round, simple });
    }
  }

  update(camera: THREE.Camera): void {
    const { x, y, z } = camera.position;
    this.chunks.forEach(chunk => {
      const away = Math.hypot(Math.max(0, Math.abs(chunk.x - x) - CHUNK / 2), y, Math.max(0, Math.abs(chunk.z - z) - CHUNK / 2));
      chunk.round.visible = away < ROUND_REACH;
      chunk.simple.visible = !chunk.round.visible && away < SIMPLE_REACH;
    });
  }

  dispose(): void {
    this.chunks.forEach(({ round, simple }) => { round.dispose(); simple.dispose(); });
    this.sheet.geometry.dispose();
    this.sheet.material.map?.dispose();
    [this.sheet.material, this.plastic, this.round, this.simple].forEach(item => item.dispose());
    this.group.removeFromParent();
  }
}

/** Superficie que no se ve y recibe los toques, a la altura donde se apoyan las piezas. */
export function createTouchGround(columns: number, rows: number): THREE.Mesh {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(columns, rows).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
  ground.name = 'touch_ground';
  ground.visible = false;
  return ground;
}
