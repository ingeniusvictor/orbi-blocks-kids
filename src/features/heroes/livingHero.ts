/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Un héroe con vida propia. En su pedestal saluda, piensa y baila; cada tanto despega y vuela por
 * el mundo para mirar lo que se construye, y acompaña a ENERGY cuando sale a pasear, manejar o
 * volar. Si se lo toca, vuelve a enseñar. Nunca se pone delante de lo que se hace ni pide nada.
 */

import * as THREE from 'three';
import { EnergyShow } from './energyShow';
import { HERO_HEIGHT, HeroBody } from './heroBody';
import { chooseSpot, GetTop, isWellPlaced, Sight } from './heroPlaces';
import { HeroMotion, MotionName, Vec } from './heroPose';
import { HeroTrail } from './heroTrail';

/** Algo que se dice en voz alta. */
export type HeroMoment = 'hello' | 'praise' | 'fact' | 'invite';

/** Lo que se acaba de construir. `big`: una figura entera o muchas piezas. */
export interface HeroNews extends Sight { big: boolean }

/** A quién acompaña mientras se juega. */
export interface HeroCompany { kind: 'walk' | 'drive' | 'fly'; at: THREE.Vector3 }

export interface HeroScene {
  camera: THREE.Camera;
  /** Hacia dónde se mira. */
  target: THREE.Vector3;
  /** Con movimiento reducido no vuela ni hace gestos. */
  calm: boolean;
  /** Cuánto se ve su pedestal, de 0 a 1: se aparta si se construye encima o si tapa. */
  home: number;
  /** Se está llegando al mundo: espera de pie para saludar. */
  arriving: boolean;
  company: HeroCompany | null;
}

const CENTER = HERO_HEIGHT * 0.46;
/** De qué tamaño se lo ve volando. En su pedestal es un gigante. */
export const FLY_SIZE = 0.4;
/** Al lado de ENERGY es todavía más chico, para no taparle el camino. */
const COMPANY = {
  walk: { size: 0.19, ahead: 4.4, beside: 2.6, above: 2.3 },
  drive: { size: 0.27, ahead: 4.5, beside: 4.6, above: 3.8 },
  fly: { size: 0.3, ahead: 7, beside: 7, above: 4.6 }
};
const SPEED = 17;
const HURRY = 62;
const LEAN = 1.15;
const HOME_GESTURES: MotionName[] = ['look', 'wave', 'think', 'proud', 'stretch', 'dance', 'look', 'clap'];
const AIR_GESTURES: MotionName[] = ['point', 'think', 'watch', 'look', 'point'];

/** Cuánto pasa entre una cosa y otra, en segundos. */
const TIMES = { firstFlight: 7, rest: 14, tour: 75, stay: 11, praise: 80, fact: 85, idle: 45, invite: 170 };

type Mode = 'home' | 'launch' | 'air' | 'land';

const easeOut = (t: number) => 1 - (1 - Math.min(1, t)) ** 3;

export class LivingHero {
  readonly group = new THREE.Group();
  /** Cuándo habla y de qué. */
  onMoment: (moment: HeroMoment) => void = () => {};
  /** Qué tan fuerte suena su voz ahora, de 0 a 1. */
  getVoice: () => number = () => 0;

  private readonly figure = new THREE.Group();
  private readonly lean = new THREE.Group();
  private readonly trail: HeroTrail;
  private readonly show: EnergyShow;
  private readonly motion = new HeroMotion();
  private readonly home: THREE.Vector3;
  private readonly at: THREE.Vector3;
  private readonly speed = new THREE.Vector3();
  private body: HeroBody | null = null;
  private grown = 0;
  private mode: Mode = 'home';
  private clock = 0;
  private size = 1;
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private gestureAt = 2.5;
  private leaveAt = TIMES.firstFlight;
  private tookOffAt = 0;
  private spot: { at: THREE.Vector3; look: THREE.Vector3; sight: Sight | null; until: number; arrived: boolean; checkAt: number } | null = null;
  private news: HeroNews | null = null;
  private works: HeroNews[] = [];
  private changedAt = 0;
  private lesson: number | null = null;
  private turn = 0;
  private companySide = 1;
  private companySwap = 0;
  private spoke: Record<HeroMoment, number> = { hello: -Infinity, praise: -Infinity, fact: 0, invite: 0 };
  private greeted = false;

