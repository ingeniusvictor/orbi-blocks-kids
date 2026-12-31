/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ENERGY de pie sobre lo que conduce o pilota. Se inclina y sube con la nave.
 */

import * as THREE from 'three';
import { EnergyFigure } from '../explorer/energyFigure';

const GREETING_SECONDS = 1.6;

export class Rider {
  /** Recibe el mismo movimiento que las piezas de la nave. */
  readonly root = new THREE.Group();
  private readonly figure: EnergyFigure;
  private seconds = 0;

  /** `seat` va en coordenadas de la escena, como quedó construida la nave. */
  constructor(private readonly seat: THREE.Vector3, private readonly heading: number, calm: boolean) {
    this.figure = new EnergyFigure(calm);
    this.figure.hideShadow();
    this.root.add(this.figure.root);
  }

  /** `rise`: velocidad de subida. En el aire levanta las manos. */
  update(time: number, airborne = false, rise = 0): void {
    this.seconds += time;
    const { x, y, z } = this.seat;
    this.figure.update(time, {
      x: 0, y: 0, h: y, vx: 0, vy: 0, vh: airborne ? rise : 0, heading: this.heading, grounded: !airborne,
      floating: false, ground: y, distance: 0, held: 0
    }, x, z, this.seconds < GREETING_SECONDS);
  }

  /** Lo lleva donde quedó `pivot` después de girar `turn` y moverse a `position`. */
  follow(pivot: THREE.Vector3, turn: THREE.Quaternion, position: THREE.Vector3): void {
    this.root.quaternion.copy(turn);
    this.root.position.copy(pivot).negate().applyQuaternion(turn).add(position);
  }

  dispose(): void {
    this.figure.dispose();
    this.root.removeFromParent();
  }
}
