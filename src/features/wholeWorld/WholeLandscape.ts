/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que hay sobre un mundo entero: lugares, bosques y su héroe, al mismo nivel que lo construido.
 * El paisaje siempre cede: desaparece de donde se construye y de delante de quien mira.
 */

import * as THREE from 'three';
import { BrickKit, BrickSet, createRandom, Layer } from '../multiverse/brickKit';
import { LANDMARKS } from '../multiverse/landmarks';
import { createSkyDome, createStars, disposeDrawing } from '../multiverse/sky';
import { getPortalByWorldId } from '../multiverse/worlds';
import { drawHill, getSceneryId, SCENERY } from '../multiverse/WorldLandscape';
import { getHeart, WORLD_COLUMNS, WORLD_ROWS } from './wholeWorld';
import { getWorldFloor } from './worldFloor';
import { HeroCompany, LivingHero } from '../heroes/livingHero';
import { HeightMap } from '../heroes/heroPlaces';
import { WorldHero } from './WorldHero';

const SKY_RADIUS = 420;
/** Media medida del terreno de un lugar. */
const PLOT = { x: 6.5, z: 5 };
/** Alrededor del centro queda libre para construir. */
const ROOM = 2;
/** Cuánto se separa del centro lo primero que se ve al fondo. */
const BEHIND = 8;

/** Alto del héroe con su pedestal. Su modelo puede no haber llegado todavía. */
const HERO_TOP = 14.5;

/** Alto de un lugar cualquiera. */
const TALLEST = 9;

export interface Spot { x: number; z: number }
/** Lo que pasa mientras se mira el mundo. */
export interface WorldMoment {
  /** Se está llegando volando: nada se aparta. */
  flying?: boolean;
  /** Se está llegando: el héroe espera para saludar. */
  arriving?: boolean;
  company?: HeroCompany | null;
}

interface Plot extends Spot { group: THREE.Group; halfX: number; halfZ: number; top: number; built: boolean; shown: number }

/** Dónde van el lugar emblemático y el héroe: al fondo, a los lados de la mirada. */
export function getStage(worldId: string): { landmark: Spot; hero: Spot } {
  const z = -getHeart(worldId).rows / 2 - BEHIND;
  return { landmark: { x: -11, z }, hero: { x: 11, z } };
}

/** Volver a un mundo ya visto en esta sesión: solo el saludo del héroe. */
export const ARRIVAL_MS = 2600;
/** La primera vez se llega volando sobre todo el mundo. */
export const FLIGHT_MS = 5500;

export interface CameraView { position: THREE.Vector3; target: THREE.Vector3 }

/**
 * Vuelo de dron: desde muy alto se ve el mundo entero, se rodea bajando, se pasa frente al héroe
 * y se termina justo en `end`, donde se construye. `progress` va de 0 a 1.
 */
export function createFlight(worldId: string, screenAspect: number, end: CameraView): (progress: number) => CameraView {
  // Una pestaña oculta aún no tiene medida, y sin un número no hay recorrido
  const aspect = Number.isFinite(screenAspect) && screenAspect > 0 ? screenAspect : 1;
  const { hero } = getStage(worldId);
  // En vertical cabe menos a los lados: se mira desde más lejos
  const away = THREE.MathUtils.clamp(1.25 / aspect, 1, 1.55);
  const greeting = getArrivalView(worldId, aspect);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-46 * away, 44 * away, 58 * away), new THREE.Vector3(6, 36 * away, 60 * away),
    new THREE.Vector3(40, 23, 28), new THREE.Vector3(hero.x + 7, 11, hero.z + 27), greeting.position.clone().setX(hero.x - 2), end.position.clone()
  ], false, 'centripetal');
  const gaze = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4, 0, 2), new THREE.Vector3(0, 0, -2), new THREE.Vector3(2, 2, -8),
    new THREE.Vector3(hero.x, 7, hero.z), new THREE.Vector3(hero.x - 1, 5.5, hero.z), end.target.clone()
  ], false, 'centripetal');
  return progress => {
    const t = THREE.MathUtils.clamp(progress, 0, 1);
    // Arranca suave y va frenando: sin tirones entre tramos, y con calma frente al héroe
    const started = t < 0.15 ? t * t / 0.2775 : (t - 0.075) / 0.925;
    const travelled = 1 - (1 - started) ** 1.5;
    const along = path.getUtoTmapping(travelled, 0);
    return { position: path.getPoint(along), target: gaze.getPoint(along) };
  };
}