  /** `home`: el centro de su pedestal y el alto donde pisa. */
  constructor(worldId: string, color: string, home: THREE.Vector3, private readonly getTop: GetTop) {
    this.home = home.clone().setY(home.y + CENTER);
    this.at = this.home.clone();
    this.trail = new HeroTrail(color);
    this.show = new EnergyShow(worldId);
    this.show.mesh.position.copy(home);
    this.lean.rotation.order = 'YXZ';
    this.figure.add(this.lean);
    this.group.add(this.figure, this.trail.group, this.show.mesh);
    this.group.name = 'living_hero';
  }

  /** Su cuerpo puede llegar después: el modelo tarda en bajar. Aparece creciendo. */
  setBody(body: HeroBody): void {
    this.body?.dispose();
    this.body = body;
    this.grown = 0;
    body.root.position.y = -CENTER;
    this.lean.add(body.root);
  }

  get isVisible(): boolean {
    return this.body !== null && this.figure.visible;
  }

  /** ¿En qué anda? Para las pruebas y para saber si puede tocarse. */
  get state(): Mode {
    return this.mode;
  }

  /** Dónde flota su globo de palabras. */
  getHead(): THREE.Vector3 {
    return this.at.clone().setY(this.at.y + HERO_HEIGHT * 0.56 * this.size);
  }

  isTouched(ray: THREE.Ray): boolean {
    if (!this.isVisible || this.size < 0.05) return false;
    // En el aire es chico: se agranda lo que cuenta para un dedo de cuatro años
    const [wide, high] = [4.5 * this.size + (this.size < 0.7 ? 0.9 : 0), HERO_HEIGHT * 0.5 * this.size + (this.size < 0.7 ? 0.9 : 0.6)];
    const half = new THREE.Vector3(wide, high, this.mode === 'home' ? 3 : wide);
    return ray.intersectsBox(new THREE.Box3(this.at.clone().sub(half), this.at.clone().add(half)));
  }

  /** Avisa lo nuevo, y todo lo que hay para ir a mirar. */
  notice(news: HeroNews | null, works: HeroNews[]): void {
    this.works = works;
    this.changedAt = this.clock;
    if (!news) return;
    this.news = news;
    // Si está cerca de despegar, no espera más
    if (this.mode === 'home') this.leaveAt = Math.min(this.leaveAt, this.clock + 1.5);
  }

  /** La ventana de su lección que se ve, o `null` si no está enseñando. */
  setLesson(page: number | null): void {
    if (page === this.lesson) return;
    const starting = this.lesson === null;
    this.lesson = page;
    if (page === null) {
      this.leaveAt = this.clock + 5;
      this.gestureAt = this.clock + 1;
      if (this.mode === 'home') this.motion.play('stand');
      return;
    }
    this.spot = null;
    if (this.mode !== 'home') return;
    this.motion.play(starting ? 'wave' : page % 2 ? 'explain' : 'talk');
  }

  update(elapsed: number, scene: HeroScene): void {
    const time = Math.min(elapsed, 0.05);
    this.clock += time;
    if (!this.body) return;
    this.grown = scene.calm ? 1 : Math.min(1, this.grown + time / 0.5);
    this.show.update(time, this.lesson !== null && this.mode === 'home', scene.calm);
    this.show.mesh.scale.setScalar(Math.max(0.001, scene.home));
    if (scene.calm) return this.stayStill(scene);
    if (this.mode === 'home') this.beHome(scene);
    else if (this.mode === 'launch') this.takeOff(time);
    else if (this.mode === 'land') this.touchDown();
    else this.beInTheAir(time, scene);
    this.place(time, scene);
  }

  dispose(): void {
    this.body?.dispose();
    this.trail.dispose();
    this.show.dispose();
    this.group.removeFromParent();
  }

  private stayStill(scene: HeroScene): void {
    this.mode = 'home';
    this.at.copy(this.home);
    this.speed.set(0, 0, 0);
    this.size = 1;
    this.yaw = this.pitch = this.roll = 0;
    this.trail.clear();
    this.motion.play('stand', false);
    this.body!.apply(this.motion.update(1, [0, 0, 1]), 0);
    this.body!.setGlow(0);
    this.arrange(scene.home);
  }

  private say(moment: HeroMoment): void {
    this.spoke[moment] = this.clock;
    // Después de hablar deja pasar un rato, sea lo que sea que haya dicho
    if (moment !== 'fact') this.spoke.fact = Math.max(this.spoke.fact, this.clock - TIMES.fact + 40);
    this.onMoment(moment);
  }

