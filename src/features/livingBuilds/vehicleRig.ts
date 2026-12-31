/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Mueve por la escena los dibujos ya colocados de un vehículo. Nunca toca los datos de la
 * creación: al terminar, cada dibujo vuelve a su sitio exacto.
 */

import * as THREE from 'three';
import { rememberPlaces, RestPlaces, restorePlaces } from './drawings';
import { createDriveState, DriveInput, DriveState, DriveWorld, STEP, stepDrive } from './driveSimulation';
import { Rider } from './rider';
import { Seat } from './rides';
import { getTravellingBlockIds, Vehicle } from './vehicleAssembly';

export interface DrivingSession {
  vehicle: Vehicle;
  world: DriveWorld;
  input: { current: DriveInput };
  reducedMotion: boolean;
  /** Dónde va ENERGY, si conduce. */
  seat?: Seat;
  /** Desde dónde parte, si ya se había movido. Al terminar dice dónde quedó. */
  live?: { current: DriveState | null };
  /** Se llama en cada fotograma, para el sonido. */
  onFrame: (speed: number, bumped: boolean) => void;
}

interface Wheel { object: THREE.Object3D; radius: number; direction: number; steers: boolean }

/** Altura a la que ruedan las ruedas: sobre los botones de la mesa y no hundidas en ellos. */
const STUD_CLEARANCE = 0.2;
const LIFT_TIME = 0.35;
const MAX_FRAME_TIME = 0.1;

export class VehicleRig {
  state: DriveState;
  /** Un vehículo en marcha arrastra su sombra: se rehace en cada cuadro. */
  readonly shadowsStale = true;
  private readonly rider: Rider | null = null;
  private wheels: Wheel[] | null = null;
  private wheelOwners: THREE.Object3D[] = [];
  private lift = 0;
  private wheelClearance = 0;
  private pending = 0;
  private cameraReady = false;
  private readonly cameraTarget = new THREE.Vector3();

  constructor(
    private readonly session: DrivingSession,
    private readonly getPiece: (id: string) => THREE.Object3D | undefined,
    private readonly tableWidth: number,
    private readonly tableDepth: number,
    scene?: THREE.Object3D,
    private readonly rest: RestPlaces = new Map()
  ) {
    this.state = session.live?.current ?? createDriveState(session.vehicle);
    if (session.live?.current) this.lift = 1;
    rememberPlaces(getTravellingBlockIds(session.vehicle), getPiece, rest);
    if (session.seat && scene) {
      const { x, y, h } = session.seat;
      this.rider = new Rider(this.toScene(x, y).setY(h), session.vehicle.heading, session.reducedMotion);
      scene.add(this.rider.root);
    }
  }

  /** Los dibujos pueden rehacerse a mitad de camino (calidad, zonas): se vuelven a buscar. */
  private refreshWheels(): Wheel[] {
    const { vehicle } = this.session;
    const units = [vehicle, ...vehicle.wagons];
    const pieces = getTravellingBlockIds(vehicle)
      .map(this.getPiece)
      .filter((p): p is THREE.Object3D => p !== undefined);
    if (this.wheels && pieces.length === this.wheelOwners.length && pieces.every((p, i) => p === this.wheelOwners[i])) {
      return this.wheels;
    }
    this.wheelOwners = pieces;
    this.wheels = [];
    let lowest = 0;
    pieces.forEach(piece => {
      const unit = units.find(u => u.blockIds.includes(piece.userData.instanceId)) || vehicle;
      const forward = new THREE.Vector3(Math.cos(unit.heading), 0, Math.sin(unit.heading));
      const middle = this.toScene(unit.pivot.x, unit.pivot.y).addScaledVector(forward, unit.wheelbase / 2);
      piece.updateWorldMatrix(true, true);
      const toRest = piece.matrixWorld.clone().invert();
      const restPosition = this.rest.get(piece.userData.instanceId) || piece.position;
      piece.traverse(object => {
        if (!object.userData?.isMotionWheel) return;
        const local = new THREE.Matrix4().multiplyMatrices(toRest, object.parent!.matrixWorld);
        const center = object.position.clone().applyMatrix4(local).add(restPosition);
        const rolling = new THREE.Vector3(1, 0, 0).transformDirection(local).dot(forward);
        if (Math.abs(rolling) < 0.9) return;
        const radius = getWheelRadius(object);
        lowest = Math.min(lowest, center.y - radius);
        this.wheels!.push({
          object, radius, direction: Math.sign(rolling),
          steers: unit === vehicle && center.sub(middle).dot(forward) > 0.01
        });
      });
    });
    this.wheelClearance = -lowest;
    return this.wheels;
  }

