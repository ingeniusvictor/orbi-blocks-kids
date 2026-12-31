/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * De día a noche, y al espacio cuando un cohete sube mucho. De noche brillan las ventanas y todo
 * lo construido con FOTON, que es la energía de la luz. El cambio es suave y nada parpadea.
 */

import * as THREE from 'three';
import { createSkyDome, createStars, disposeDrawing } from '../multiverse/sky';

const RADIUS = 400;
const NIGHT = new THREE.Color('#141d4a');
const MOONLIGHT = new THREE.Color('#9db4ff');
const WINDOW_LIGHT = new THREE.Color('#ffc861');
/** Cuánto queda de cada luz de noche. */
const DIM = { ambient_light: 0.36, dir_light: 0.3, fill_light: 0.65 };
/** Planetas que se ven solo desde un cohete, con los colores de las energías: rumbo, altura, tamaño y anillo. */
const PLANETS: [color: string, turn: number, up: number, size: number, ring?: string][] = [
  ['#ff2bd6', -1.75, 0.3, 26, '#ffd60a'], ['#00e5ff', -0.7, 0.5, 15], ['#ff6a00', 0.45, 0.22, 20],
  ['#8b5cff', 1.5, 0.42, 24, '#a6ff00'], ['#00ffc6', 2.6, 0.3, 17]
];

/** Lámparas de verdad: pocas, junto a lo que se mira. Iluminar con todas frenaría una tableta. */
const LAMPS = 3;
const LAMP_REACH = 11;

/** Marca lo que brilla de noche. Las piezas iguales comparten material, así que basta con el prototipo. */
export function markNightLights(drawing: THREE.Object3D, isFoton: boolean, bodyColor: number): void {
  drawing.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    [part.material].flat().forEach((material: THREE.Material) => {
      if (!(material instanceof THREE.MeshStandardMaterial) || material.userData.night) return;
      const isGlass = material.transparent && material.opacity < 0.9;
      if (!isGlass && !(isFoton && material.color.getHex() === bodyColor)) return;
      material.userData.night = {
        glow: isGlass ? WINDOW_LIGHT : material.color.clone(), strength: isGlass ? 0.95 : 0.8,
        emissive: material.emissive.clone(), intensity: material.emissiveIntensity,
        opacity: material.opacity, shut: isGlass ? 0.92 : material.opacity
      };
    });
  });
}

/** `dark` va de 0, de día, a 1. */
export function lightUpAtNight(drawing: THREE.Object3D, dark: number): void {
  drawing.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    [part.material].flat().forEach((material: THREE.Material) => {
      const { night } = material.userData;
      if (!night) return;
      const own = material as THREE.MeshStandardMaterial;
      own.emissive.copy(night.emissive).lerp(night.glow, dark);
      own.emissiveIntensity = night.intensity + (night.strength - night.intensity) * dark;
      own.opacity = night.opacity + (night.shut - night.opacity) * dark;
    });
  });
}

export interface NightView {
  night: boolean;
  /** 1 cuando un cohete llegó al espacio. */
  space: number;
  /** Lo que se está mirando. */
  gaze: THREE.Vector3;
  /** Dónde hay piezas de FOTON. */
  lanterns: THREE.Vector3[];
  calm: boolean;
}

export class NightSky {
  /** Oscuridad de lo construido, sin contar el espacio. */
  dark = 0;
  /** Oscuridad del cielo: de noche o en el espacio. */
  sky = 0;
  private space = 0;
  private stale = true;
  private readonly root = new THREE.Group();
  private readonly dome = createSkyDome('#070b24', '#26357a', RADIUS);
  private readonly stars = createStars(420, RADIUS * 0.95, 2.4);
  private readonly moon = new THREE.Group();
  private readonly planets = new THREE.Group();
  private readonly lamps: THREE.PointLight[] = [];
  private lampSeconds = 0;
  /** Cada mundo trae su propia niebla. */
  private fog: object | null = null;
  private fogByDay = new THREE.Color();