  private beHome(scene: HeroScene): void {
    const { motion, clock } = this;
    if (this.lesson !== null) {
      if (motion.done) motion.play(this.lesson % 2 ? 'explain' : 'talk');
      return;
    }
    if (scene.arriving || !this.greeted) {
      // De frente a quien llega, saludando con la mano
      if (!scene.arriving) this.greeted = true;
      if (motion.name !== 'wave' || motion.done) motion.play('wave');
      if (this.greeted) this.say('hello');
      this.leaveAt = clock + TIMES.firstFlight;
      this.gestureAt = clock + 3.4;
      return;
    }
    if (scene.company || clock >= this.leaveAt || scene.home < 0.05) {
      motion.play('launch');
      this.mode = 'launch';
      return;
    }
    if (motion.done) motion.play('stand');
    if (clock < this.gestureAt) return;
    motion.play(HOME_GESTURES[this.turn++ % HOME_GESTURES.length]);
    this.gestureAt = clock + 5.5;
  }

  private takeOff(time: number): void {
    if (this.motion.progress > 0.62) {
      this.speed.y = Math.min(24, this.speed.y + 70 * time);
      this.at.addScaledVector(this.speed, time);
    }
    if (!this.motion.done) return;
    this.mode = 'air';
    this.tookOffAt = this.clock;
    this.spot = null;
    this.motion.play('fly');
  }

  private touchDown(): void {
    if (this.lesson !== null && this.motion.progress > 0.75) this.motion.play('wave');
    else if (!this.motion.done) return;
    else this.motion.play('stand');
    this.mode = 'home';
    this.leaveAt = this.clock + TIMES.rest;
    this.gestureAt = this.clock + 1.5;
  }

  private beInTheAir(time: number, scene: HeroScene): void {
    const { at, home, clock } = this;
    const goingHome = this.lesson !== null || scene.arriving || (!scene.company && scene.home > 0.95 && clock - this.tookOffAt > TIMES.tour && !this.news);
    if (goingHome) {
      const flat = Math.hypot(at.x - home.x, at.z - home.z);
      // Llega por arriba y cae de pie
      const goal = home.clone().setY(home.y + Math.min(7, flat * 0.45));
      // Si se construyó en su lugar, enseña flotando delante
      if (scene.home < 0.05) goal.z += 7;
      if (scene.home < 0.05) goal.y = Math.max(goal.y, this.getTop(goal.x, goal.z, 4) + CENTER + 0.8);
      this.steer(time, goal, this.lesson !== null ? HURRY : SPEED * 1.2, this.lesson !== null ? 7 : 3.2);
      if (at.distanceTo(home) < 1.1 && scene.home > 0.05) {
        at.copy(home);
        this.speed.set(0, 0, 0);
        this.mode = 'land';
        this.motion.play('land');
      }
      this.pose(scene, scene.camera.position);
      return;
    }
    if (scene.company) return this.accompany(time, scene, scene.company);
    if (this.news || !this.spot || clock > this.spot.until || (this.spot.arrived && this.spot.sight && clock > this.spot.checkAt && !isWellPlaced(this.spot.at, this.spot.sight, scene.camera))) this.chooseNext(scene);
    const spot = this.spot!;
    this.steer(time, spot.at, SPEED, 2.6);
    if (!spot.arrived && at.distanceTo(spot.at) < 1.6) {
      spot.arrived = true;
      spot.until = clock + (spot.sight ? TIMES.stay : 0.2);
      this.gestureAt = clock + 2;
      if (spot.sight) this.arriveAt(spot.sight as HeroNews);
    }
    this.pose(scene, spot.look);
  }

  /** Lo que hace al llegar a mirar algo. Habla poco: casi siempre solo mira. */
  private arriveAt(sight: HeroNews): void {
    const { clock, spoke } = this;
    if (sight.big && clock - spoke.praise > TIMES.praise) {
      this.motion.play('clap');
      this.say('praise');
    } else if (sight.big) this.motion.play('cheer');
    else if (clock - this.changedAt > TIMES.idle && clock - Math.max(spoke.invite, spoke.hello) > TIMES.invite) {
      this.motion.play('point');
      this.say('invite');
    } else if (clock - spoke.fact > TIMES.fact) {
      this.motion.play('point');
      this.say('fact');
    } else this.motion.play('watch');
  }

