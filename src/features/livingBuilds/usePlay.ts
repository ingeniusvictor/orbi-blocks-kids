/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Jugar con lo construido: conducir, volar y pasear, y pasar de uno a otro sin salir del juego.
 * Nada de lo que se mueve aquí cambia la creación.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { BlockInstance } from '../../types';
import { soundManager } from '../../shared/audio/SoundManager';
import { getTableFootprint } from '../builder/engine/builderEngine3D';
import { EXPLORER_ENABLED } from '../explorer/featureFlag';
import { createWalkInput, WalkSession } from '../explorer/walkRig';
import { FlightSession } from '../flight/flightRig';
import { createFlightInput } from '../flight/flightSimulation';
import { PortalWorld } from '../multiverse/worlds';
import { saveFoundSpark } from '../sparks/sparkProgress';
import { resolveBuildSurface } from '../builder/utils/buildSurface';
import { isWholeWorld } from '../wholeWorld/wholeWorld';
import { isSmoothCell } from '../wholeWorld/worldFloor';
import { createDriveWorld, MAX_SPEED } from './driveSimulation';
import { LIVING_BUILDS_ENABLED } from './featureFlag';
import { createParkedRides, findRides, findSeat, getFlightObstacles, getMovedRides, getRideShapes, pickRide, Ride } from './rides';
import { DrivingSession } from './vehicleRig';

export type PlaySession = DrivingSession | FlightSession | WalkSession;

interface Options {
  blocks: BlockInstance[];
  selectedId: string | null;
  worldId: string;
  reducedMotion: boolean;
  /** Energía cuya chispa se esconde en este mundo. */
  spark?: PortalWorld;
  /** Deja el taller listo para jugar: sin nada elegido ni paneles abiertos. */
  onStart: () => void;
  /** ENERGY puso algo durante el paseo. */
  onBuild: (pieces: BlockInstance[]) => void;
}

/** Aire entre el auto y ENERGY al bajarse. */
const STEP_ASIDE = 0.9;