/** Desde dónde se ve al héroe entero al llegar. En vertical cabe menos a los lados: solo él. */
export function getArrivalView(worldId: string, aspect: number): { position: THREE.Vector3; target: THREE.Vector3 } {
  const { hero, landmark } = getStage(worldId);
  const x = aspect > 1 ? (hero.x * 2 + landmark.x) / 3 : hero.x;
  return { position: new THREE.Vector3(x, 8, hero.z + 27), target: new THREE.Vector3(x, 6.5, hero.z) };
}

/** Para conversar: el héroe arriba y sitio abajo para su ventana. `sideways`, en un celular acostado: a un lado. */
export function getTalkView(worldId: string, width: number, height: number, sideways = false): { position: THREE.Vector3; target: THREE.Vector3 } {
  const { hero } = getStage(worldId);
  if (sideways) return { position: new THREE.Vector3(hero.x - 7, 8, hero.z + 24), target: new THREE.Vector3(hero.x - 7, 7, hero.z) };
  // Más alta que ancha: se aleja para que quepan los brazos y las alas. Con poco alto la ventana tapa casi todo: queda su cara
  const away = 34 * Math.max(1, 0.85 / (width / height));
  const low = height < 600 ? 1 : width < 480 ? -1.4 : 2.2;
  return { position: new THREE.Vector3(hero.x, 7, hero.z + away), target: new THREE.Vector3(hero.x, low, hero.z) };
}

/** Terrenos libres, repartidos por todo el mundo y sin pisar calles, ríos ni el centro. */
export function findPlots(worldId: string): Spot[] {
  const { cells, columns, rows } = getWorldFloor(worldId);
  const heart = getHeart(worldId);
  const { landmark, hero } = getStage(worldId);
  const taken: Spot[] = [landmark, hero];
  const isFree = (x: number, z: number) => {
    if (Math.abs(x) < heart.columns / 2 + ROOM + PLOT.x && Math.abs(z) < heart.rows / 2 + ROOM + PLOT.z) return false;
    if (taken.some(other => Math.abs(other.x - x) < PLOT.x * 2 + 1 && Math.abs(other.z - z) < PLOT.z * 2 + 1.5)) return false;
    let smooth = 0;
    for (let row = Math.floor(z - PLOT.z + rows / 2); row < z + PLOT.z + rows / 2; row++) {
      for (let column = Math.floor(x - PLOT.x + columns / 2); column < x + PLOT.x + columns / 2; column++) {
        if (row < 0 || column < 0 || row >= rows || column >= columns) return false;
        if (cells[row * columns + column].smooth) smooth++;
      }
    }
    return smooth < 6;
  };
  const spots: Spot[] = [];
  for (let z = -rows / 2 + PLOT.z + 1; z < rows / 2 - PLOT.z; z += 2) for (let x = -columns / 2 + PLOT.x + 1; x < columns / 2 - PLOT.x; x += 1.5) {
    if (!isFree(x, z)) continue;
    spots.push({ x, z });
    taken.push({ x, z });
  }
  return spots;
}

