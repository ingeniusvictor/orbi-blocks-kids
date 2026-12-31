/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * El cuerpo de un héroe. Los modelos del director comparten esqueleto (`scripts/heroes/rig.py`) y
 * aquí toman cualquier pose. Los que aún no tienen modelo son de bloques y hacen lo que pueden.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet } from '../multiverse/brickKit';
import { drawEnergyBody, drawEnergyFoot, drawEnergyHand } from '../multiverse/energyCharacter';
import { PortalWorld } from '../multiverse/worlds';
import { drawSpark } from '../sparks/sparkCharacter';
import { HERO_HEIGHT } from '../wholeWorld/heroes';
import { Pose, STANDING, Vec } from './heroPose';

export { HERO_HEIGHT };

/** De dónde sale el fuego al volar. */
export interface Thruster { at: THREE.Vector3; direction: THREE.Vector3; power: number }

export interface HeroBody {
  /** Los pies quedan en su origen y mira hacia +z. */
  readonly root: THREE.Object3D;
  apply(pose: Pose, time: number): void;
  /** En coordenadas de la escena. */
  getThrusters(): Thruster[];
  /** Brilla más mientras habla. De 0 a 1. */
  setGlow(level: number): void;
  dispose(): void;
}

const LIMBS = [
  ['upperArmR', 'foreArmR', 'chest'], ['upperArmL', 'foreArmL', 'chest'], ['thighR', 'shinR', 'hips'], ['thighL', 'shinL', 'hips']
] as const;
const toVector = (v: Vec) => new THREE.Vector3(...v).normalize();
const GLOW = 0.55;

/** Modelo con huesos. Ninguno trae giros en reposo: todo se mide desde cómo se esculpió. */
export class RiggedBody implements HeroBody {
  readonly root = new THREE.Group();
  private readonly bones = new Map<string, THREE.Bone>();
  private readonly tips = new Map<string, THREE.Vector3>();
  private readonly turns = new Map<string, THREE.Quaternion>();
  private readonly materials: THREE.MeshStandardMaterial[] = [];
  private readonly scale: number;
  private readonly hipsRest: THREE.Vector3;
  /** Largo de las piernas estiradas y de como se esculpieron: así los pies siempre tocan el suelo. */
  private readonly legs: { straight: number; own: number };
  private orbit = 0;
  private hands = 0;
  private feet = 0;

  /** `straight`: se esculpió corriendo o en el aire, y para estar de pie hay que enderezarle las piernas. */
  constructor(private readonly model: THREE.Object3D, private readonly release: (model: THREE.Object3D) => void, private readonly straight = false) {
    model.traverse(part => {
      if (part instanceof THREE.Bone) {
        this.bones.set(part.name, part);
        const tip = part.userData.tip as Vec | undefined;
        if (tip) this.tips.set(part.name, new THREE.Vector3(...tip));
      }
      if (part instanceof THREE.SkinnedMesh) {
        // La medida de un modelo con huesos cambia al animarse: así no desaparece en los bordes
        part.frustumCulled = false;
        [part.material].flat().forEach(material => { if (material instanceof THREE.MeshStandardMaterial) this.materials.push(material); });
      }
      part.raycast = () => {};
    });
    const box = new THREE.Box3().setFromObject(model);
    this.scale = HERO_HEIGHT / Math.max(1e-6, box.max.y - box.min.y);
    this.hipsRest = this.bones.get('hips')?.position.clone() ?? new THREE.Vector3();
    const [thigh, shin, socket] = [this.tips.get('thighL'), this.tips.get('shinL'), this.bones.get('thighL')?.position];
    const sole = Math.max(0, -(box.min.y - (this.hipsRest.y + (socket?.y ?? 0) + (thigh?.y ?? 0) + (shin?.y ?? 0))));
    this.legs = {
      own: this.hipsRest.y,
      straight: -((socket?.y ?? 0) + (thigh?.length() ?? 0) * toVector(STANDING.thighL).y + (shin?.length() ?? 0) * toVector(STANDING.shinL).y) + sole
    };
    this.root.scale.setScalar(this.scale);
    this.root.add(model);
    this.apply(STANDING, 0);
  }

  static isRigged(model: THREE.Object3D): boolean {
    let found = 0;
    model.traverse(part => { if (part instanceof THREE.Bone && (part.name === 'hips' || part.name === 'foreArmR')) found++; });
    return found === 2;
  }

