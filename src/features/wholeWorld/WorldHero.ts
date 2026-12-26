/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pone al héroe en su lugar. Un modelo se descarga solo al entrar a su mundo; si falta o falla,
 * queda la figura de bloques y se sigue jugando igual.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { drawEnergy } from '../multiverse/energyCharacter';
import { disposeDrawing } from '../multiverse/sky';
import { PortalWorld } from '../multiverse/worlds';
import { drawSpark } from '../sparks/sparkCharacter';
import { HERO_HEIGHT, HERO_MODELS, HeroModel } from './heroes';

const BASE = 1.2;

/** Mide el modelo, lo lleva a la altura pedida y lo deja de pie en el origen. */
export function standUp(model: THREE.Object3D, height: number): THREE.Group {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  const scale = size.y > 0 ? height / size.y : 1;
  const center = box.getCenter(new THREE.Vector3());
  const stand = new THREE.Group();
  stand.scale.setScalar(scale);
  model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  stand.add(model);
  return stand;
}

export class WorldHero {
  readonly root = new THREE.Group();
  private readonly bricks = new BrickSet(undefined, true);
  private figure: THREE.Object3D;
  private model: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private gone = false;

  constructor(world: Pick<PortalWorld, 'id' | 'hex'>, model: HeroModel | undefined = HERO_MODELS[world.id]) {
    this.root.name = 'world_hero';
    const stand = new BrickKit();
    stand.box(0, 0, 0, 9, BASE / 2, 7, '#ffffff').box(0, BASE / 2, 0, 7.6, BASE / 2, 5.8, world.hex, { studs: true });
    const kit = new BrickKit();
    if (world.id === 'city') kit.at(0, BASE + 6, 0, 2.5, 0, drawEnergy);
    else kit.move(0, BASE + 5.6, 0, { bob: 0.35, pace: 0.9 }, k => k.at(0, 0, 0, 4.2, 0, spark => drawSpark(spark, world)));
    this.figure = this.bricks.build(kit);
    this.root.add(this.bricks.build(stand), this.figure);
    if (model) void this.load(model);
  }

  private async load({ file, turn = 0, clip }: HeroModel): Promise<void> {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const { scene, animations } = await new GLTFLoader().loadAsync(`heroes/${file}`);
      if (this.gone) return disposeDrawing(scene);
      scene.traverse(child => {
        child.raycast = () => {};
        // La medida de un modelo con huesos cambia al animarse: así no desaparece en los bordes
        if (child instanceof THREE.SkinnedMesh) child.frustumCulled = false;
      });
      // Se mide en la pose de su animación: la de reposo del archivo suele tener los brazos abiertos
      const motion = animations.find(({ name }) => clip ? name === clip : /idle/i.test(name));
      if (motion) {
        this.mixer = new THREE.AnimationMixer(scene);
        this.mixer.clipAction(motion).play();
        this.mixer.update(0);
      }
      this.model = standUp(scene, HERO_HEIGHT);
      this.model.position.y = BASE;
      this.model.rotation.y = turn;
      this.figure.visible = false;
      this.root.add(this.model);
    } catch (error) {
      console.warn(`No se pudo cargar el héroe ${file}`, error);
    }
  }

  update(elapsed: number, seconds: number, calm: boolean): void {
    this.bricks.animate(seconds);
    if (!calm) this.mixer?.update(elapsed);
  }

  dispose(): void {
    this.gone = true;
    this.mixer?.stopAllAction();
    this.bricks.dispose();
    if (this.model) disposeDrawing(this.model);
    this.root.removeFromParent();
  }
}
