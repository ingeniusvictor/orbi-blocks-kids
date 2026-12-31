/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El lugar que brilla: la pieza que toca, transparente y en su sitio, con una flecha que baja hacia
 * ella. No se toca ni sirve de apoyo.
 */

import * as THREE from 'three';
import { BlockInstance } from '../../types';
import { getPlacementProfile } from '../builder/engine/builderEngine3D';
import { HeldFigure } from '../figures/HeldFigure';

export class GuideGhost {
  private readonly figure: HeldFigure;
  private readonly arrow: THREE.Mesh<THREE.ConeGeometry, THREE.MeshStandardMaterial>;
  /** Un marco claro en el suelo, para que se vea aunque la pieza sea del color del mundo. */
  private readonly frame: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  private time = 0;
  private top = 0;

  constructor(private readonly scene: THREE.Scene, createFigure: () => HeldFigure) {
    this.figure = createFigure();
    this.arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 1.15, 20),
      new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffa800, emissiveIntensity: 0.55, roughness: 0.4 })
    );
    this.arrow.rotation.x = Math.PI;
    this.arrow.name = 'guide_arrow';
    this.frame = new THREE.Mesh(new THREE.ShapeGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.frame.rotation.x = -Math.PI / 2;
    this.frame.name = 'guide_frame';
    scene.add(this.arrow, this.frame);
  }

  show(piece: BlockInstance, gridWidth: number, gridDepth: number): void {
    const { w, d, h } = getPlacementProfile(piece.blockDefinitionId, piece.rotation, 0, 0).dimensions;
    this.figure.update([piece], true, gridWidth, gridDepth);
    this.top = (piece.z || 0) + h + 1.35;
    const [x, y] = [piece.x + w / 2 - gridWidth / 2, piece.y + d / 2 - gridDepth / 2];
    this.arrow.position.set(x, this.top, y);
    this.frame.geometry.dispose();
    this.frame.geometry = drawFrame(w, d);
    this.frame.position.set(x, (piece.z || 0) + 0.3, y);
  }

  update(elapsed: number, calm: boolean): void {
    this.time += elapsed;
    const wave = calm ? 0.5 : (Math.sin(this.time * 4) + 1) / 2;
    this.figure.breathe(0.5 + wave * 0.3, 0.42 - wave * 0.36);
    this.frame.material.opacity = 0.55 + wave * 0.4;
    this.arrow.position.y = this.top + wave * 0.6;
  }

  dispose(): void {
    this.figure.dispose();
    this.scene.remove(this.arrow, this.frame);
    [this.arrow, this.frame].forEach(mesh => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
  }
}

function drawFrame(w: number, d: number): THREE.ShapeGeometry {
  const box = (width: number, depth: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2(x * width / 2, y * depth / 2));
  const shape = new THREE.Shape(box(w + 1, d + 1));
  shape.holes.push(new THREE.Path(box(w + 0.16, d + 0.16)));
  return new THREE.ShapeGeometry(shape);
}

/** El centro de la pieza, donde apunta el dedo. */
export function getMiddle(piece: BlockInstance): { x: number; y: number; z: number } {
  const { w, d, h } = getPlacementProfile(piece.blockDefinitionId, piece.rotation, 0, 0).dimensions;
  return { x: piece.x + w / 2, y: piece.y + d / 2, z: (piece.z || 0) + h / 2 };
}