  private toScene(x: number, y: number): THREE.Vector3 {
    return new THREE.Vector3(x - this.tableWidth / 2, 0, y - this.tableDepth / 2);
  }

  update(elapsed: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3): void {
    const { vehicle, world, input, reducedMotion, onFrame } = this.session;
    const time = Math.min(elapsed, MAX_FRAME_TIME);
    let bumped = false;
    this.pending += time;
    while (this.pending >= STEP) {
      const step = stepDrive(vehicle, this.state, input.current, world);
      this.state = step.state;
      bumped = bumped || step.bumped;
      this.pending -= STEP;
    }

    const wheels = this.refreshWheels();
    this.lift = Math.min(1, this.lift + time / LIFT_TIME);
    const height = (STUD_CLEARANCE + this.wheelClearance) * (this.lift * this.lift * (3 - 2 * this.lift));

    const position = this.toScene(this.state.x, this.state.y);
    const up = new THREE.Vector3(0, 1, 0);
    [vehicle, ...vehicle.wagons].forEach((unit, u) => {
      const pose = u === 0 ? this.state : this.state.wagons[u - 1];
      const turn = unit.heading - pose.heading;
      const from = this.toScene(unit.pivot.x, unit.pivot.y);
      const to = this.toScene(pose.x, pose.y);
      if (u === 0) this.rider?.follow(from, new THREE.Quaternion().setFromAxisAngle(up, turn), to.clone().setY(height));
      unit.blockIds.forEach(id => {
        const piece = this.getPiece(id);
        const rest = this.rest.get(id);
        if (!piece || !rest) return;
        piece.position.copy(rest).sub(from).applyAxisAngle(up, turn).add(to);
        piece.position.y += height;
        piece.rotation.y = turn;
      });
    });
    wheels.forEach(({ object, radius, direction, steers }) => {
      object.rotation.z = -direction * this.state.distance / radius;
      object.rotation.y = steers ? -this.state.steer : 0;
    });

    this.rider?.update(time);
    if (this.session.live) this.session.live.current = this.state;
    this.followWithCamera(time, camera, target, position, reducedMotion);
    onFrame(this.state.speed, bumped);
  }

  private followWithCamera(
    time: number, camera: THREE.PerspectiveCamera, target: THREE.Vector3, position: THREE.Vector3, steady: boolean
  ): void {
    const { bounds, height, heading: initialHeading } = this.session.vehicle;
    const wagonsLength = this.session.vehicle.wagons.reduce((sum, w) => sum + w.bounds.front - w.bounds.back, 0);
    const length = bounds.front - bounds.back + wagonsLength * 0.7;
    // En pantallas verticales cabe menos a los lados: se mira desde más lejos
    const distance = (6 + length * 0.9 + height * 0.8) * Math.max(1, 1.1 / camera.aspect);
    // Con movimiento reducido la cámara acompaña, pero no gira
    const heading = steady ? initialHeading : this.state.heading;
    const forward = new THREE.Vector3(Math.cos(heading), 0, Math.sin(heading));
    const focus = position.clone()
      .addScaledVector(new THREE.Vector3(Math.cos(this.state.heading), 0, Math.sin(this.state.heading)), (bounds.front + bounds.back) / 2)
      .addScaledVector(forward, steady ? 0 : 1.5);
    focus.y = height * 0.4;
    const place = focus.clone().addScaledVector(forward, -distance * 0.85);
    place.y = focus.y + distance * (steady ? 0.8 : 0.5);

    if (!this.cameraReady) {
      this.cameraReady = true;
      this.cameraTarget.copy(target);
      if (steady) {
        this.cameraTarget.copy(focus);
        camera.position.copy(place);
      }
    }
    const follow = 1 - Math.exp(-time * 3);
    camera.position.lerp(place, follow);
    this.cameraTarget.lerp(focus, 1 - Math.exp(-time * 5));
    target.copy(this.cameraTarget);
    camera.lookAt(this.cameraTarget);
  }

  /** `stay`: queda estacionado donde está; si no, cada dibujo vuelve a su lugar de construcción. */
  dispose(stay = false): void {
    this.rider?.dispose();
    if (!stay) restorePlaces(this.rest, this.getPiece);
  }
}

/** Radio del neumático. La llanta y el eje pueden ser mallas hermanas con el mismo centro. */
function getWheelRadius(wheel: THREE.Object3D): number {
  let radius = 0;
  const parts = wheel.parent!.children.filter(o => o.userData?.isMotionWheel && o.position.equals(wheel.position));
  parts.forEach(part => part.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    radius = Math.max(radius, object.geometry.boundingBox!.max.y);
  }));
  return radius || 0.35;
}
