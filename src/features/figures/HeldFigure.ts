/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * La figura que está en la mano: se dibuja una sola vez y después solo se traslada, para que siga
 * al puntero sin tirones aunque tenga cincuenta piezas. Debajo, una alfombra muestra dónde cae.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { getBlock3DDimensions, getRotated3DDimensions } from '../builder/engine/builderEngine3D';
import { PiecePrototypeCache } from '../builder/engine/pieceMeshPrototype';
import { getBox } from './groupPlacement';

const FITS = 0x22c55e;
const BLOCKED = 0xf43f5e;

export class HeldFigure {
  private readonly root = new THREE.Group();
  private readonly prototypes = new PiecePrototypeCache();
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly rug: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private shape = '';

  constructor(
    private readonly scene: THREE.Scene,
    private readonly drawPiece: (piece: BlockInstance, material: THREE.Material) => THREE.Object3D,
    private readonly getHex: (colorId: string) => string
  ) {
    this.root.name = 'assembly_ghost_preview';
    this.rug = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }));
    this.rug.rotation.x = -Math.PI / 2;
    scene.add(this.root);
  }

  update(pieces: BlockInstance[], fits: boolean, gridWidth: number, gridDepth: number): void {
    const box = getBox(pieces);
    const shape = JSON.stringify(pieces.map(p => [p.blockDefinitionId, p.x - box.x, p.y - box.y, (p.z || 0) - box.z, p.rotation, p.rotationX || 0, p.rotationY || 0, p.colorId, !!p.mirrored]));
    if (shape !== this.shape) {
      this.shape = shape;
      this.root.clear();
      pieces.forEach(piece => this.addPiece(piece, box));
      this.rug.scale.set(box.w, box.d, 1);
      this.rug.position.set(box.w / 2, 0.42, box.d / 2);
      this.root.add(this.rug);
    }
    const glow = fits ? FITS : BLOCKED;
    this.rug.material.color.setHex(glow);
    this.materials.forEach(material => {
      material.emissive.setHex(glow);
      material.emissiveIntensity = fits ? 0.12 : 0.55;
    });
    this.root.position.set(box.x - gridWidth / 2, box.z, box.y - gridDepth / 2);
  }

  /** Un lugar señalado: se aclara y se oscurece despacio, para que se note sobre cualquier suelo. */
  breathe(opacity: number, light: number): void {
    this.materials.forEach(material => {
      material.opacity = opacity;
      material.emissive.setHex(0xffffff);
      material.emissiveIntensity = light;
    });
    this.rug.visible = false;
  }

  show(visible: boolean): void {
    this.root.visible = visible;
  }

  private addPiece(piece: BlockInstance, box: { x: number; y: number; z: number }): void {
    const { colorId, rotation, rotationX = 0, rotationY = 0 } = piece;
    let material = this.materials.get(colorId);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color: this.getHex(colorId), roughness: 0.4, transparent: true, opacity: 0.82 });
      this.materials.set(colorId, material);
    }
    const paint = material;
    const drawing = this.prototypes.get(`${piece.blockDefinitionId}|${colorId}|${!!piece.mirrored}`, () => this.drawPiece(piece, paint));
    const dims = getBlock3DDimensions(piece.blockDefinitionId);
    const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, rotation, rotationX, rotationY);
    const holder = new THREE.Group();
    holder.position.set(piece.x - box.x + rw / 2, (piece.z || 0) - box.z + rh / 2, piece.y - box.y + rd / 2);
    holder.rotation.set(...[rotationX, -rotation, rotationY].map(THREE.MathUtils.degToRad) as [number, number, number]);
    holder.add(drawing);
    this.root.add(holder);
  }

  dispose(): void {
    this.scene.remove(this.root);
    this.root.clear();
    this.prototypes.clear();
    this.materials.forEach(material => material.dispose());
    this.rug.geometry.dispose();
    this.rug.material.dispose();
  }
}