  apply(pose: Pose, time: number): void {
    const { turns } = this;
    const ownLegs = this.straight ? 0 : pose.ownLegs;
    const euler = ([x, y, z]: Vec) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
    turns.set('hips', euler(pose.hips));
    turns.set('chest', turns.get('hips')!.clone().multiply(euler(pose.chest)));
    turns.set('head', turns.get('chest')!.clone().multiply(euler(pose.head)));
    LIMBS.forEach(([upper, lower, parent]) => {
      const base = turns.get(parent)!;
      const own = parent === 'chest' ? pose.ownArms : ownLegs;
      const [restUpper, restLower] = [this.tips.get(upper), this.tips.get(lower)];
      if (!restUpper || !restLower) return;
      const swing = new THREE.Quaternion().setFromUnitVectors(restUpper.clone().normalize(), toVector(pose[upper]));
      // La parte de abajo sigue a la de arriba y corrige el resto: el codo no se retuerce
      const carried = restLower.clone().normalize().applyQuaternion(swing);
      const bend = new THREE.Quaternion().setFromUnitVectors(carried, toVector(pose[lower])).multiply(swing);
      const rest = new THREE.Quaternion();
      turns.set(upper, base.clone().multiply(swing.slerp(rest, own)));
      turns.set(lower, base.clone().multiply(bend.slerp(rest, own)));
    });
    const chest = turns.get('chest')!;
    turns.set('wingR', chest.clone().multiply(euler([0, pose.wings * 0.6, -pose.wings * 0.25])));
    turns.set('wingL', chest.clone().multiply(euler([0, -pose.wings * 0.6, pose.wings * 0.25])));
    this.orbit += time * 0.45;
    turns.set('orbit', chest.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.orbit)));
    this.bones.forEach((bone, name) => {
      const own = turns.get(name);
      if (!own) return;
      const parent = bone.parent && turns.get(bone.parent.name);
      bone.quaternion.copy(parent ? parent.clone().invert().multiply(own) : own);
    });
    const hips = this.bones.get('hips');
    if (hips) hips.position.y = this.legs.straight + (this.legs.own - this.legs.straight) * ownLegs + pose.lift;
    this.hands = pose.hands;
    this.feet = pose.feet;
  }

  getThrusters(): Thruster[] {
    this.root.updateWorldMatrix(true, true);
    const spot = (name: string, power: number, beyond: number): Thruster | null => {
      const [bone, tip] = [this.bones.get(name), this.tips.get(name)];
      if (!bone || !tip || power < 0.02) return null;
      const from = bone.getWorldPosition(new THREE.Vector3());
      const at = tip.clone().multiplyScalar(beyond).applyMatrix4(bone.matrixWorld);
      return { at, direction: at.clone().sub(from).normalize(), power };
    };
    return [spot('foreArmR', this.hands, 1.15), spot('foreArmL', this.hands, 1.15), spot('shinR', this.feet, 1.25), spot('shinL', this.feet, 1.25)]
      .filter((thruster): thruster is Thruster => thruster !== null);
  }

  setGlow(level: number): void {
    this.materials.forEach(material => { material.emissiveIntensity = GLOW + level * 0.6; });
  }

  dispose(): void {
    this.release(this.model);
    this.root.removeFromParent();
  }
}

/** ENERGY de bloques: cabeza y cuerpo son uno, y las manos y los pies siguen la pose. */
export class BrickRobotBody implements HeroBody {
  readonly root = new THREE.Group();
  private readonly bricks = new BrickSet(undefined, true);
  private readonly body: THREE.Group;
  private readonly parts: { group: THREE.Group; upper: 'upperArmR' | 'upperArmL' | 'thighR' | 'thighL'; lower: 'foreArmR' | 'foreArmL' | 'shinR' | 'shinL'; socket: THREE.Vector3; rest: THREE.Vector3; reach: number }[];
  private power = { hands: 0, feet: 0 };