export function usePlay({ blocks, selectedId, worldId, reducedMotion, spark, onStart, onBuild }: Options) {
  const latestBuild = useRef(onBuild);
  useEffect(() => { latestBuild.current = onBuild; });
  const [canBuild, setCanBuild] = useState(false);
  const [indoors, setIndoors] = useState(false);
  const rides = useMemo(() => (LIVING_BUILDS_ENABLED ? findRides(blocks) : []), [blocks]);
  const [playing, setPlaying] = useState<PlaySession | null>(null);
  const [nearId, setNearId] = useState<string | null>(null);
  const [airborne, setAirborne] = useState(false);
  const [sparkFound, setSparkFound] = useState(false);
  const parked = useRef(createParkedRides());
  const riding = useRef<{ ride: Ride; save: () => void } | null>(null);
  const lastBump = useRef(0);

  const surface = useMemo(() => resolveBuildSurface({ worldId }), [worldId]);
  const getCells = () => {
    return getTableFootprint(worldId, surface.columns, surface.rows).activeCellMask;
  };
  const blocksOf = (ids: string[]) => blocks.filter(block => ids.includes(block.instanceId));

  const board = (ride: Ride) => {
    onStart();
    soundManager.playSnap();
    soundManager.startMotor();
    setNearId(null);
    setAirborne(false);
    if (ride.kind === 'fly') {
      const live: NonNullable<FlightSession['live']> = { current: parked.current.fly.get(ride.id) ?? null };
      let flying = false;
      riding.current = { ride, save: () => { if (live.current) parked.current.fly.set(ride.id, live.current); } };
      setPlaying({
        kind: 'fly',
        flyer: ride.flyer,
        obstacles: getFlightObstacles(ride, blocks, rides, parked.current),
        input: { current: createFlightInput() },
        reducedMotion,
        seat: findSeat(blocksOf(ride.blockIds), ride.flyer.spinners.flatMap(spinner => spinner.blockIds)),
        live,
        onEvent: event => (event === 'takeoff' ? soundManager.playJump() : soundManager.playLand()),
        onFrame: (effort, up) => {
          soundManager.setMotorEffort(effort);
          if (up !== flying) setAirborne(flying = up);
        }
      });
      return;
    }
    const live: NonNullable<DrivingSession['live']> = { current: parked.current.drive.get(ride.id) ?? null };
    riding.current = { ride, save: () => { if (live.current) parked.current.drive.set(ride.id, { ...live.current, speed: 0, steer: 0 }); } };
    setPlaying({
      vehicle: ride.vehicle,
      world: createDriveWorld(ride.vehicle, blocks, getCells(), getMovedRides(rides, parked.current, ride.id)),
      input: { current: { throttle: 0, steer: 0 } },
      reducedMotion,
      seat: findSeat(blocksOf(ride.vehicle.blockIds)),
      live,
      onFrame: (speed, bumped) => {
        soundManager.setMotorEffort(Math.min(1, Math.abs(speed) / MAX_SPEED));
        // Empujar contra algo no debe convertirse en un tamborileo
        if (bumped && Date.now() - lastBump.current > 600) {
          lastBump.current = Date.now();
          soundManager.playBump();
        }
      }
    });
  };

  const walk = (start?: WalkSession['start'], found = false) => {
    onStart();
    soundManager.playJump();
    setSparkFound(found);
    setCanBuild(false);
    setIndoors(false);
    setPlaying({
      kind: 'walk',
      blocks,
      cells: getCells(),
      isSmooth: isWholeWorld(worldId) ? (x, y) => isSmoothCell(worldId, x, y) : undefined,
      input: { current: createWalkInput() },
      reducedMotion,
      openWorld: isWholeWorld(worldId),
      start,
      rides: rides.map(ride => ({ id: ride.id, shapes: getRideShapes(ride, parked.current) })),
      onNearRide: setNearId,
      ground: { columns: surface.columns, rows: surface.rows, worldId },
      onBuild: pieces => latestBuild.current(pieces),
      onCanBuild: setCanBuild,
      onIndoors: setIndoors,
      spark: found ? undefined : spark,
      onEvent: event => {
        if (event === 'spark-found') {
          soundManager.playCelebration();
          if (spark) saveFoundSpark(spark.id);
          setSparkFound(true);
        } else if (event === 'spark-near') soundManager.playGiggle();
        else if (event === 'step') soundManager.playStep();
        else if (event === 'land') soundManager.playLand();
        else if (event === 'door') soundManager.playDoor();
        else soundManager.playJump();
      }
    });
  };

  /** Bajarse: lo que se conducía queda ahí y ENERGY sigue a pie. */
  const getOff = () => {
    if (!riding.current) return;
    const { ride, save } = riding.current;
    riding.current = null;
    save();
    soundManager.stopMotor();
    const [{ polygon }] = getRideShapes(ride, parked.current);
    const [back, front, , far] = polygon;
    const heading = Math.atan2(front.y - back.y, front.x - back.x);
    const width = Math.hypot(back.x - far.x, back.y - far.y) || 1;
    walk({
      x: (back.x + front.x) / 2 + (back.x - far.x) / width * STEP_ASIDE,
      y: (back.y + front.y) / 2 + (back.y - far.y) / width * STEP_ASIDE,
      heading
    }, sparkFound);
  };

  const stop = () => {
    riding.current = null;
    parked.current = createParkedRides();
    soundManager.stopMotor();
    soundManager.playSnap();
    setNearId(null);
    setPlaying(null);
  };

  const canWalk = EXPLORER_ENABLED && blocks.length > 0;
  return {
    playing, sparkFound, canWalk, stop, canBuild, indoors,
    driving: playing && !('kind' in playing) ? playing : null,
    flying: playing && 'kind' in playing && playing.kind === 'fly' ? playing : null,
    walking: playing && 'kind' in playing && playing.kind === 'walk' ? playing : null,
    /** Lo que se puede conducir o volar ahora mismo desde el taller. */
    ride: pickRide(rides, selectedId),
    board,
    walk: () => walk(),
    /** Lo que ENERGY tiene al lado mientras pasea. */
    nearRide: rides.find(ride => ride.id === nearId) ?? null,
    /** Falta mientras se vuela: primero hay que aterrizar. */
    getOff: canWalk && !airborne ? getOff : undefined
  };
}