  private chooseNext({ camera, target }: HeroScene): void {
    const { clock } = this;
    this.turn++;
    const fresh = this.news;
    this.news = null;
    const ground: HeroNews = { at: target.clone().setY(1), radius: 2, big: false };
    let sight: HeroNews | null = fresh;
    // Cada tanto da una vuelta grande por el mundo antes de volver a mirar
    if (!sight && this.turn % 3 === 0) {
      const angle = this.turn * 2.4;
      const at = target.clone().add(new THREE.Vector3(Math.cos(angle) * 17, 0, Math.sin(angle) * 11 - 7));
      at.y = this.getTop(at.x, at.z, 3) + 9;
      this.spot = { at, look: target.clone(), sight: null, until: clock + 5, arrived: false, checkAt: 0 };
      return;
    }
    if (!sight && this.works.length > 0 && clock - this.changedAt > 14) {
      // Solo lo que está a la vista: no se va a mirar lo que nadie ve
      const inView = this.works.filter(({ at }) => { const { x, y, z } = at.clone().project(camera); return Math.abs(x) < 0.8 && Math.abs(y) < 0.8 && z < 1; });
      sight = inView.length > 0 ? { ...inView[this.turn % inView.length], big: false } : null;
    }
    sight ??= this.works.length > 0 && clock - this.changedAt < 25 ? { ...(this.works.at(-1)!), big: false } : ground;
    this.spot = { at: chooseSpot(sight, camera, this.getTop, this.turn), look: sight.at.clone(), sight, until: clock + TIMES.stay + 5, arrived: false, checkAt: clock + 3 };
  }

  /** Vuela al lado de ENERGY, adelante y a un costado de lo que se mira: así siempre se lo ve. */
  private accompany(time: number, scene: HeroScene, { kind, at }: HeroCompany): void {
    if (this.clock > this.companySwap) {
      this.companySwap = this.clock + 13;
      this.companySide *= -1;
      if (this.motion.name === 'fly') this.motion.play('loop');
    }
    const forward = at.clone().sub(scene.camera.position).setY(0);
    if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
    forward.normalize();
    const side = new THREE.Vector3(-forward.z, 0, forward.x).multiplyScalar(this.companySide);
    const { ahead, beside, above } = COMPANY[kind];
    const goal = at.clone().addScaledVector(forward, ahead).addScaledVector(side, beside).setY(at.y + above);
    this.steer(time, goal, 34, 4);
    this.spot = null;
    if (this.clock - this.spoke.fact > TIMES.fact && this.at.distanceTo(goal) < 4) this.say('fact');
    this.pose(scene, at);
  }

  private steer(time: number, goal: THREE.Vector3, most: number, grip: number): void {
    const { at, speed } = this;
    const wanted = goal.clone().sub(at);
    const far = wanted.length();
    wanted.multiplyScalar(far > 1e-4 ? Math.min(most, far * (most > 40 ? 3.6 : 1.9)) / far : 0);
    speed.set(
      THREE.MathUtils.damp(speed.x, wanted.x, grip, time), THREE.MathUtils.damp(speed.y, wanted.y, grip, time), THREE.MathUtils.damp(speed.z, wanted.z, grip, time)
    );
    at.addScaledVector(speed, time);
    // Mira un poco más adelante y sube antes de llegar a un techo
    const nearHome = Math.hypot(at.x - this.home.x, at.z - this.home.z) < 5 && goal.distanceTo(this.home) < 8;
    if (nearHome) return;
    const clear = Math.max(...[0, 0.3, 0.6].map(ahead => this.getTop(at.x + speed.x * ahead, at.z + speed.z * ahead, 1.6))) + CENTER * this.size + 0.9;
    if (at.y >= clear) return;
    at.y = THREE.MathUtils.damp(at.y, clear, 7, time);
    speed.y = Math.max(speed.y, 0);
  }