  constructor() {
    const build = (draw: (kit: BrickKit) => void) => {
      const kit = new BrickKit();
      draw(kit);
      return this.bricks.build(kit);
    };
    this.body = build(drawEnergyBody);
    const part = (draw: (kit: BrickKit) => void, upper: 'upperArmR' | 'upperArmL' | 'thighR' | 'thighL', lower: 'foreArmR' | 'foreArmL' | 'shinR' | 'shinL', socket: Vec, rest: Vec, reach: number) =>
      ({ group: build(draw), upper, lower, socket: new THREE.Vector3(...socket), rest: new THREE.Vector3(...rest), reach });
    this.parts = [
      part(kit => drawEnergyHand(kit, -1), 'upperArmR', 'foreArmR', [-1.5, 0, 0], [-1.95, -0.35, 0.25], 0.85),
      part(kit => drawEnergyHand(kit, 1), 'upperArmL', 'foreArmL', [1.5, 0, 0], [1.95, -0.35, 0.25], 0.85),
      part(kit => drawEnergyFoot(kit, -1), 'thighR', 'shinR', [-0.55, -1.1, 0], [-0.65, -2.15, 0.25], 0.55),
      part(kit => drawEnergyFoot(kit, 1), 'thighL', 'shinL', [0.55, -1.1, 0], [0.65, -2.15, 0.25], 0.55)
    ];
    const lifted = new THREE.Group();
    lifted.position.y = 2.15;
    lifted.add(this.body, ...this.parts.map(({ group }) => group));
    this.root.add(lifted);
    this.root.scale.setScalar(HERO_HEIGHT / 5.16);
    this.apply(STANDING);
  }

  apply(pose: Pose): void {
    this.body.rotation.set(pose.hips[0] * 0.5 + pose.chest[0] + pose.head[0] * 0.45, pose.head[1] * 0.7 + pose.chest[1], pose.head[2] + pose.chest[2], 'YXZ');
    this.body.position.y = pose.lift * 5;
    this.parts.forEach(({ group, upper, lower, socket, rest, reach }) => {
      const arm = upper.startsWith('upper');
      const own = arm ? pose.ownArms : pose.ownLegs;
      const at = socket.clone().addScaledVector(toVector(pose[upper]), reach).addScaledVector(toVector(pose[lower]), reach);
      at.lerp(rest, own);
      group.position.copy(at.sub(rest)).setY(at.y + pose.lift * (arm ? 5 : 1));
    });
    this.power = { hands: pose.hands, feet: pose.feet };
  }

  getThrusters(): Thruster[] {
    this.root.updateWorldMatrix(true, true);
    const down = new THREE.Vector3(0, -1, 0).transformDirection(this.root.matrixWorld);
    return this.parts.map(({ group, rest, upper }) => ({
      at: rest.clone().add(new THREE.Vector3(0, -0.4, 0)).applyMatrix4(group.matrixWorld), direction: down.clone(), power: upper.startsWith('upper') ? this.power.hands : this.power.feet
    })).filter(({ power }) => power > 0.02);
  }

  setGlow(): void {}

  dispose(): void {
    this.bricks.dispose();
    this.root.removeFromParent();
  }
}

/** Una chispa grande de su energía, para quien todavía no tiene modelo. No se le inventa un cuerpo. */
export class SparkBody implements HeroBody {
  readonly root = new THREE.Group();
  private readonly bricks = new BrickSet(undefined, true);
  private readonly spark: THREE.Group;
  private seconds = 0;
  private power = 0;

  constructor(world: Pick<PortalWorld, 'id' | 'hex'>) {
    const kit = new BrickKit();
    kit.at(0, 0, 0, 4.2, 0, spark => drawSpark(spark, world));
    this.spark = this.bricks.build(kit);
    this.root.add(this.spark);
    this.apply(STANDING, 0);
  }

  apply(pose: Pose, time: number): void {
    this.seconds += time;
    this.spark.position.y = 5.6 + Math.sin(this.seconds * 0.9) * 0.35 + pose.lift * HERO_HEIGHT;
    this.spark.rotation.set(pose.chest[0] + pose.head[0] * 0.5, pose.head[1] + pose.chest[1] + pose.hips[1], pose.head[2] + pose.chest[2] + pose.hips[2], 'YXZ');
    this.power = pose.feet;
  }

  getThrusters(): Thruster[] {
    if (this.power < 0.02) return [];
    this.root.updateWorldMatrix(true, true);
    return [{ at: new THREE.Vector3(0, 2.6, 0).applyMatrix4(this.root.matrixWorld), direction: new THREE.Vector3(0, -1, 0).transformDirection(this.root.matrixWorld), power: this.power }];
  }

  setGlow(): void {}

  dispose(): void {
    this.bricks.dispose();
    this.root.removeFromParent();
  }
}