export class WholeLandscape {
  readonly group = new THREE.Group();
  readonly horizon: string;
  readonly sceneryId: string;
  readonly hero: WorldHero;
  private readonly bricks = new BrickSet(undefined, true);
  private readonly backdrop = new THREE.Group();
  private readonly farGround: THREE.Mesh;
  private readonly plots: Plot[] = [];
  private seconds = 0;
  private settled = false;
  private readonly heights = new HeightMap(WORLD_COLUMNS, WORLD_ROWS);

  constructor(readonly worldId: string) {
    this.sceneryId = getSceneryId(worldId);
    const scenery = SCENERY[this.sceneryId];
    this.horizon = scenery.horizon;
    this.group.name = 'world_landscape';
    this.farGround = this.createFarGround(scenery.ground, scenery.horizon);
    this.backdrop.add(createSkyDome(scenery.top, scenery.horizon, SKY_RADIUS), this.farGround);
    if (scenery.stars) this.backdrop.add(createStars(260, SKY_RADIUS * 0.95, 2.2));
    this.group.add(this.backdrop);

    const random = createRandom(41 + this.sceneryId.length * 7 + this.sceneryId.charCodeAt(0));
    const { landmark, hero } = getStage(worldId);
    const portal = getPortalByWorldId(worldId)!;
    this.hero = new WorldHero(portal, undefined, hero, this.heights.getTop);
    this.group.add(this.hero.living.group);
    this.addPlot(hero, 4.5, 3.5, this.hero.root);
    this.addPlot(landmark, 7.5, 6, this.draw(kit => kit.at(0, 0, 0, 1.4, 0, LANDMARKS[this.sceneryId])));
    findPlots(worldId).forEach(spot => this.addPlot(spot, PLOT.x, PLOT.z, this.draw(kit =>
      kit.at(0, 0, 0, 0.9, 0, plot => (scenery.wild ?? scenery.filler)(plot, random)))));

    // Los cerros cierran el horizonte, ya fuera de lo que se puede construir
    const hills = new BrickKit();
    for (let i = 0; i < 34; i++) {
      const angle = (i / 34) * Math.PI * 2;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      const edge = Math.min(WORLD_COLUMNS / 2 / Math.abs(x || 1e-6), WORLD_ROWS / 2 / Math.abs(z || 1e-6));
      const size = 4.5 + random() * 4;
      const away = edge + size * 1.6 + random() * 5;
      drawHill(hills, x * away, z * away, size, scenery.hills[Math.floor(random() * scenery.hills.length)]);
    }
    this.group.add(this.bricks.build(hills));
    this.makeRoom([]);
  }

  /** El héroe, con todo lo que sabe hacer. */
  get living(): LivingHero {
    return this.hero.living;
  }

  private draw(paint: (kit: BrickKit) => void): THREE.Group {
    const kit = new BrickKit(new Layer());
    paint(kit);
    return this.bricks.build(kit);
  }

  private addPlot({ x, z }: Spot, halfX: number, halfZ: number, group: THREE.Group): void {
    group.position.set(x, 0, z);
    this.group.add(group);
    const { max } = new THREE.Box3().setFromObject(group);
    // El modelo del héroe llega después
    const top = group === this.hero.root ? HERO_TOP : Number.isFinite(max.y) ? max.y : TALLEST;
    this.plots.push({ x, z, halfX, halfZ, top, group, built: false, shown: 1 });
  }

  /** `areas` es lo que ocupan las piezas en la escena: `x` es lo ancho e `y` lo profundo. `tops`, hasta dónde llegan. */
  makeRoom(areas: THREE.Box2[], tops: number[] = []): void {
    this.plots.forEach(plot => {
      const land = new THREE.Box2(
        new THREE.Vector2(plot.x - plot.halfX, plot.z - plot.halfZ), new THREE.Vector2(plot.x + plot.halfX, plot.z + plot.halfZ)
      );
      plot.built = areas.some(area => area.intersectsBox(land));
    });
    // Su propio pedestal no le estorba
    this.heights.fill([
      ...areas.map((box, i) => ({ box, top: tops[i] ?? 0 })),
      ...this.plots.filter(({ built, group }) => !built && group !== this.hero.root).map(({ x, z, halfX, halfZ, top }) => ({
        box: new THREE.Box2(new THREE.Vector2(x - halfX, z - halfZ), new THREE.Vector2(x + halfX, z + halfZ)), top
      }))
    ]);
  }

