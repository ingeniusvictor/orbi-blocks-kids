/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pone al héroe en su lugar. Un modelo se descarga solo al entrar a su mundo y aparece creciendo
 * sobre su pedestal; si falta o falla, sale la figura de bloques y se sigue jugando igual.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { drawEnergy } from '../multiverse/energyCharacter';
import { disposeDrawing } from '../multiverse/sky';
import { PortalWorld } from '../multiverse/worlds';
import { drawSpark } from '../sparks/sparkCharacter';
import { HERO_HEIGHT, HERO_MODELS, HeroModel } from './heroes';

const BASE = 1.2;
const GROW_SECONDS = 0.5;
const HOP_SECONDS = 0.9;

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
  readonly root = new THREE.Group();
  private readonly bricks = new BrickSet(undefined, true);
  private figure: THREE.Object3D;
  private model: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private gone = false;
  private grown = 0;
  private fullScale = 1;
  private turn = 0;
  private talking = false;
  private talkSeconds = 0;
  private liveliness = 0;

  constructor(world: Pick<PortalWorld, 'id' | 'hex'>, model: HeroModel | undefined = HERO_MODELS[world.id]) {
    this.root.name = 'world_hero';
    const stand = new BrickKit();
    stand.box(0, 0, 0, 9, BASE / 2, 7, '#ffffff').box(0, BASE / 2, 0, 7.6, BASE / 2, 5.8, world.hex, { studs: true });
    const kit = new BrickKit();
    if (world.id === 'city') kit.at(0, BASE + 6, 0, 2.5, 0, drawEnergy);
    else kit.move(0, BASE + 5.6, 0, { bob: 0.35, pace: 0.9 }, k => k.at(0, 0, 0, 4.2, 0, spark => drawSpark(spark, world)));
    this.figure = this.bricks.build(kit);
    this.root.add(this.bricks.build(stand), this.figure);
    if (model) {
      this.figure.visible = false;
      void this.load(model);
    }
  }

  private async load({ file, turn = 0, clip }: HeroModel): Promise<void> {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const { scene, animations } = await new GLTFLoader().loadAsync(`heroes/${file}`);
      if (this.gone) return disposeModel(scene);
      scene.traverse(child => {
        child.raycast = () => {};
        // La medida de un modelo con huesos cambia al animarse: así no desaparece en los bordes
        if (child instanceof THREE.SkinnedMesh) child.frustumCulled = false;
      });
      lightUp(scene);
      // Se mide en la pose de su animación: la de reposo del archivo suele tener los brazos abiertos
      const motion = animations.find(({ name }) => clip ? name === clip : /idle/i.test(name));
      if (motion) {
        this.mixer = new THREE.AnimationMixer(scene);
        this.mixer.clipAction(motion).play();
        this.mixer.update(0);
      }
      this.model = standUp(scene, HERO_HEIGHT);
      this.fullScale = this.model.scale.x;
      this.model.scale.setScalar(0.001);
      this.model.position.y = BASE;
      this.turn = turn;
      this.model.rotation.y = turn;
      this.root.add(this.model);
    } catch (error) {
      this.figure.visible = true;
      console.warn(`No se pudo cargar el héroe ${file}`, error);
    }
  }

  update(elapsed: number, seconds: number, calm: boolean): void {
    this.bricks.animate(seconds);
    if (this.model && this.grown < 1) {
      this.grown = calm ? 1 : Math.min(1, this.grown + Math.min(elapsed, 0.05) / GROW_SECONDS);
      this.model.scale.setScalar(this.fullScale * (1 - (1 - this.grown) ** 3));
    }
    if (calm) return;
    this.mixer?.update(elapsed);
    this.move(elapsed);
  }

  /** Al empezar a hablar da dos saltitos; mientras habla se mece. */
  setTalking(talking: boolean): void {
    if (talking && !this.talking) this.talkSeconds = 0;
    this.talking = talking;
  }

  private move(elapsed: number): void {
    this.liveliness = THREE.MathUtils.damp(this.liveliness, this.talking ? 1 : 0, 6, elapsed);
    this.talkSeconds += elapsed;
    if (this.liveliness < 0.001) return;
    const t = this.talkSeconds;
    const hop = this.talking && t < HOP_SECONDS ? Math.abs(Math.sin((t / HOP_SECONDS) * Math.PI * 2)) * 1.3 * (1 - t / HOP_SECONDS / 2) : 0;
    const who = this.model ?? this.figure;
    who.position.y = (this.model ? BASE : 0) + hop;
    who.rotation.set(0, (this.model ? this.turn : 0) + Math.sin(t * 1.7) * 0.14 * this.liveliness, Math.sin(t * 2.6) * 0.035 * this.liveliness);
  }

  dispose(): void {
    this.gone = true;
    this.mixer?.stopAllAction();
    this.bricks.dispose();
    if (this.model) disposeModel(this.model);
    this.root.removeFromParent();
  }
}
