/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Trae al héroe a su mundo y le pone su pedestal. Un modelo se descarga solo al entrar y aparece
 * creciendo; si falta o falla, sale la figura de bloques y se sigue jugando igual.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { disposeDrawing } from '../multiverse/sky';
import { PortalWorld } from '../multiverse/worlds';
import { BrickRobotBody, HeroBody, RiggedBody, SparkBody } from '../heroes/heroBody';
import { GetTop } from '../heroes/heroPlaces';
import { LivingHero } from '../heroes/livingHero';
import { HERO_MODELS, HeroModel } from './heroes';

const BASE = 1.2;

/**
 * Los mundos no tienen reflejos, y un metal sin nada que reflejar se ve casi negro. Se le quita
 * parte del metal y brilla un poco con sus propios colores: así destacan los ojos y los núcleos.
 */
export function lightUp(model: THREE.Object3D): void {
  model.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    for (const material of [child.material].flat()) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      material.metalness = Math.min(material.metalness, 0.25);
      if (!material.map || material.emissiveMap) continue;
      material.emissiveMap = material.map;
      material.emissive.set('#ffffff');
      material.emissiveIntensity = 0.55;
    }
  });
}

/** Suelta también las texturas: si no, cada visita a un mundo ocuparía más memoria. */
export function disposeModel(model: THREE.Object3D): void {
  model.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    for (const material of [child.material].flat()) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
    }
  });
  disposeDrawing(model);
}

export class WorldHero {
  /** Su pedestal, que cede el sitio como cualquier otro lugar. */
  readonly root = new THREE.Group();
  /** Él mismo, que va por todo el mundo. */
  readonly living: LivingHero;
  private readonly bricks = new BrickSet(undefined, true);
  private gone = false;

  constructor(private readonly world: Pick<PortalWorld, 'id' | 'hex'>, model: HeroModel | undefined = HERO_MODELS[world.id], home = { x: 0, z: 0 }, getTop: GetTop = () => 0) {
    this.root.name = 'world_hero';
    const stand = new BrickKit();
    stand.box(0, 0, 0, 9, BASE / 2, 7, '#ffffff').box(0, BASE / 2, 0, 7.6, BASE / 2, 5.8, world.hex, { studs: true });
    this.root.add(this.bricks.build(stand));
    this.living = new LivingHero(world.id, world.hex, new THREE.Vector3(home.x, BASE, home.z), getTop);
    if (model) void this.load(model);
    else this.living.setBody(this.createBricks());
  }

  private createBricks(): HeroBody {
    return this.world.id === 'city' ? new BrickRobotBody() : new SparkBody(this.world);
  }

  private async load({ file, straight }: HeroModel): Promise<void> {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const { scene } = await new GLTFLoader().loadAsync(`heroes/${file}`);
      if (this.gone) return disposeModel(scene);
      if (!RiggedBody.isRigged(scene)) {
        disposeModel(scene);
        throw new Error('El modelo no tiene huesos: falta pasarlo por scripts/heroes/rig.py');
      }
      lightUp(scene);
      this.living.setBody(new RiggedBody(scene, disposeModel, straight));
    } catch (error) {
      if (!this.gone) this.living.setBody(this.createBricks());
      console.warn(`No se pudo cargar el héroe ${file}`, error);
    }
  }

  update(seconds: number): void {
    this.bricks.animate(seconds);
  }

  dispose(): void {
    this.gone = true;
    this.living.dispose();
    this.bricks.dispose();
    this.root.removeFromParent();
  }
}