  /** Lo que hay que esquivar volando, en casillas. Lo que cedió su lugar a una construcción no cuenta. */
  getObstacles(): { polygon: { x: number; y: number }[]; top: number }[] {
    return this.plots.filter(plot => !plot.built).map(({ x, z, halfX, halfZ, top }) => ({
      polygon: [[-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ]]
        .map(([dx, dy]) => ({ x: x + dx + WORLD_COLUMNS / 2, y: z + dy + WORLD_ROWS / 2 })),
      top
    }));
  }

  /** `target`: lo que se está mirando. Solo se aparta lo que queda delante de eso, y nada mientras se llega volando. */
  update(elapsed: number, camera: THREE.Camera, calm: boolean, target: THREE.Vector3, { flying = false, arriving = false, company = null }: WorldMoment = {}): void {
    if (!calm) this.seconds += elapsed;
    this.bricks.animate(this.seconds);
    this.hero.update(this.seconds);
    const { x, y, z } = camera.position;
    const reach = Math.hypot(target.x - x, target.z - z) || 1e-6;
    const [dx, dz] = [(target.x - x) / reach, (target.z - z) / reach];
    this.plots.forEach(plot => {
      const [px, pz] = [plot.x - x, plot.z - z];
      const along = px * dx + pz * dz;
      const aside = Math.abs(px * dz - pz * dx);
      const inWay = along > -plot.halfX && along < reach - plot.halfZ && aside < plot.halfX + 2 + along * 0.45;
      // Desde muy arriba se mira por encima de todo
      const over = y * (1 - along / reach) > TALLEST;
      const wanted = plot.built || (inWay && !over && !flying) ? 0 : 1;
      plot.shown = calm || !this.settled ? wanted : THREE.MathUtils.damp(plot.shown, wanted, 7, elapsed);
      plot.group.visible = plot.shown > 0.02;
      plot.group.scale.setScalar(Math.max(0.001, plot.shown));
    });
    this.settled = true;
    const home = this.plots.find(({ group }) => group === this.hero.root)!.shown;
    this.living.update(elapsed, { camera, target, calm, home: home > 0.02 ? home : 0, arriving, company });
  }

  /** Si el dedo toca al héroe, esté donde esté. */
  isHeroTouched(ray: THREE.Ray): boolean {
    return this.living.isTouched(ray);
  }

  /** El suelo lejano no recibe luz, así que se oscurece aparte. `dark` va de 0 a 1. */
  setDark(dark: number): void {
    (this.farGround.material as THREE.MeshBasicMaterial).color.setRGB(1 - 0.96 * dark, 1 - 0.94 * dark, 1 - 0.82 * dark);
  }

  dispose(): void {
    disposeDrawing(this.backdrop);
    this.hero.dispose();
    this.bricks.dispose();
    this.group.removeFromParent();
  }

  /** Lo que se ve más allá del borde. Recibe la misma luz que el suelo y se pierde en el horizonte. */
  private createFarGround(ground: string, horizon: string): THREE.Mesh {
    const geometry = new THREE.RingGeometry(0.1, SKY_RADIUS, 48, 24);
    const position = geometry.getAttribute('position');
    const [near, far, mixed] = [new THREE.Color(ground), new THREE.Color(horizon), new THREE.Color()];
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const away = Math.hypot(position.getX(i), position.getY(i));
      mixed.copy(near).lerp(far, THREE.MathUtils.smoothstep(away, 65, 240)).toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.3;
    mesh.raycast = () => {};
    return mesh;
  }
}