  constructor(private readonly scene: THREE.Scene, withLamps: boolean) {
    this.root.name = 'night_sky';
    [this.dome.material, this.stars.material].flat().forEach(material => { (material as THREE.Material).transparent = true; });
    const paint = (color: string) => new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, depthWrite: false });
    const ball = new THREE.Mesh(new THREE.CircleGeometry(20, 40), paint('#fff4cf'));
    const craters = [[-6, 5, 4], [7, -3, 3], [2, 9, 2.2], [-3, -9, 2.8]].map(([x, y, size]) => {
      const crater = new THREE.Mesh(new THREE.CircleGeometry(size, 20), paint('#ecd9a0'));
      crater.position.set(x, y, 0.1);
      return crater;
    });
    this.moon.add(ball, ...craters);
    this.moon.position.set(-120, 150, -300);
    this.moon.lookAt(0, 0, 0);
    PLANETS.forEach(([color, turn, up, size, ring]) => {
      const planet = new THREE.Group();
      planet.position.set(Math.sin(turn) * 260, 70 + Math.tan(up) * 260, -Math.cos(turn) * 260);
      const look = (tone: string) => new THREE.MeshLambertMaterial({ color: tone, emissive: tone, emissiveIntensity: 0.35, fog: false, transparent: true });
      planet.add(new THREE.Mesh(new THREE.SphereGeometry(size, 28, 20), look(color)));
      if (ring) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(size * 1.55, size * 0.09, 10, 48), look(ring));
        band.rotation.set(1.25, 0.35, 0);
        planet.add(band);
      }
      planet.children.forEach(part => { part.raycast = () => {}; });
      this.planets.add(planet);
    });
    this.root.add(this.dome, this.stars, this.moon, this.planets);
    // Detrás de todo lo demás, y la luna delante de las estrellas
    this.dome.renderOrder = -0.9;
    this.stars.renderOrder = -0.8;
    this.moon.children.forEach((part, i) => { part.renderOrder = i === 0 ? -0.7 : -0.6; part.raycast = () => {}; });
    this.root.visible = false;
    scene.add(this.root);
    for (let i = 0; i < (withLamps ? LAMPS : 0); i++) {
      const lamp = new THREE.PointLight('#ffd98a', 0, LAMP_REACH, 1.4);
      lamp.visible = false;
      this.lamps.push(lamp);
      scene.add(lamp);
    }
  }

  /** Las luces de día cambian con el mundo: se vuelven a mezclar con la noche. */
  refresh(): void {
    this.stale = true;
  }

  /** Devuelve si la luz cambió y hay que repasar los dibujos. */
  update(time: number, { night, space, gaze, lanterns, calm }: NightView): boolean {
    const goal = Number(night);
    const before = this.dark;
    this.dark = calm ? goal : THREE.MathUtils.clamp(this.dark + Math.sign(goal - this.dark) * time * 0.9, Math.min(before, goal), Math.max(before, goal));
    const sky = Math.max(this.dark, space);
    const changed = this.stale || this.dark !== before;
    if (changed || sky !== this.sky || space !== this.space) {
      this.space = space;
      this.sky = sky;
      this.stale = false;
      this.applySky(sky, space);
      if (changed) this.applyLights();
    }
    this.moveLamps(time, gaze, lanterns);
    return changed;
  }

  private applySky(sky: number, space: number): void {
    const { scene } = this;
    this.root.visible = sky > 0.001;
    const opacity = THREE.MathUtils.smoothstep(sky, 0, 1);
    (this.dome.material as THREE.Material).opacity = opacity;
    (this.stars.material as THREE.Material).opacity = Math.max(0, opacity * 1.6 - 0.6);
    this.moon.children.forEach(part => { ((part as THREE.Mesh).material as THREE.Material).opacity = opacity; });
    this.planets.visible = space > 0.02;
    this.planets.traverse(part => { if (part instanceof THREE.Mesh) part.material.opacity = THREE.MathUtils.smoothstep(space, 0.2, 1); });
    if (scene.fog) {
      if (this.fog !== scene.fog) [this.fog, this.fogByDay] = [scene.fog, scene.fog.color.clone()];
      scene.fog.color.copy(this.fogByDay).lerp(NIGHT, sky * 0.9);
    }
  }

  private applyLights(): void {
    Object.entries(DIM).forEach(([name, dim]) => {
      const light = this.scene.getObjectByName(name) as THREE.Light | undefined;
      const day = light?.userData.day as { color: THREE.Color; intensity: number } | undefined;
      if (!light || !day) return;
      light.color.copy(day.color).lerp(MOONLIGHT, this.dark * 0.75);
      light.intensity = day.intensity * (1 + (dim - 1) * this.dark);
    });
  }

  private moveLamps(time: number, gaze: THREE.Vector3, lanterns: THREE.Vector3[]): void {
    if (this.lamps.length === 0) return;
    const on = this.dark > 0.02;
    this.lampSeconds += time;
    if (on && (this.lampSeconds > 0.4 || !this.lamps[0].visible)) {
      this.lampSeconds = 0;
      const near = [...lanterns].sort((a, b) => a.distanceToSquared(gaze) - b.distanceToSquared(gaze));
      const chosen: THREE.Vector3[] = [];
      for (const place of near) {
        if (chosen.length === this.lamps.length) break;
        if (chosen.every(other => other.distanceTo(place) > 3)) chosen.push(place);
      }
      // Cada lámpara conserva su lugar mientras siga elegido: así no saltan de un lado a otro
      const free = chosen.filter(place => !this.lamps.some(lamp => lamp.userData.place === place));
      this.lamps.forEach(lamp => {
        if (chosen.includes(lamp.userData.place)) return;
        lamp.userData.next = free.shift() ?? null;
      });
    }
    this.lamps.forEach(lamp => {
      // Apagadas no se quitan de a una: cambiar cuántas luces hay obliga a rehacer todos los materiales
      lamp.visible = on;
      const { next } = lamp.userData;
      if (next !== undefined) {
        lamp.userData.level = Math.max(0, (lamp.userData.level ?? 0) - time * 4);
        if (lamp.userData.level === 0) {
          lamp.userData.place = next;
          lamp.userData.next = undefined;
          if (next) lamp.position.copy(next);
        }
      } else if (lamp.userData.place) lamp.userData.level = Math.min(1, (lamp.userData.level ?? 0) + time * 3);
      lamp.intensity = (lamp.userData.level ?? 0) * this.dark * 26;
    });
  }

  dispose(): void {
    this.root.removeFromParent();
    this.lamps.forEach(lamp => { lamp.removeFromParent(); lamp.dispose(); });
    disposeDrawing(this.root);
  }
}