  /** Postura en el aire: rápido va acostado y despacio, de pie mirando. */
  private pose(scene: HeroScene, look: THREE.Vector3): void {
    if (this.mode !== 'air') return;
    const { motion, clock } = this;
    const fast = Math.hypot(this.speed.x, this.speed.z) > (motion.name === 'fly' || motion.name === 'loop' ? 5 : 7.5);
    if (fast) {
      if (motion.name !== 'fly' && !(motion.name === 'loop' && !motion.done)) motion.play('fly');
      return;
    }
    const gesturing = motion.name !== 'fly' && motion.name !== 'loop' && !motion.done && motion.name !== 'hover' && motion.name !== 'watch';
    if (gesturing) return;
    if (this.lesson !== null) {
      if (motion.name === 'fly' || motion.name === 'loop' || motion.done) motion.play('hover');
      return;
    }
    if (motion.name === 'fly' || motion.name === 'loop' || motion.done) motion.play(look.distanceTo(this.at) < 16 && this.turn % 2 ? 'watch' : 'hover');
    if (clock < this.gestureAt || !this.spot?.arrived || !this.spot.sight) return;
    this.gestureAt = clock + 5;
    motion.play(AIR_GESTURES[this.turn++ % AIR_GESTURES.length]);
  }

  /** Lleva el cuerpo a donde va, lo inclina y prende el fuego. */
  private place(time: number, scene: HeroScene): void {
    const { at, speed, motion } = this;
    const flat = Math.hypot(speed.x, speed.z);
    const flying = this.mode === 'air' && (motion.name === 'fly' || motion.name === 'loop');
    const look = this.mode === 'air' && scene.company ? scene.camera.position.clone().lerp(scene.company.at, 0.6) : this.spot && this.mode === 'air' ? this.spot.look.clone().lerp(scene.camera.position, 0.35) : scene.camera.position;
    const goalYaw = this.mode === 'home' || this.mode === 'launch' || this.mode === 'land' ? 0
      : flying && flat > 1 ? Math.atan2(speed.x, speed.z) : Math.atan2(look.x - at.x, look.z - at.z);
    const off = Math.atan2(Math.sin(goalYaw - this.yaw), Math.cos(goalYaw - this.yaw));
    const turned = off * (1 - Math.exp(-(flying ? 5 : 4) * time));
    this.yaw += turned;
    const climb = Math.atan2(speed.y, Math.max(4, flat));
    this.pitch = THREE.MathUtils.damp(this.pitch, flying ? THREE.MathUtils.clamp(LEAN - climb * 0.8, 0.2, 1.75) : 0, 5, time);
    this.roll = THREE.MathUtils.damp(this.roll, flying && time > 0 ? THREE.MathUtils.clamp(-turned / time * 0.32, -0.8, 0.8) : 0, 4, time);
    const airborne = this.mode === 'air';
    const wanted = airborne ? (scene.company ? COMPANY[scene.company.kind].size : this.lesson !== null || scene.arriving ? 1 : FLY_SIZE) : 1;
    this.size = THREE.MathUtils.damp(this.size, wanted, this.mode === 'land' ? 9 : 2.6, time);
    if (this.mode === 'home') this.size = THREE.MathUtils.damp(this.size, 1, 9, time);

    const around = motion.name === 'loop' ? -easeOut(motion.progress) * Math.PI * 2 : 0;
    this.lean.rotation.set(this.pitch + (this.mode === 'air' ? around : 0), this.yaw, this.roll);
    const aim = this.getAim(this.mode === 'air' && this.spot?.sight ? this.spot.look : scene.camera.position);
    this.body!.apply(motion.update(time, aim), time);
    // En el aire es chico: brilla un poco más para no perderse contra el suelo
    this.body!.setGlow(Math.max(this.getVoice(), this.mode === 'air' ? 0.4 : 0));
    // En su pedestal ocupa su lugar; en el aire ya no depende de que se vea
    this.arrange(airborne ? 1 : scene.home);
    const thrusters = this.figure.visible ? this.body!.getThrusters() : [];
    const ground = airborne ? this.getTop(at.x, at.z, 0.5) : 0;
    this.trail.update(time, thrusters, this.size * (airborne ? 1 : scene.home), speed.length(), at, ground, airborne ? 1 : 0);
  }

  private arrange(shown: number): void {
    const size = this.size * shown * easeOut(this.grown);
    this.figure.visible = size > 0.02;
    this.figure.scale.setScalar(Math.max(0.001, size));
    this.figure.position.copy(this.at);
    // Al achicarse en su lugar, los pies siguen en el pedestal
    if (this.mode !== 'air') this.figure.position.y -= CENTER * (1 - size);
  }

  /** Hacia dónde queda algo, visto por él. */
  private getAim(point: THREE.Vector3): Vec {
    const to = point.clone().sub(this.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw);
    return [to.x, to.y - 2 * this.size, to.z];
  }
}
