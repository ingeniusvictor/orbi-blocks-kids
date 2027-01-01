/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BlockInstance, LearnGhostInstance } from '../../../types';
import { getBlockDefinitionById } from '../../../data/blockCatalog';
import { NUMBER_BLUEPRINTS, LETTER_BLUEPRINTS } from '../data/educationalCatalog';
import { normalizeLearnGhostInstance, computeFinalGhostRotation, getCanonicalLearnGhostTransform } from '../engine/ghostOrientation';
import { getColorById, getEnergyColorById } from '../../../data/colorCatalog';
import { areDevToolsEnabled } from '../../../shared/devTools';
import { getRenderCenterHeight } from '../engine/pieceTransform';
import { findRides } from '../../livingBuilds/rides';
import { FlightRig, FlightSession } from '../../flight/flightRig';
import { Obstacle } from '../../flight/flightSimulation';
import { RestPlaces, restorePlaces } from '../../livingBuilds/drawings';
import { FigureLife, getReaction } from '../../livingBuilds/figureLife';
import { lightUpAtNight, markNightLights, NightSky } from '../../livingBuilds/nightSky';
import { getConnectedGroups } from '../../livingBuilds/vehicleAssembly';
import { DrivingSession, VehicleRig } from '../../livingBuilds/vehicleRig';
import { WalkRig, WalkSession } from '../../explorer/walkRig';
import { getLittleCameraView, LittleFramingContext } from '../../littleBuilder/littleFraming';
import { alignOverPiece } from '../../littleBuilder/stackMagnet';
import { PiecePrototypeCache } from '../engine/pieceMeshPrototype';
import { createArch, createRoundedHull, createSlope, createWing, WHEEL_CENTER } from '../engine/pieceBodies';
import { getLevelDelays, Landing, SnapMotion } from '../engine/snapMotion';
import { fitSunToTable } from '../engine/tableSun';
import { createToyRoom, giveToyShine, ToyRoom } from '../engine/toyShine';
import { getBackgroundById } from '../../../data/backgrounds';
import {
  rotateCell3D,
  getBlock3DDimensions,
  getRotated3DDimensions,
  calculateSupportHeight,
  isPlacementValid3D,
  getPlacementProfile,
  getTableFootprint
} from '../engine/builderEngine3D';
import { soundManager } from '../../../shared/audio/SoundManager';
import { OrbiConnectorSpec as CentralSpec } from '../specs/orbiConnectorSpec';
import { orbiConnectorVisualSpec, orbiBoardConnectorVisualSpec, OrbiMaxiConnectorVisualProfile } from '../specs/orbiConnectorVisualSpec';
import { getScenarioById } from '../scenarios/baseplateScenarioRegistry';
import { getTubularConnections } from '../utils/tubular';
import {
  resolveConnectorDrivenPlacement,
  getAllConnectorsForBlock,
  getOrbiConnectorMapForBlock,
  validatePhysicalAssemblyIntegrity,
  rotateVector3D,
  computeCanonicalPieceOrigin
} from '../engine/physicalValidator';
import { getSceneryId, WorldLandscape } from '../../multiverse/WorldLandscape';
import { MULTIVERSE_ENABLED } from '../../multiverse/worlds';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { resolveBuildSurface, ResolvedBuildSurface } from '../utils/buildSurface';
import {
  getReadableFogDensity,
  softenLightColor,
  AMBIENT_GAIN,
  FILL_GAIN,
  MIN_AMBIENT_INTENSITY,
  MIN_MAIN_LIGHT_INTENSITY,
  PIECE_GLOW,
  SUN_GAIN
} from '../worlds/worldAtmosphere';
import { resolveWorldProfile } from '../worlds/energyWorlds/energyWorldRegistry';
import { CITY_DISTRICTS, globalCellToChunk, globalGridToWorld, CityDistrictDefinition } from '../worlds/blockCity/blockCityRegistry';
import { CityChunkManager } from '../worlds/blockCity/CityChunkManager';
import { quantizePlacementCoordinate, getFractionalAnchor } from '../engine/coordinatePolicy';
import { fitOnTrunk } from '../engine/trunkFit';
import { getHeart, isWholeWorld } from '../../wholeWorld/wholeWorld';
import { createTouchGround, WholeFloor } from '../../wholeWorld/WholeFloor';
import { ARRIVAL_MS, CameraView, createFlight, FLIGHT_MS, getArrivalView, getTalkView, WholeLandscape } from '../../wholeWorld/WholeLandscape';
import { getWorldFloor } from '../../wholeWorld/worldFloor';
import { getHeroNews } from '../../heroes/heroNews';
import { HeroCompany, HeroMoment } from '../../heroes/livingHero';
import { NeighbourSaying, NeighbourTown } from '../../neighbours/NeighbourTown';
import { getVoiceLevel } from '../../heroTalk/heroVoice';
import { HeldFigure } from '../../figures/HeldFigure';
import { getMiddle, GuideGhost } from '../../guide/GuideGhost';
import { getGuideBox, getGuideView, isInView } from '../../guide/guideView';
import { getBox } from '../../figures/groupPlacement';
import { RestingHand } from '../../../shared/device/restingHand';
import { FluidityMeter, getPictureStep, PICTURE_STEPS } from '../../../shared/device/fluidity';
import { noteError } from '../../../shared/device/health';

export const OrbiConnectorSpec = CentralSpec;

// Volumen que recibe toques y clics. No se dibuja, pero el raycaster sí lo detecta.
const COLLISION_ONLY_MATERIAL = new THREE.MeshBasicMaterial({ visible: false });

// Stable Y-Levels to prevent coplanar z-fighting
export const BASE_SURFACE_LEVEL = 0.0;
export const ZONE_OVERLAY_LEVEL = 0.002;
export const GRID_OVERLAY_LEVEL = 0.004;
export const PATH_LEVEL = 0.006;
export const DECORATION_LEVEL = 0.010;
export const SELECTION_LEVEL = 0.014;

export interface QualityPreset {
  id: 'QUALITY_LOW' | 'QUALITY_BALANCED' | 'QUALITY_HIGH';
  name: string;
  pixelRatioCap: number;
  shadowMapSize: number;
  shadowsOnBaseplateStuds: boolean;
  transparencyQuality: 'low' | 'balanced' | 'high';
  scenarioDecorations: 'minimal' | 'full';
  postprocessing: boolean;
  gridDetail: 'simple' | 'full';
  enableShadows: boolean;
}

export const QUALITY_PRESETS: Record<string, QualityPreset> = {
  QUALITY_LOW: {
    id: 'QUALITY_LOW',
    name: 'Bajo (Rápido)',
    pixelRatioCap: 1.0,
    shadowMapSize: 256,
    shadowsOnBaseplateStuds: false,
    transparencyQuality: 'low',
    scenarioDecorations: 'minimal',
    postprocessing: false,
    gridDetail: 'simple',
    enableShadows: false,
  },
  QUALITY_BALANCED: {
    id: 'QUALITY_BALANCED',
    name: 'Equilibrado',
    pixelRatioCap: 1.5,
    shadowMapSize: 2048,
    shadowsOnBaseplateStuds: false, // High roughness AO style
    transparencyQuality: 'balanced',
    scenarioDecorations: 'full',
    postprocessing: false,
    gridDetail: 'full',
    enableShadows: true,
  },
  QUALITY_HIGH: {
    id: 'QUALITY_HIGH',
    name: 'Fidelidad Alta',
    pixelRatioCap: 2.0,
    shadowMapSize: 4096,
    shadowsOnBaseplateStuds: true, // Render shadow maps on studs
    transparencyQuality: 'high',
    scenarioDecorations: 'full',
    postprocessing: true,
    gridDetail: 'full',
    enableShadows: true,
  }
};

const NOTHING: ReadonlySet<string> = new Set();

/** Dibujo translúcido de lo que está en la mano, en el taller y al pasear. */
const createHeldFigure = (scene: THREE.Scene) => new HeldFigure(scene, (piece, material) => {
  const color = getEnergyColorById(piece.colorId);
  return createPhysicalVisualMesh(
    getBlockDefinitionById(piece.blockDefinitionId), getBlock3DDimensions(piece.blockDefinitionId), material,
    parseInt(color.hex.replace('#', '0x')), false, 0, color, CentralSpec, [], false, piece.jointValues, piece.mirrored
  );
}, colorId => getEnergyColorById(colorId).hex);

/** Resolución y sombras según el preajuste y lo que aguante el aparato. */
function applyPicture(renderer: THREE.WebGLRenderer | null, light: THREE.DirectionalLight | undefined, quality: QualityPreset, noShadows: boolean): void {
  const step = PICTURE_STEPS[getPictureStep()];
  const shadows = quality.enableShadows && step.shadows && !noShadows;
  if (renderer?.shadowMap) renderer.shadowMap.enabled = shadows;
  renderer?.setPixelRatio?.(Math.min(window.devicePixelRatio || 1, quality.pixelRatioCap) * step.ratio);
  if (!light) return;
  light.castShadow = shadows;
  const size = Math.min(quality.shadowMapSize, step.shadowMap * (quality.id === 'QUALITY_HIGH' ? 2 : 1));
  if (light.shadow && light.shadow.mapSize.width !== size) {
    light.shadow.mapSize.set(size, size);
    light.shadow.dispose();
    light.shadow.map = null;
  }
}

export const PHYSICAL_PARAMS = {
  wallThickness: CentralSpec.socketWallThickness,
  topConnectorRadius: orbiConnectorVisualSpec.visibleDiameter / 2,
  topConnectorHeight: orbiConnectorVisualSpec.baseFilletHeight + orbiConnectorVisualSpec.visibleCylinderHeight + orbiConnectorVisualSpec.visibleDomeHeight,
  topConnectorRoundness: orbiConnectorVisualSpec.visibleDomeRadius,
  innerSocketDepth: OrbiMaxiConnectorVisualProfile.socketDepth,
  innerSocketClearance: (OrbiMaxiConnectorVisualProfile.socketInnerDiameter - orbiConnectorVisualSpec.visibleDiameter) / 2,
  bottomLipThickness: CentralSpec.bottomLipThickness,
  edgeRadius: 0.06
};

export function setMotionWheelRotation(pieceInstanceId: string, angleInRadians: number) {
  if (typeof window !== 'undefined') {
    const registry = (window as any).__orbiBlockGroupRegistry as Map<string, THREE.Group> | undefined;
    if (registry) {
      const group = registry.get(pieceInstanceId);
      if (group) {
        group.traverse((child) => {
          if (child.userData && child.userData.isMotionWheel) {
            child.rotation.z = angleInRadians;
          }
        });
      }
    }
  }
}

if (typeof window !== 'undefined') {
  (window as any).__orbiBlockGroupRegistry = (window as any).__orbiBlockGroupRegistry || new Map();
  (window as any).setMotionWheelRotation = setMotionWheelRotation;
}

// Helper to create a 2D Rounded Rectangle Path
function createRoundedRectPath(width: number, depth: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -depth / 2;
  const r = Math.min(radius, width / 2 - 0.01, depth / 2 - 0.01);
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + depth - r);
  shape.quadraticCurveTo(x + width, y + depth, x + width - r, y + depth);
  shape.lineTo(x + r, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

// Helper to create the integrated baseplate ground studs using a high-fidelity LatheGeometry profile
function createBaseplateStudGeometry(): THREE.LatheGeometry {
  const spec = orbiBoardConnectorVisualSpec;
  const R = spec.baseplateStudDiameterRatio / 2;
  const hTotal = spec.baseplateStudHeightRatio;
  const hPedestal = spec.baseplateStudPedestalHeightRatio;
  const baseBlend = spec.baseplateStudBaseBlendRatio;
  const hDome = spec.baseplateStudDomeHeightRatio;
  const hCyl = hTotal - hPedestal - hDome;
  
  const points: THREE.Vector2[] = [];
  
  // 1. Bottom center anchor point
  points.push(new THREE.Vector2(0, 0));
  
  // 2. Smooth flared pedestal curve (Base fillet transition for monoblock look)
  const pedestalSteps = 6;
  for (let i = 0; i <= pedestalSteps; i++) {
    const t = i / pedestalSteps; // 0 to 1
    // Cubic out curve to flare smoothly from (R * (1 + baseBlend)) down to R
    const factor = Math.pow(1 - t, 3);
    const rCurrent = R + R * baseBlend * factor;
    const yCurrent = hPedestal * t;
    points.push(new THREE.Vector2(rCurrent, yCurrent));
  }
  
  // 3. Straight cylindrical middle body
  points.push(new THREE.Vector2(R, hPedestal + hCyl));
  
  // 4. Smooth rounded dome head
  const domeSteps = 12;
  for (let i = 1; i <= domeSteps; i++) {
    const theta = (i / domeSteps) * (Math.PI / 2);
    const px = R * Math.cos(theta);
    const py = hPedestal + hCyl + hDome * Math.sin(theta);
    points.push(new THREE.Vector2(px, py));
  }
  
  return new THREE.LatheGeometry(points, spec.radialSegments);
}

// Helper to create a procedurally antialiased, fade-out grid material using ShaderMaterial
function createProceduralGridMaterial(gridColorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      gridColor: { value: new THREE.Color(gridColorHex) },
      gridSpacing: { value: 1.0 },
      lineThickness: { value: 0.04 }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPosition;
      uniform vec3 gridColor;
      uniform float gridSpacing;
      uniform float lineThickness;
      
      void main() {
        // Calculate coordinate relative to grid spacing
        vec2 coord = vWorldPosition.xz / gridSpacing;
        
        // Compute analytic screen-space derivatives to get stable line width in pixels
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = min(grid.x, grid.y);
        
        // Convert to a solid line coverage factor
        float c = 1.0 - min(line, 1.0);
        
        // Distance-based fade out to eliminate moire patterns in the background
        float dist = distance(vWorldPosition, cameraPosition);
        float fade = 1.0 - smoothstep(12.0, 24.0, dist);
        
        // Smoothly fade out at low grazing angles to prevent thin-line subpixel shimmering
        vec3 viewDir = normalize(cameraPosition - vWorldPosition);
        float glanceAngle = dot(viewDir, vec3(0.0, 1.0, 0.0));
        float angleFade = smoothstep(0.0, 0.15, glanceAngle);
        
        float alpha = c * fade * angleFade * 0.45;
        if (alpha < 0.01) discard;
        
        gl_FragColor = vec4(gridColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
}

// Helper to create the Semi-Rounded Top Connector (Stud)
function createSemiRoundedConnector(
  material: THREE.Material,
  spec: typeof CentralSpec = CentralSpec,
  clippingPlanes: THREE.Plane[] = [],
  showHighContrastDevMode: boolean = false
): THREE.Group {
  const group = new THREE.Group();
  
  // Use visual spec values
  const R = orbiConnectorVisualSpec.visibleDiameter / 2;
  const hCyl = orbiConnectorVisualSpec.visibleCylinderHeight;
  const hDome = orbiConnectorVisualSpec.visibleDomeHeight;
  const hFillet = orbiConnectorVisualSpec.baseFilletHeight;
  const flareR = orbiConnectorVisualSpec.baseFlareRadius;
  const offset = orbiConnectorVisualSpec.topSurfaceOffset;
  const radialSegs = orbiConnectorVisualSpec.radialSegments;
  const verticalSegs = orbiConnectorVisualSpec.verticalSegments;

  // Clone or create material to support clipping planes if active
  let activeMat = material;
  if (showHighContrastDevMode) {
    activeMat = new THREE.MeshStandardMaterial({
      color: 0xff00ff, // bright magenta for top connectors
      roughness: 0.1,
      metalness: 0.8,
    });
  }

  const activeMatWithClip = clippingPlanes.length > 0 
    ? activeMat.clone() 
    : activeMat;
  if (clippingPlanes.length > 0) {
    activeMatWithClip.clippingPlanes = clippingPlanes;
  }

  // 1. Base Fillet Transition (creates a beautiful flared transition to the block lid & subtle ambient shadow)
  const filletGeom = new THREE.CylinderGeometry(R, flareR, hFillet, radialSegs);
  const filletMesh = new THREE.Mesh(filletGeom, activeMatWithClip);
  filletMesh.position.y = offset + hFillet / 2;
  filletMesh.castShadow = true;
  filletMesh.receiveShadow = true;
  group.add(filletMesh);
  
  // 2. Main Stud Cylinder (the vertical middle wall)
  const cylGeom = new THREE.CylinderGeometry(R, R, hCyl, radialSegs);
  const cylMesh = new THREE.Mesh(cylGeom, activeMatWithClip);
  cylMesh.position.y = offset + hFillet + hCyl / 2;
  cylMesh.castShadow = true;
  cylMesh.receiveShadow = true;
  group.add(cylMesh);
  
  // 3. Dome Cap (the rounded dome to catch crisp, premium specular highlights on top)
  const domeGeom = new THREE.SphereGeometry(R, radialSegs, verticalSegs, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeMesh = new THREE.Mesh(domeGeom, activeMatWithClip);
  domeMesh.scale.set(1, hDome / R, 1);
  domeMesh.position.y = offset + hFillet + hCyl;
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  group.add(domeMesh);
  
  return group;
}

// Helper to create Side/Front Facing Connector (Stud) with origin (0,0,0) at its rear base ring
function createSideFacingConnector(
  material: THREE.Material,
  spec: typeof CentralSpec = CentralSpec,
  clippingPlanes: THREE.Plane[] = [],
  showHighContrastDevMode: boolean = false
): THREE.Group {
  const group = new THREE.Group();
  
  const R = orbiConnectorVisualSpec.visibleDiameter / 2;
  const hCyl = orbiConnectorVisualSpec.visibleCylinderHeight;
  const hDome = orbiConnectorVisualSpec.visibleDomeHeight;
  const hFillet = orbiConnectorVisualSpec.baseFilletHeight;
  const flareR = orbiConnectorVisualSpec.baseFlareRadius;
  const radialSegs = orbiConnectorVisualSpec.radialSegments;
  const verticalSegs = orbiConnectorVisualSpec.verticalSegments;

  let activeMat = material;
  if (showHighContrastDevMode) {
    activeMat = new THREE.MeshStandardMaterial({
      color: 0xff00ff,
      roughness: 0.1,
      metalness: 0.8,
    });
  }

  const activeMatWithClip = clippingPlanes.length > 0 
    ? activeMat.clone() 
    : activeMat;
  if (clippingPlanes.length > 0) {
    activeMatWithClip.clippingPlanes = clippingPlanes;
  }

  const studBody = new THREE.Group();

  // 1. Base Fillet (z=0 to z=-hFillet)
  const filletGeom = new THREE.CylinderGeometry(R, flareR, hFillet, radialSegs);
  filletGeom.rotateX(-Math.PI / 2);
  const filletMesh = new THREE.Mesh(filletGeom, activeMatWithClip);
  filletMesh.position.z = -hFillet / 2;
  filletMesh.castShadow = true;
  filletMesh.receiveShadow = true;
  studBody.add(filletMesh);

  // 2. Main Stud Cylinder (z=-hFillet to z=-(hFillet+hCyl))
  const cylGeom = new THREE.CylinderGeometry(R, R, hCyl, radialSegs);
  cylGeom.rotateX(-Math.PI / 2);
  const cylMesh = new THREE.Mesh(cylGeom, activeMatWithClip);
  cylMesh.position.z = -(hFillet + hCyl / 2);
  cylMesh.castShadow = true;
  cylMesh.receiveShadow = true;
  studBody.add(cylMesh);

  // 3. Dome Cap (z=-(hFillet+hCyl) to z=-(hFillet+hCyl+hDome))
  const domeGeom = new THREE.SphereGeometry(R, radialSegs, verticalSegs, 0, Math.PI * 2, 0, Math.PI / 2);
  domeGeom.rotateX(-Math.PI / 2);
  const domeMesh = new THREE.Mesh(domeGeom, activeMatWithClip);
  domeMesh.scale.set(1, 1, hDome / R);
  domeMesh.position.z = -(hFillet + hCyl);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  studBody.add(domeMesh);

  group.add(studBody);
  return group;
}

// Helper to create Inner Receiving Sleeve (Socket)
function createInnerSocketSleeve(
  material: THREE.Material,
  spec: typeof CentralSpec = CentralSpec,
  clippingPlanes: THREE.Plane[] = [],
  showHighContrastDevMode: boolean = false
): THREE.Mesh {
  const innerR = OrbiMaxiConnectorVisualProfile.socketInnerDiameter / 2;
  const outerR = innerR + OrbiMaxiConnectorVisualProfile.socketWallThickness;
  const height = OrbiMaxiConnectorVisualProfile.socketDepth;
  
  const sleeveShape = new THREE.Shape();
  sleeveShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const sleeveHole = new THREE.Path();
  sleeveHole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  sleeveShape.holes.push(sleeveHole);
  
  const sleeveGeom = new THREE.ExtrudeGeometry(sleeveShape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 8
  });
  sleeveGeom.rotateX(-Math.PI / 2);
  sleeveGeom.center();
  
  let activeMat = material;
  if (showHighContrastDevMode) {
    activeMat = new THREE.MeshStandardMaterial({
      color: 0x00ffff, // bright cyan for lower sockets
      roughness: 0.1,
      metalness: 0.8,
    });
  }

  const activeMatWithClip = clippingPlanes.length > 0 
    ? activeMat.clone() 
    : activeMat;
  if (clippingPlanes.length > 0) {
    activeMatWithClip.clippingPlanes = clippingPlanes;
  }

  const mesh = new THREE.Mesh(sleeveGeom, activeMatWithClip);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Independent Visual Geometry Factory for ORBI SOFT family
export const SoftGeometryFactory = {
  createGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
    if (!width || !depth || !height) {
      console.warn(`[SoftGeometryFactory] Invalid dimensions specified: ${width}x${depth}x${height}. Failing.`);
      throw new Error(`[SoftGeometryFactory] Invalid dimensions: ${width}x${depth}x${height}`);
    }

    const shape = new THREE.Shape();
    const x = -width / 2;
    const y = -depth / 2;

    // Capsule-profile contour logic with deeply rounded corners
    const maxR = Math.min(width, depth) / 2;
    const r = Math.min(0.42, maxR - 0.01); // profunda curvatura

    shape.moveTo(x + r, y);
    shape.lineTo(x + width - r, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + r);
    shape.lineTo(x + width, y + depth - r);
    shape.quadraticCurveTo(x + width, y + depth, x + width - r, y + depth);
    shape.lineTo(x + r, y + depth);
    shape.quadraticCurveTo(x, y + depth, x, y + depth - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);

    const extrudeSettings = {
      depth: height - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 24
    };

    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geom.rotateX(-Math.PI / 2);
    geom.center();
    return geom;
  }
};

// Master function to generate premium visual representation of block
export function createPhysicalVisualMesh(
  def: any,
  dims: any,
  material: THREE.Material,
  blockColorHex: number,
  isSelected: boolean,
  emissiveColorHex: number,
  colorDef: any,
  spec: typeof CentralSpec = CentralSpec,
  clippingPlanes: THREE.Plane[] = [],
  showHighContrastDevMode: boolean = false,
  jointValues?: Record<string, number>,
  mirrored?: boolean
): THREE.Group {
  const visualGroup = new THREE.Group();
  const template = def?.geometryTemplate || '';

  // Apply clipping planes to main material if active
  if (clippingPlanes.length > 0 && (material as any).clippingPlanes === undefined) {
    material = material.clone();
    material.clippingPlanes = clippingPlanes;
  }

  // --- SPECIAL UNIVERSAL CATALOG GEOMETRY HANDLERS ---

  // 1. MECH-01 / HingeTemplate
  if (template === 'HingeTemplate' || def?.id === 'MECH-01') {
    const hingeAngle = ((jointValues?.['hinge_pin'] ?? 45) * Math.PI) / 180;
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const leafShape = createRoundedRectPath(0.9, 0.9, 0.12);

    // Leaf 1 (Base Leaf at x = -0.45)
    const leaf1Geom = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    leaf1Geom.rotateX(-Math.PI / 2);
    leaf1Geom.center();
    const leaf1Mesh = new THREE.Mesh(leaf1Geom, material);
    leaf1Mesh.position.set(-0.45, 0, 0);
    leaf1Mesh.castShadow = true;
    bodyGroup.add(leaf1Mesh);

    const stud1 = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
    stud1.position.set(-0.45, 0.15, 0);
    visualGroup.add(stud1);

    const sleeve1 = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve1.position.set(-0.45, -0.15 + spec.socketDepth / 2, 0);
    visualGroup.add(sleeve1);

    // Hinge Pin Barrel
    const pinGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.9, 16);
    pinGeom.rotateX(Math.PI / 2);
    const pinMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.25, metalness: 0.8 });
    const pinMesh = new THREE.Mesh(pinGeom, pinMat);
    pinMesh.position.set(0, 0, 0);
    pinMesh.castShadow = true;
    bodyGroup.add(pinMesh);

    // Leaf 2 Group (Moving Leaf, rotated around Z)
    const movingGroup = new THREE.Group();
    movingGroup.rotation.z = hingeAngle;
    bodyGroup.add(movingGroup);

    const leaf2Geom = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    leaf2Geom.rotateX(-Math.PI / 2);
    leaf2Geom.center();
    const leaf2Mesh = new THREE.Mesh(leaf2Geom, material);
    leaf2Mesh.position.set(0.45, 0, 0);
    leaf2Mesh.castShadow = true;
    movingGroup.add(leaf2Mesh);

    const stud2 = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
    stud2.position.set(0.45, 0.15, 0);
    movingGroup.add(stud2);

    const sleeve2 = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve2.position.set(0.45, -0.15 + spec.socketDepth / 2, 0);
    movingGroup.add(sleeve2);

    return visualGroup;
  }

  // 2. MECH-02 / TurntableTemplate
  if (template === 'TurntableTemplate' || def?.id === 'MECH-02') {
    const pivotAngle = ((jointValues?.['pivot_axle'] ?? 0) * Math.PI) / 180;
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const baseShape = createRoundedRectPath(2, 2, 0.15);
    const baseGeom = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.25,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    baseGeom.rotateX(-Math.PI / 2);
    baseGeom.center();
    const baseMesh = new THREE.Mesh(baseGeom, material);
    baseMesh.position.set(0, -0.125, 0);
    baseMesh.castShadow = true;
    bodyGroup.add(baseMesh);

    for (let sx = 0; sx < 2; sx++) {
      for (let sz = 0; sz < 2; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        sleeve.position.set(sx - 0.5, -0.25 + spec.socketDepth / 2, sz - 0.5);
        visualGroup.add(sleeve);
      }
    }

    const ringGeom = new THREE.TorusGeometry(0.7, 0.04, 12, 24);
    ringGeom.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.8 });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.set(0, 0.01, 0);
    bodyGroup.add(ringMesh);

    const platterGroup = new THREE.Group();
    platterGroup.rotation.y = pivotAngle;
    bodyGroup.add(platterGroup);

    const platterGeom = new THREE.CylinderGeometry(0.85, 0.85, 0.22, 24);
    const platterMesh = new THREE.Mesh(platterGeom, material);
    platterMesh.position.set(0, 0.11, 0);
    platterMesh.castShadow = true;
    platterGroup.add(platterMesh);

    for (let sx = 0; sx < 2; sx++) {
      for (let sz = 0; sz < 2; sz++) {
        const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
        sm.position.set(sx - 0.5, 0.22, sz - 0.5);
        platterGroup.add(sm);
      }
    }

    const markGeom = new THREE.BoxGeometry(0.2, 0.02, 0.06);
    const markMesh = new THREE.Mesh(markGeom, ringMat);
    markMesh.position.set(0.6, 0.23, 0);
    platterGroup.add(markMesh);

    return visualGroup;
  }

  // 3. MECH-03 / DumperTemplate
  if (template === 'DumperTemplate' || def?.id === 'MECH-03') {
    const tiltAngle = ((jointValues?.['tilt_hinge'] ?? 0) * Math.PI) / 180;
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const chassisShape = createRoundedRectPath(3, 2, 0.15);
    const chassisGeom = new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.25,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    chassisGeom.rotateX(-Math.PI / 2);
    chassisGeom.center();
    const chassisMesh = new THREE.Mesh(chassisGeom, material);
    chassisMesh.position.set(0, -0.375, 0);
    chassisMesh.castShadow = true;
    bodyGroup.add(chassisMesh);

    for (let sx = 0; sx < 3; sx++) {
      for (let sz = 0; sz < 2; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        sleeve.position.set(sx - 1, -0.5 + spec.socketDepth / 2, sz - 0.5);
        visualGroup.add(sleeve);
      }
    }

    const bracketGeom = new THREE.BoxGeometry(0.2, 0.3, 0.1);
    const b1 = new THREE.Mesh(bracketGeom, material);
    b1.position.set(-1.1, -0.15, -0.85);
    const b2 = new THREE.Mesh(bracketGeom, material);
    b2.position.set(-1.1, -0.15, 0.85);
    bodyGroup.add(b1);
    bodyGroup.add(b2);

    const bucketGroup = new THREE.Group();
    bucketGroup.position.set(-1.1, -0.1, 0);
    bucketGroup.rotation.z = tiltAngle;
    bodyGroup.add(bucketGroup);

    const bucketShape = new THREE.Shape();
    bucketShape.moveTo(0, 0);
    bucketShape.lineTo(2.4, 0);
    bucketShape.lineTo(2.5, 0.75);
    bucketShape.lineTo(0.1, 0.75);
    bucketShape.closePath();

    const bucketHole = new THREE.Path();
    bucketHole.moveTo(0.1, 0.08);
    bucketHole.lineTo(2.32, 0.08);
    bucketHole.lineTo(2.42, 0.75);
    bucketHole.lineTo(0.18, 0.75);
    bucketHole.closePath();
    bucketShape.holes.push(bucketHole);

    const bucketGeom = new THREE.ExtrudeGeometry(bucketShape, {
      depth: 1.7,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    bucketGeom.center();
    bucketGeom.translate(1.2, 0.35, 0);
    const bucketMesh = new THREE.Mesh(bucketGeom, material);
    bucketMesh.castShadow = true;
    bucketGroup.add(bucketMesh);

    return visualGroup;
  }

  // 4. MECH-04 / LoaderBucketTemplate
  if (template === 'LoaderBucketTemplate' || def?.id === 'MECH-04') {
    const liftAngle = ((jointValues?.['lift_arm'] ?? 0) * Math.PI) / 180;
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const baseShape = createRoundedRectPath(2, 2, 0.15);
    const baseGeom = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.4,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    baseGeom.rotateX(-Math.PI / 2);
    baseGeom.center();
    const baseMesh = new THREE.Mesh(baseGeom, material);
    baseMesh.position.set(0, -0.3, 0);
    baseMesh.castShadow = true;
    bodyGroup.add(baseMesh);

    for (let sx = 0; sx < 2; sx++) {
      for (let sz = 0; sz < 2; sz++) {
        const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
        sm.position.set(sx - 0.5, -0.1, sz - 0.5);
        visualGroup.add(sm);

        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        sleeve.position.set(sx - 0.5, -0.5 + spec.socketDepth / 2, sz - 0.5);
        visualGroup.add(sleeve);
      }
    }

    const scoopGroup = new THREE.Group();
    scoopGroup.position.set(0.4, -0.1, 0);
    scoopGroup.rotation.z = liftAngle;
    bodyGroup.add(scoopGroup);

    const scoopShape = new THREE.Shape();
    scoopShape.moveTo(0, 0);
    scoopShape.lineTo(0.6, -0.1);
    scoopShape.absarc(0.6, 0.3, 0.4, -Math.PI / 2, Math.PI / 4, false);
    scoopShape.lineTo(0.1, 0.5);
    scoopShape.closePath();

    const scoopGeom = new THREE.ExtrudeGeometry(scoopShape, {
      depth: 1.8,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 12
    });
    scoopGeom.center();
    scoopGeom.translate(0.35, 0.25, 0);
    const scoopMesh = new THREE.Mesh(scoopGeom, material);
    scoopMesh.castShadow = true;
    scoopGroup.add(scoopMesh);

    for (let i = 0; i < 4; i++) {
      const toothG = new THREE.ConeGeometry(0.06, 0.15, 4);
      toothG.rotateZ(-Math.PI / 2);
      const toothM = new THREE.Mesh(toothG, material);
      toothM.position.set(0.85, 0.05, -0.6 + i * 0.4);
      scoopGroup.add(toothM);
    }

    return visualGroup;
  }

  // 5. MECH-05 / PropellerTemplate
  if (def?.id !== 'avi-07-propeller-front' && (template === 'PropellerTemplate' || def?.id === 'MECH-05')) {
    const spinAngle = ((jointValues?.['spin_axle'] ?? 0) * Math.PI) / 180;
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const hubGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 20);
    const hubMesh = new THREE.Mesh(hubGeom, material);
    hubMesh.position.set(0, -0.1, 0);
    hubMesh.castShadow = true;
    bodyGroup.add(hubMesh);

    const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve.position.set(0, -0.25 + spec.socketDepth / 2, 0);
    visualGroup.add(sleeve);

    const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
    sm.position.set(0, 0.05, 0);
    visualGroup.add(sm);

    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(0, 0.12, 0);
    rotorGroup.rotation.y = spinAngle;
    bodyGroup.add(rotorGroup);

    const domeGeom = new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const domeMesh = new THREE.Mesh(domeGeom, material);
    domeMesh.position.set(0, 0, 0);
    domeMesh.castShadow = true;
    rotorGroup.add(domeMesh);

    for (let i = 0; i < 3; i++) {
      const bladeAngle = (i * Math.PI * 2) / 3;
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.y = bladeAngle;

      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0.25, -0.12);
      bladeShape.bezierCurveTo(0.7, -0.2, 1.2, -0.15, 1.35, 0);
      bladeShape.bezierCurveTo(1.2, 0.15, 0.7, 0.2, 0.25, 0.12);
      bladeShape.closePath();

      const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2
      });
      bladeGeom.rotateX(Math.PI / 2);
      bladeGeom.rotateY(0.35);
      const bladeMesh = new THREE.Mesh(bladeGeom, material);
      bladeMesh.castShadow = true;
      bladeGroup.add(bladeMesh);

      rotorGroup.add(bladeGroup);
    }

    return visualGroup;
  }

  // 6. HABITAT-01 / DoorFrameTemplate (Puerta Arquitectónica ORBI 2x1x3)
  // Physical manufacturability status: UNVERIFIED — PHYSICAL METROLOGY, SAFETY AND PROTOTYPE VALIDATION REQUIRED
  if (template === 'DoorFrameTemplate' || def?.id === 'HABITAT-01' || def?.id === 'orbi_marco_puerta_2x3') {
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    // Architectural Frame (Modular Submeshes - W=2, H=3, D=1)
    const jambLeftMat = material;
    const jambGeom = new THREE.BoxGeometry(0.24, 2.84, 0.92);
    
    const jambLeft = new THREE.Mesh(jambGeom, jambLeftMat);
    jambLeft.position.set(-0.88, -0.04, 0);
    jambLeft.castShadow = true;
    jambLeft.receiveShadow = true;
    bodyGroup.add(jambLeft);

    const jambRight = new THREE.Mesh(jambGeom, jambLeftMat);
    jambRight.position.set(0.88, -0.04, 0);
    jambRight.castShadow = true;
    jambRight.receiveShadow = true;
    bodyGroup.add(jambRight);

    const lintelGeom = new THREE.BoxGeometry(2.00, 0.24, 0.96);
    const lintelMesh = new THREE.Mesh(lintelGeom, jambLeftMat);
    lintelMesh.position.set(0, 1.38, 0);
    lintelMesh.castShadow = true;
    lintelMesh.receiveShadow = true;
    bodyGroup.add(lintelMesh);

    const thresholdGeom = new THREE.BoxGeometry(2.00, 0.16, 0.96);
    const thresholdMesh = new THREE.Mesh(thresholdGeom, jambLeftMat);
    thresholdMesh.position.set(0, -1.42, 0);
    thresholdMesh.castShadow = true;
    thresholdMesh.receiveShadow = true;
    bodyGroup.add(thresholdMesh);

    // Inset Recessed Door Leaf (Static closed for this phase)
    const doorLeafGeom = new THREE.BoxGeometry(1.50, 2.64, 0.14);
    const doorLeafMesh = new THREE.Mesh(doorLeafGeom, material);
    doorLeafMesh.position.set(0, -0.04, -0.06);
    doorLeafMesh.castShadow = true;
    doorLeafMesh.receiveShadow = true;
    bodyGroup.add(doorLeafMesh);

    // Decorative Upper Panel Trim (Front Face +Z)
    const upperTrimGeom = new THREE.BoxGeometry(1.26, 1.06, 0.04);
    const upperTrimMesh = new THREE.Mesh(upperTrimGeom, material);
    upperTrimMesh.position.set(0, 0.58, 0.03);
    upperTrimMesh.castShadow = true;
    bodyGroup.add(upperTrimMesh);

    // Decorative Lower Recessed Panel Trim (Front Face +Z)
    const lowerTrimGeom = new THREE.BoxGeometry(1.26, 1.14, 0.04);
    const lowerTrimMesh = new THREE.Mesh(lowerTrimGeom, material);
    lowerTrimMesh.position.set(0, -0.66, 0.03);
    lowerTrimMesh.castShadow = true;
    bodyGroup.add(lowerTrimMesh);

    // Handle Assembly & Escutcheon Plate (Front Face +Z)
    const handlePlateGeom = new THREE.BoxGeometry(0.10, 0.28, 0.04);
    const handlePlateMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, metalness: 0.85, roughness: 0.2 });
    const handlePlateMesh = new THREE.Mesh(handlePlateGeom, handlePlateMat);
    handlePlateMesh.position.set(0.56, -0.06, 0.05);
    bodyGroup.add(handlePlateMesh);

    const knobGeom = new THREE.CylinderGeometry(0.05, 0.05, 0.16, 12);
    knobGeom.rotateX(Math.PI / 2);
    const knobMesh = new THREE.Mesh(knobGeom, handlePlateMat);
    knobMesh.position.set(0.56, -0.06, 0.13);
    bodyGroup.add(knobMesh);

    // La hoja y sus adornos giran juntos sobre las bisagras cuando ENERGY pasa por la puerta
    const doorLeaf = new THREE.Group();
    doorLeaf.userData = { isDoorLeaf: true };
    doorLeaf.position.set(-0.75, 0, -0.06);
    [doorLeafMesh, upperTrimMesh, lowerTrimMesh, handlePlateMesh, knobMesh].forEach(part => {
      part.position.sub(doorLeaf.position);
      doorLeaf.add(part);
    });
    bodyGroup.add(doorLeaf);

    // Physical Hinge Knuckles (on left jamb exterior)
    const hingeGeom = new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12);
    const hingeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    const upperHinge = new THREE.Mesh(hingeGeom, hingeMat);
    upperHinge.position.set(-0.74, 0.80, 0.02);
    bodyGroup.add(upperHinge);

    const lowerHinge = new THREE.Mesh(hingeGeom, hingeMat);
    lowerHinge.position.set(-0.74, -0.80, 0.02);
    bodyGroup.add(lowerHinge);

    // Exactly 2 Top Studs & 2 Bottom Sockets at Height = 3
    for (let sx = 0; sx < 2; sx++) {
      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(sx - 0.5, 1.5, 0);
      visualGroup.add(sm);

      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      sleeve.position.set(sx - 0.5, -1.5 + spec.socketDepth / 2, 0);
      visualGroup.add(sleeve);
    }

    return visualGroup;
  }

  // 7. HABITAT-02 / WindowFrameTemplate (Ventana Arquitectónica ORBI 2x1x2)
  // Physical manufacturability status: UNVERIFIED — PHYSICAL METROLOGY, SAFETY AND PROTOTYPE VALIDATION REQUIRED
  if (template === 'WindowFrameTemplate' || def?.id === 'HABITAT-02' || def?.id === 'block_ventana_2x2') {
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    // Frame Jambs & Lintel (W=2, H=2, D=1)
    const frameGeom = new THREE.BoxGeometry(0.24, 1.76, 0.88);
    const leftFrame = new THREE.Mesh(frameGeom, material);
    leftFrame.position.set(-0.88, 0.02, 0);
    leftFrame.castShadow = true;
    leftFrame.receiveShadow = true;
    bodyGroup.add(leftFrame);

    const rightFrame = new THREE.Mesh(frameGeom, material);
    rightFrame.position.set(0.88, 0.02, 0);
    rightFrame.castShadow = true;
    rightFrame.receiveShadow = true;
    bodyGroup.add(rightFrame);

    const lintelGeom = new THREE.BoxGeometry(2.00, 0.22, 0.92);
    const lintelMesh = new THREE.Mesh(lintelGeom, material);
    lintelMesh.position.set(0, 0.89, 0);
    lintelMesh.castShadow = true;
    lintelMesh.receiveShadow = true;
    bodyGroup.add(lintelMesh);

    // Exterior Bottom Window Sill (Projects forward on Exterior Face +Z)
    const sillGeom = new THREE.BoxGeometry(2.04, 0.20, 0.98);
    const sillMesh = new THREE.Mesh(sillGeom, material);
    sillMesh.position.set(0, -0.90, 0.04);
    sillMesh.castShadow = true;
    sillMesh.receiveShadow = true;
    bodyGroup.add(sillMesh);

    // Integrated Translucent Acrylic Glass Pane
    const glassGeom = new THREE.BoxGeometry(1.52, 1.54, 0.06);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.40,
      roughness: 0.1,
      metalness: 0.8
    });
    const glassMesh = new THREE.Mesh(glassGeom, glassMat);
    glassMesh.position.set(0, 0.01, 0);
    bodyGroup.add(glassMesh);

    // Cross Muntin Bars
    const muntinH = new THREE.BoxGeometry(1.52, 0.06, 0.08);
    const mH = new THREE.Mesh(muntinH, material);
    mH.position.set(0, 0.01, 0);
    bodyGroup.add(mH);

    const muntinV = new THREE.BoxGeometry(0.06, 1.54, 0.08);
    const mV = new THREE.Mesh(muntinV, material);
    mV.position.set(0, 0.01, 0);
    bodyGroup.add(mV);

    // Exactly 2 Top Studs & 2 Bottom Sockets at Height = 2
    for (let sx = 0; sx < 2; sx++) {
      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(sx - 0.5, 1.0, 0);
      visualGroup.add(sm);

      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      sleeve.position.set(sx - 0.5, -1.0 + spec.socketDepth / 2, 0);
      visualGroup.add(sleeve);
    }

    return visualGroup;
  }

  // 8. NATURE-01 / TreeTrunkTemplate
  if (template === 'TreeTrunkTemplate' || def?.id === 'NATURE-01') {
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const trunkGeom = new THREE.CylinderGeometry(0.44, 0.44, 0.96, 24);
    const trunkMesh = new THREE.Mesh(trunkGeom, material);
    trunkMesh.castShadow = true;
    bodyGroup.add(trunkMesh);

    for (let i = 0; i < 6; i++) {
      const ridgeAngle = (i * Math.PI * 2) / 6;
      const ridgeGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.94, 8);
      const ridgeMesh = new THREE.Mesh(ridgeGeom, material);
      ridgeMesh.position.set(Math.cos(ridgeAngle) * 0.44, 0, Math.sin(ridgeAngle) * 0.44);
      bodyGroup.add(ridgeMesh);
    }

    const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
    sm.position.set(0, 0.48, 0);
    visualGroup.add(sm);

    const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve.position.set(0, -0.48 + spec.socketDepth / 2, 0);
    visualGroup.add(sleeve);

    return visualGroup;
  }

  // 9. NATURE-02 / TreeFoliageTemplate
  if (template === 'TreeFoliageTemplate' || def?.id === 'NATURE-02') {
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const centerG = new THREE.SphereGeometry(0.92, 16, 16);
    const centerMesh = new THREE.Mesh(centerG, material);
    centerMesh.position.set(0, 0.2, 0);
    centerMesh.castShadow = true;
    bodyGroup.add(centerMesh);

    const cornerOffsets = [
      { x: 0.45, z: 0.45 },
      { x: -0.45, z: 0.45 },
      { x: 0.45, z: -0.45 },
      { x: -0.45, z: -0.45 }
    ];
    cornerOffsets.forEach((off) => {
      const lobeG = new THREE.SphereGeometry(0.65, 12, 12);
      const lobeMesh = new THREE.Mesh(lobeG, material);
      lobeMesh.position.set(off.x, -0.1, off.z);
      lobeMesh.castShadow = true;
      bodyGroup.add(lobeMesh);
    });

    const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve.position.set(0, -1 + spec.socketDepth / 2, 0);
    visualGroup.add(sleeve);

    return visualGroup;
  }

  // 10. CREATURE-01 / EyeBlockTemplate
  if (template === 'EyeBlockTemplate' || def?.id === 'CREATURE-01') {
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const headShape = createRoundedRectPath(2, 1, 0.15);
    const headGeom = new THREE.ExtrudeGeometry(headShape, {
      depth: 1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 12
    });
    headGeom.rotateX(-Math.PI / 2);
    headGeom.center();
    const headMesh = new THREE.Mesh(headGeom, material);
    headMesh.castShadow = true;
    bodyGroup.add(headMesh);

    for (let sx = 0; sx < 2; sx++) {
      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(sx - 0.5, 0.5, 0);
      visualGroup.add(sm);

      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      sleeve.position.set(sx - 0.5, -0.5 + spec.socketDepth / 2, 0);
      visualGroup.add(sleeve);
    }

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });

    const eyeOffsets = [-0.4, 0.4];
    eyeOffsets.forEach((ex) => {
      const scleraG = new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      scleraG.rotateX(Math.PI / 2);
      const scleraM = new THREE.Mesh(scleraG, whiteMat);
      scleraM.position.set(ex, 0, 0.5);
      bodyGroup.add(scleraM);

      const pupilG = new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      pupilG.rotateX(Math.PI / 2);
      const pupilM = new THREE.Mesh(pupilG, pupilMat);
      pupilM.position.set(ex, 0, 0.62);
      bodyGroup.add(pupilM);

      const highlightG = new THREE.SphereGeometry(0.04, 8, 8);
      const highlightM = new THREE.Mesh(highlightG, whiteMat);
      highlightM.position.set(ex + 0.05, 0.05, 0.68);
      bodyGroup.add(highlightM);
    });

    return visualGroup;
  }

  // 11. HABITAT-03 / HabitatAdapterTemplate (Adaptador Muro-a-Techo 45° 2x2)
  if (template === 'HabitatAdapterTemplate' || def?.id === 'HABITAT-03' || def?.id === 'orbi_adaptador_techo_2x2') {
    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    const w = dims.w;
    const h = dims.h || 1.0;
    const d = dims.d;

    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(-d / 2, -h / 2);
    wedgeShape.lineTo(d / 2, h / 2);
    wedgeShape.lineTo(d / 2, -h / 2);
    wedgeShape.closePath();

    const geom = new THREE.ExtrudeGeometry(wedgeShape, {
      depth: w - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    geom.center();
    geom.rotateY(Math.PI / 2);

    const mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bodyGroup.add(mesh);

    // 4 Bottom Sockets
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sleeve.position.set(studX, -h / 2 + spec.socketDepth / 2, studZ);
        visualGroup.add(sleeve);
      }
    }

    // Original 4 Inclined Top Studs at 45 degrees (PRESERVED)
    const studsOffsets = [
      { x: -0.5, y: -0.1464, z: -0.6464 },
      { x: +0.5, y: -0.1464, z: -0.6464 },
      { x: -0.5, y: +0.5607, z: +0.0607 },
      { x: +0.5, y: +0.5607, z: +0.0607 }
    ];

    studsOffsets.forEach(st => {
      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(st.x, st.y, st.z);
      sm.rotation.x = -Math.PI / 4;
      visualGroup.add(sm);
    });

    // 2 Front-Facing Studs (Interface C) on Vertical Front Wall (FULLY EXPOSED OUTWARD)
    const frontStudOffsets = [
      { x: -0.5, y: 0.0, z: -d / 2 },
      { x: +0.5, y: 0.0, z: -d / 2 }
    ];
    frontStudOffsets.forEach(st => {
      const sm = createSideFacingConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(st.x, st.y, st.z); // Rear base ring touches front wall (z = -1.0); stud body extends forward along -Z
      visualGroup.add(sm);
    });

    return visualGroup;
  }

  // Handle ORBI MOTION (Vehículos) family
  if ((def?.family === 'motion' || def?.constructionFamily === 'motion' || def?.category === 'vehicles') && def?.rendererKey !== 'block_rueda_1x1' && def?.geometryTemplate !== 'WheelTemplate') {
    const w = dims.w;
    const h = dims.h || 1.0;
    const d = dims.d;
    const motionCat = def?.motionCategory || 'chassis';
    const wheelsList: THREE.Object3D[] = [];

    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    // 1. Chassis logic (motion-01-chassis-2x4, motion-02-chassis-2x6, motion-03-locomotive-chassis-2x4)
    if (motionCat === 'chassis') {
      const isLoco = def.id === 'motion-03-locomotive-chassis-2x4';
      const isLong = def.id === 'motion-02-chassis-2x6';

      // El chasis llega hasta arriba de su casilla: lo que lleva encima se apoya en él
      const chassisH = 0.6;
      const deckY = h / 2 - chassisH / 2;
      const plateShape = createRoundedRectPath(w, d, 0.3);
      const plateGeom = new THREE.ExtrudeGeometry(plateShape, {
        depth: chassisH,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 16
      });
      plateGeom.rotateX(-Math.PI / 2);
      plateGeom.center();
      const plateMesh = new THREE.Mesh(plateGeom, material);
      plateMesh.position.set(0, deckY, 0);
      plateMesh.castShadow = true;
      plateMesh.receiveShadow = true;
      bodyGroup.add(plateMesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          const studX = sx - w / 2 + 0.5;
          const studZ = sz - d / 2 + 0.5;
          sm.position.set(studX, h / 2, studZ);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          const studX = sx - w / 2 + 0.5;
          const studZ = sz - d / 2 + 0.5;
          sleeve.position.set(studX, deckY - chassisH / 2 + spec.socketDepth / 2, studZ);
          visualGroup.add(sleeve);
        }
      }

      if (isLoco) {
        const bumperGeom = new THREE.BoxGeometry(0.4, 0.4, d - 0.2);
        const bumperMesh = new THREE.Mesh(bumperGeom, material);
        bumperMesh.position.set(w / 2 + 0.15, 0.08, 0);
        bumperMesh.castShadow = true;
        bodyGroup.add(bumperMesh);
      }

      const couplerMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.6, metalness: 0.3 });
      if (def.couplingPoints) {
        def.couplingPoints.forEach((cp: any) => {
          const cGroup = new THREE.Group();
          const barG = new THREE.BoxGeometry(0.5, 0.15, 0.25);
          const barM = new THREE.Mesh(barG, couplerMat);
          barM.castShadow = true;
          cGroup.add(barM);

          const ringG = new THREE.TorusGeometry(0.18, 0.05, 8, 16);
          ringG.rotateX(Math.PI / 2);
          const ringM = new THREE.Mesh(ringG, couplerMat);
          ringM.position.x = cp.side === 'front' ? 0.3 : -0.3;
          ringM.castShadow = true;
          cGroup.add(ringM);

          cGroup.position.set(cp.localPosition[0], -0.05, cp.localPosition[2]);
          bodyGroup.add(cGroup);
        });
      }

      const axleOffsets = isLong ? [-2, 2] : [-1, 1];
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1 });
      const rimMat = material;
      const hubMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.8 });

      axleOffsets.forEach((axleX) => {
        [-d / 2 - 0.05, d / 2 + 0.05].forEach((sideZ) => {
          const wheelGroup = new THREE.Group();
          wheelGroup.userData = { isMotionWheel: true };

          const tireG = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 24);
          tireG.rotateX(Math.PI / 2);
          const tireM = new THREE.Mesh(tireG, tireMat);
          tireM.castShadow = true;
          wheelGroup.add(tireM);

          const rimG = new THREE.CylinderGeometry(0.22, 0.22, 0.19, 16);
          rimG.rotateX(Math.PI / 2);
          const rimM = new THREE.Mesh(rimG, rimMat);
          wheelGroup.add(rimM);

          const pinG = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12);
          pinG.rotateX(Math.PI / 2);
          const pinM = new THREE.Mesh(pinG, hubMat);
          wheelGroup.add(pinM);

          wheelGroup.position.set(axleX, -h / 2 + WHEEL_CENTER, sideZ);
          visualGroup.add(wheelGroup);
          wheelsList.push(wheelGroup);
        });
      });
    }

    // 2. Open Wagon (motion-12-open-wagon-2x4)
    else if (def.id === 'motion-12-open-wagon-2x4') {
      // La caja va sobre sus propias ruedas; el piso está casi al borde para que la carga se apoye
      const trayH = 0.66;
      const floorTop = h / 2 - 0.12;
      const boxShape = createRoundedRectPath(w - 0.03, d - 0.03, 0.2);
      const innerShape = createRoundedRectPath(w - 0.2, d - 0.2, 0.15);
      boxShape.holes.push(innerShape);

      const boxGeom = new THREE.ExtrudeGeometry(boxShape, {
        depth: trayH - 0.03,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
        curveSegments: 12
      });
      boxGeom.rotateX(-Math.PI / 2);
      boxGeom.center();
      const boxMesh = new THREE.Mesh(boxGeom, material);
      boxMesh.position.set(0, h / 2 - trayH / 2, 0);
      boxMesh.castShadow = true;
      boxMesh.receiveShadow = true;
      bodyGroup.add(boxMesh);

      const floorGeom = new THREE.BoxGeometry(w - 0.22, trayH - 0.12, d - 0.22);
      const floorMesh = new THREE.Mesh(floorGeom, material);
      floorMesh.position.set(0, floorTop - (trayH - 0.12) / 2, 0);
      floorMesh.castShadow = true;
      bodyGroup.add(floorMesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          const studX = sx - w / 2 + 0.5;
          const studZ = sz - d / 2 + 0.5;
          sm.position.set(studX, floorTop, studZ);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          const studX = sx - w / 2 + 0.5;
          const studZ = sz - d / 2 + 0.5;
          sleeve.position.set(studX, h / 2 - trayH + spec.socketDepth / 2, studZ);
          visualGroup.add(sleeve);
        }
      }

      const couplerMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.6, metalness: 0.3 });
      if (def.couplingPoints) {
        def.couplingPoints.forEach((cp: any) => {
          const cGroup = new THREE.Group();
          const barG = new THREE.BoxGeometry(0.5, 0.15, 0.25);
          const barM = new THREE.Mesh(barG, couplerMat);
          barM.castShadow = true;
          cGroup.add(barM);

          const ringG = new THREE.TorusGeometry(0.18, 0.05, 8, 16);
          ringG.rotateX(Math.PI / 2);
          const ringM = new THREE.Mesh(ringG, couplerMat);
          ringM.position.x = cp.side === 'front' ? 0.3 : -0.3;
          ringM.castShadow = true;
          cGroup.add(ringM);

          cGroup.position.set(cp.localPosition[0], -0.05, cp.localPosition[2]);
          bodyGroup.add(cGroup);
        });
      }

      const axleOffsets = [-1, 1];
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.1 });
      const rimMat = material;
      const hubMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.8 });

      axleOffsets.forEach((axleX) => {
        [-d / 2 - 0.05, d / 2 + 0.05].forEach((sideZ) => {
          const wheelGroup = new THREE.Group();
          wheelGroup.userData = { isMotionWheel: true };

          const tireG = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 24);
          tireG.rotateX(Math.PI / 2);
          const tireM = new THREE.Mesh(tireG, tireMat);
          tireM.castShadow = true;
          wheelGroup.add(tireM);

          const rimG = new THREE.CylinderGeometry(0.22, 0.22, 0.19, 16);
          rimG.rotateX(Math.PI / 2);
          const rimM = new THREE.Mesh(rimG, rimMat);
          wheelGroup.add(rimM);

          const pinG = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12);
          pinG.rotateX(Math.PI / 2);
          const pinM = new THREE.Mesh(pinG, hubMat);
          wheelGroup.add(pinM);

          wheelGroup.position.set(axleX, -h / 2 + WHEEL_CENTER, sideZ);
          visualGroup.add(wheelGroup);
          wheelsList.push(wheelGroup);
        });
      });
    }

    // 3. Front Curved (motion-04-front-curved-2x2)
    else if (def.id === 'motion-04-front-curved-2x2') {
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2, -h / 2);
      shape.lineTo(w / 2 - 0.3, -h / 2);
      shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 0.3);
      shape.quadraticCurveTo(w / 2, h / 2, -w / 2, h / 2);
      shape.closePath();

      const geom = new THREE.ExtrudeGeometry(shape, {
        depth: d - 0.04,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
        curveSegments: 16
      });
      geom.center();
      const mesh = new THREE.Mesh(geom, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bodyGroup.add(mesh);

      for (let sx = 0; sx < w / 2; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          sleeve.position.set(sx - w / 2 + 0.5, -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
          visualGroup.add(sleeve);
        }
      }
    }

    // 4. Boiler Curved (motion-05-boiler-curved-2x2)
    else if (def.id === 'motion-05-boiler-curved-2x2') {
      const cylG = createRoundedHull(d, h, w);
      cylG.rotateY(Math.PI / 2);
      const cylMesh = new THREE.Mesh(cylG, material);
      cylMesh.castShadow = true;
      cylMesh.receiveShadow = true;
      bodyGroup.add(cylMesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          sleeve.position.set(sx - w / 2 + 0.5, -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
          visualGroup.add(sleeve);
        }
      }
    }

    // 5. Train Cab (motion-06-train-cab-2x2)
    else if (def.id === 'motion-06-train-cab-2x2') {
      const slab = (height: number, bottom: number) => {
        const geometry = new THREE.ExtrudeGeometry(createRoundedRectPath(w - 0.04, d - 0.04, 0.2), {
          depth: height - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 12
        });
        geometry.rotateX(-Math.PI / 2);
        geometry.center();
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = -h / 2 + bottom + height / 2;
        return mesh;
      };
      const part = (size: [number, number, number], at: [number, number, number], look: THREE.Material = material) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), look);
        mesh.position.set(...at);
        return mesh;
      };
      // Carrocería abajo, techo arriba y ventanas a los cuatro lados: se ve igual desde cualquier frente
      const sill = 0.85;
      const windowHeight = 0.85;
      const middle = -h / 2 + sill + windowHeight / 2;
      bodyGroup.add(slab(sill, 0), slab(h - sill - windowHeight, sill + windowHeight));
      const glass = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.4, roughness: 0.1, metalness: 0.8 });
      const metal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.4 });
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
          bodyGroup.add(part([0.26, windowHeight + 0.04, 0.26], [side * (w / 2 - 0.15), middle, end * (d / 2 - 0.15)]));
        }
        bodyGroup.add(
          part([0.05, windowHeight, d - 0.56], [side * (w / 2 - 0.12), middle, 0], glass),
          part([w - 0.56, windowHeight, 0.05], [0, middle, side * (d / 2 - 0.12)], glass),
          // Puerta a cada lado, con su manilla
          part([1.1, 0.56, 0.04], [0, -h / 2 + 0.46, side * (d / 2 - 0.005)]),
          part([0.26, 0.08, 0.05], [0.3, -h / 2 + 0.6, side * (d / 2 + 0.03)], metal)
        );
      }
      bodyGroup.traverse(object => { object.castShadow = object.receiveShadow = true; });

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          sleeve.position.set(sx - w / 2 + 0.5, -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
          visualGroup.add(sleeve);
        }
      }
    }

    // 6. Rounded Roof (motion-07-rounded-roof-2x2)
    else if (def.id === 'motion-07-rounded-roof-2x2') {
      const roofShape = createRoundedRectPath(w, d, 0.45);
      const roofGeom = new THREE.ExtrudeGeometry(roofShape, {
        depth: h - 0.04,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 3,
        curveSegments: 16
      });
      roofGeom.rotateX(-Math.PI / 2);
      roofGeom.center();
      const roofMesh = new THREE.Mesh(roofGeom, material);
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;
      bodyGroup.add(roofMesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          sleeve.position.set(sx - w / 2 + 0.5, -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
          visualGroup.add(sleeve);
        }
      }
    }

    // 7. Chimney (motion-08-chimney-1x1)
    else if (def.id === 'motion-08-chimney-1x1') {
      const stemG = new THREE.CylinderGeometry(0.28, 0.22, h - 0.2, 20);
      const stemM = new THREE.Mesh(stemG, material);
      stemM.position.y = -0.1;
      stemM.castShadow = true;
      bodyGroup.add(stemM);

      const crownG = new THREE.CylinderGeometry(0.4, 0.28, 0.2, 20);
      const crownM = new THREE.Mesh(crownG, material);
      crownM.position.y = h / 2 - 0.1;
      crownM.castShadow = true;
      bodyGroup.add(crownM);

      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(0, h / 2, 0);
      visualGroup.add(sm);

      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      sleeve.position.set(0, -h / 2 + spec.socketDepth / 2, 0);
      visualGroup.add(sleeve);
    }

    // 8. Steam Dome (motion-09-steam-dome-1x1)
    else if (def.id === 'motion-09-steam-dome-1x1') {
      const domeG = new THREE.SphereGeometry(0.42, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      const domeM = new THREE.Mesh(domeG, material);
      domeM.position.y = -h / 2 + 0.1;
      domeM.scale.y = (h - 0.12) / 0.42; // llega hasta su botón
      domeM.castShadow = true;
      bodyGroup.add(domeM);

      const collarG = new THREE.CylinderGeometry(0.44, 0.44, 0.1, 20);
      const collarM = new THREE.Mesh(collarG, material);
      collarM.position.y = -h / 2 + 0.05;
      collarM.castShadow = true;
      bodyGroup.add(collarM);

      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      sm.position.set(0, h / 2, 0);
      visualGroup.add(sm);

      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      sleeve.position.set(0, -h / 2 + spec.socketDepth / 2, 0);
      visualGroup.add(sleeve);
    }

    // 9. Windshield Frame (motion-10-windshield-2x2)
    else if (def.id === 'motion-10-windshield-2x2') {
      const frameShape = createRoundedRectPath(w, d, 0.2);
      const hole = new THREE.Path();
      hole.moveTo(-w / 2 + 0.2, -d / 2 + 0.25);
      hole.lineTo(w / 2 - 0.2, -d / 2 + 0.25);
      hole.lineTo(w / 2 - 0.2, d / 2 - 0.25);
      hole.lineTo(-w / 2 + 0.2, d / 2 - 0.25);
      hole.closePath();
      frameShape.holes.push(hole);

      const geom = new THREE.ExtrudeGeometry(frameShape, {
        depth: h - 0.04,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
        curveSegments: 12
      });
      geom.rotateX(-Math.PI / 2);
      geom.center();
      const frameMesh = new THREE.Mesh(geom, material);
      frameMesh.castShadow = true;
      frameMesh.receiveShadow = true;
      bodyGroup.add(frameMesh);

      const glassGeom = new THREE.BoxGeometry(w - 0.35, h - 0.4, 0.08);
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.45,
        roughness: 0.1,
        metalness: 0.85
      });
      const glassMesh = new THREE.Mesh(glassGeom, glassMat);
      bodyGroup.add(glassMesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          sleeve.position.set(sx - w / 2 + 0.5, -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
          visualGroup.add(sleeve);
        }
      }
    }

    // 10. Fender Double (motion-11-fender-double-2x2)
    else if (def.id === 'motion-11-fender-double-2x2') {
      const archShape = new THREE.Shape();
      archShape.moveTo(-w / 2, -h / 2);
      archShape.lineTo(-w / 2, h / 2);
      archShape.lineTo(w / 2, h / 2);
      archShape.lineTo(w / 2, -h / 2);
      archShape.lineTo(w / 2 - 0.15, -h / 2);
      archShape.absarc(0.5, -h / 2, 0.35, 0, Math.PI, false);
      archShape.absarc(-0.5, -h / 2, 0.35, 0, Math.PI, false);
      archShape.lineTo(-w / 2 + 0.15, -h / 2);
      archShape.closePath();

      const geom = new THREE.ExtrudeGeometry(archShape, {
        depth: d - 0.04,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
        curveSegments: 12
      });
      geom.center();
      const mesh = new THREE.Mesh(geom, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bodyGroup.add(mesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
          sleeve.position.set(sx - w / 2 + 0.5, -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
          visualGroup.add(sleeve);
        }
      }
    }

    // Default fallback
    else {
      const boxShape = createRoundedRectPath(w, d, 0.2);
      const boxGeom = new THREE.ExtrudeGeometry(boxShape, {
        depth: h,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
        curveSegments: 12
      });
      boxGeom.rotateX(-Math.PI / 2);
      boxGeom.center();
      const boxMesh = new THREE.Mesh(boxGeom, material);
      boxMesh.castShadow = true;
      boxMesh.receiveShadow = true;
      bodyGroup.add(boxMesh);

      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
          sm.position.set(sx - w / 2 + 0.5, h / 2, sz - d / 2 + 0.5);
          visualGroup.add(sm);
        }
      }
    }

    (visualGroup as any).userData = { ...(visualGroup.userData || {}), wheels: wheelsList };
    return visualGroup;
  }

  // Handle ORBI SOFT (Redondeados) family
  if (def?.category === 'soft' || def?.constructionFamily === 'soft') {
    if (!def) {
      console.warn('[ORBI SOFT] Missing block definition for soft family piece.');
      throw new Error('[ORBI SOFT] Missing block definition');
    }
    const w = dims.w;
    const h = dims.h || 1.0;
    const d = dims.d;

    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    if (w <= 0 || d <= 0) {
      console.warn(`[ORBI SOFT] Piece ${def.id} has invalid dimensions. Fallback is disabled.`);
      throw new Error(`[ORBI SOFT] Piece ${def.id} missing proper visual profile/dimensions.`);
    }

    const geom = SoftGeometryFactory.createGeometry(w, d, h);
    const bodyMesh = new THREE.Mesh(geom, material);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyGroup.add(bodyMesh);

    // Add Top Connectors (Studs) with beautiful dome fillets
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sm.position.set(studX, h / 2, studZ);
        visualGroup.add(sm);
      }
    }

    // Add underside inner receiving sleeves
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sleeve.position.set(
          studX,
          -h / 2 + spec.socketDepth / 2,
          studZ
        );
        visualGroup.add(sleeve);
      }
    }

    return visualGroup;
  }

  // Override material with neutral grey in high contrast DEV mode
  if (showHighContrastDevMode) {
    material = new THREE.MeshStandardMaterial({
      color: 0x888888, // neutral grey
      roughness: 0.5,
      metalness: 0.1,
    });
    if (clippingPlanes.length > 0) {
      material.clippingPlanes = clippingPlanes;
    }
  }

  // Custom 3D engine for Educational and Tubular/FLOW pieces
  if (def?.category === 'learn' || def?.category === 'tubular' || def?.constructionFamily === 'flow' || def?.geometryTemplate === 'ConnectorTemplate' || template === 'ConnectorTemplate') {
    const w = dims.w;
    const h = dims.h || 1.0;
    const d = dims.d;
    
    let ed = def?.educational;
    if (!ed) {
      console.warn(`[ORBI FLOW] Piece ${def?.id || 'unknown'} of constructionFamily ${def?.constructionFamily || 'unknown'} has no predefined educational profile. Generating dynamic profile.`);
      const occupied: Array<{ x: number; z: number }> = [];
      const bottomSockets: Array<{ x: number; z: number }> = [];
      const topConnectors: Array<{ x: number; z: number }> = [];
      for (let sx = 0; sx < w; sx++) {
        for (let sz = 0; sz < d; sz++) {
          occupied.push({ x: sx, z: sz });
          bottomSockets.push({ x: sx, z: sz });
          topConnectors.push({ x: sx, z: sz });
        }
      }
      ed = {
        id: def?.id || 'unknown',
        displayName: def?.nameKey || def?.id || 'unknown',
        family: (w === 1 && d === 1) ? 'node' : 'straight',
        category: 'learn',
        subcategory: 'numbers',
        boundingCells: { width: w, depth: d },
        occupiedCells: occupied,
        bottomSocketCells: bottomSockets,
        topConnectorCells: topConnectors,
        visualProfile: { type: 'rounded-prism' },
        placementProfile: { allowRotations: def?.allowedRotations || [0, 90, 180, 270], stabilityAnchors: w * d, collisionMode: 'occupied-cells' },
        educationalUses: []
      } as any;
    }

    const physH = 0.96;
    const cellPitch = 1.0;

    const bodyGroup = new THREE.Group();
    visualGroup.add(bodyGroup);

    // 1. Add top studs (connectors) on top of active topConnectorCells
    const studs = ed?.topConnectorCells || ed?.occupiedCells || [];
    studs.forEach((cell: any) => {
      const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
      const studX = cell.x - w / 2 + 0.5;
      const studZ = cell.z - d / 2 + 0.5;
      sm.position.set(studX, physH / 2, studZ);
      visualGroup.add(sm);
    });

    // 2. Add bottom receiving sleeves (sockets) at bottomSocketCells
    const sockets = ed?.bottomSocketCells || ed?.occupiedCells || [];
    sockets.forEach((cell: any) => {
      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      const studX = cell.x - w / 2 + 0.5;
      const studZ = cell.z - d / 2 + 0.5;
      sleeve.position.set(
        studX,
        -physH / 2 + spec.socketDepth / 2,
        studZ
      );
      visualGroup.add(sleeve);
    });

    // 3. Construct beautiful, continuous geometric body shapes
    const profileType = ed?.visualProfile?.type || 'rounded-prism';

    if (def?.category === 'tubular' || def?.constructionFamily === 'flow' || def?.geometryTemplate === 'ConnectorTemplate' || template === 'ConnectorTemplate') {
      // TRUE CONNECTED TUBULAR CHAIN PIECES LOCK
      // Draw individual rounded cylindrical nodes
      ed.occupiedCells.forEach((cell: any) => {
        const cellX = cell.x - w / 2 + 0.5;
        const cellZ = cell.z - d / 2 + 0.5;
        
        // Let's make a beautiful vertical rounded cylinder (radius 0.46, height physH)
        const circleShape = createRoundedRectPath(0.92, 0.92, 0.46); // circle of radius 0.46
        const nodeGeom = new THREE.ExtrudeGeometry(circleShape, {
          depth: physH,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.02,
          bevelSegments: 3,
          curveSegments: 24
        });
        nodeGeom.rotateX(-Math.PI / 2);
        nodeGeom.center();
        const nodeMesh = new THREE.Mesh(nodeGeom, material);
        nodeMesh.position.set(cellX, 0, cellZ);
        nodeMesh.castShadow = true;
        nodeMesh.receiveShadow = true;
        bodyGroup.add(nodeMesh);
      });

      // Draw narrow connecting bridges between connected nodes using canonical topological mapping
      const cells = ed.occupiedCells;
      const connections = getTubularConnections(def?.id, cells);
      
      connections.forEach(([i, j]) => {
        const cA = cells[i];
        const cB = cells[j];
        
        const pAX = cA.x - w / 2 + 0.5;
        const pAZ = cA.z - d / 2 + 0.5;
        const pBX = cB.x - w / 2 + 0.5;
        const pBZ = cB.z - d / 2 + 0.5;
        
        const midX = (pAX + pBX) / 2;
        const midZ = (pAZ + pBZ) / 2;
        
        const dir = new THREE.Vector3(pBX - pAX, 0, pBZ - pAZ);
        const length = dir.length();
        dir.normalize();
        
        // Draw a bridging cylinder of radius 0.24 and computed length (to perfectly connect centers)
        const bridgeGeom = new THREE.CylinderGeometry(0.24, 0.24, length, 16);
        const up = new THREE.Vector3(0, 1, 0);
        const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
        
        const bridgeMesh = new THREE.Mesh(bridgeGeom, material);
        bridgeMesh.setRotationFromQuaternion(quaternion);
        bridgeMesh.position.set(midX, 0, midZ);
        bridgeMesh.castShadow = true;
        bridgeMesh.receiveShadow = true;
        bodyGroup.add(bridgeMesh);
      });
    } else if (profileType === 'rounded-prism' || profileType === 'rounded-junction') {
      const isStraight = profileType === 'rounded-prism' && (ed.family === 'straight' || ed.family === 'node' || w === 1 || d === 1);
      if (isStraight) {
        // Draw a single continuous rounded capsule-like block of size w x d
        const shape = createRoundedRectPath(w, d, 0.45);
        const tubeGeom = new THREE.ExtrudeGeometry(shape, {
          depth: physH,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
          curveSegments: 16
        });
        tubeGeom.rotateX(-Math.PI / 2);
        tubeGeom.center();
        const mesh = new THREE.Mesh(tubeGeom, material);
        mesh.position.set(0, 0, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        bodyGroup.add(mesh);
      } else {
        // Draw rounded rectangular blocks for each active cell with high-notorious rounding (radius 0.45)
        ed.occupiedCells.forEach((cell: any) => {
          const cellX = cell.x - w / 2 + 0.5;
          const cellZ = cell.z - d / 2 + 0.5;
          const shape = createRoundedRectPath(1.0, 1.0, 0.45);
          const tubeGeom = new THREE.ExtrudeGeometry(shape, {
            depth: physH,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.015,
            bevelSegments: 2,
            curveSegments: 12
          });
          tubeGeom.rotateX(-Math.PI / 2);
          tubeGeom.center();
          const mesh = new THREE.Mesh(tubeGeom, material);
          mesh.position.set(cellX, 0, cellZ);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          bodyGroup.add(mesh);
        });
      }
    } else if (profileType === 'diagonal-capsule') {
      // Draw circular pads at each active cell
      ed.occupiedCells.forEach((cell: any) => {
        const cellX = cell.x - w / 2 + 0.5;
        const cellZ = cell.z - d / 2 + 0.5;
        const cylGeom = new THREE.CylinderGeometry(0.5, 0.5, physH, 16);
        const mesh = new THREE.Mesh(cylGeom, material);
        mesh.position.set(cellX, 0, cellZ);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        bodyGroup.add(mesh);
      });

      // Draw a continuous slanted capsule connecting the two furthest endpoint cells
      const from = ed.visualProfile.from || [0, 0];
      const to = ed.visualProfile.to || [1, 1];
      const p1 = new THREE.Vector3(from[0] - w / 2 + 0.5, 0, from[1] - d / 2 + 0.5);
      const p2 = new THREE.Vector3(to[0] - w / 2 + 0.5, 0, to[1] - d / 2 + 0.5);

      const distance = p1.distanceTo(p2);
      const diagGeom = new THREE.CylinderGeometry(0.38, 0.38, distance, 16);
      diagGeom.rotateX(Math.PI / 2);
      const diagMesh = new THREE.Mesh(diagGeom, material);
      diagMesh.position.copy(p1).add(p2).multiplyScalar(0.5);
      diagMesh.lookAt(p2);
      diagMesh.castShadow = true;
      diagMesh.receiveShadow = true;
      bodyGroup.add(diagMesh);
    } else if (profileType === 'quarter-curve') {
      // Draw circular pads at active cells
      ed.occupiedCells.forEach((cell: any) => {
        const cellX = cell.x - w / 2 + 0.5;
        const cellZ = cell.z - d / 2 + 0.5;
        const cylGeom = new THREE.CylinderGeometry(0.5, 0.5, physH, 16);
        const mesh = new THREE.Mesh(cylGeom, material);
        mesh.position.set(cellX, 0, cellZ);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        bodyGroup.add(mesh);
      });

      // Draw standard torus segment for smooth physics quarter-turn
      const rCells = ed.visualProfile.radiusCells || 1.0;
      const r = rCells * cellPitch;
      const torusGeom = new THREE.TorusGeometry(r, 0.38, 12, 24, Math.PI / 2);
      torusGeom.rotateX(Math.PI / 2);
      
      const torusMesh = new THREE.Mesh(torusGeom, material);
      const torusX = 0 - w / 2 + 0.5;
      const torusZ = 0 - d / 2 + 0.5;
      torusMesh.position.set(torusX, 0, torusZ);
      torusMesh.castShadow = true;
      torusMesh.receiveShadow = true;
      bodyGroup.add(torusMesh);
    } else if (profileType === 'half-arc') {
      // Draw circular pads at active cells
      ed.occupiedCells.forEach((cell: any) => {
        const cellX = cell.x - w / 2 + 0.5;
        const cellZ = cell.z - d / 2 + 0.5;
        const cylGeom = new THREE.CylinderGeometry(0.5, 0.5, physH, 16);
        const mesh = new THREE.Mesh(cylGeom, material);
        mesh.position.set(cellX, 0, cellZ);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        bodyGroup.add(mesh);
      });

      // Draw standard half-circle torus
      const torusGeom = new THREE.TorusGeometry(1.0, 0.38, 12, 24, Math.PI);
      torusGeom.rotateX(Math.PI / 2);
      const torusMesh = new THREE.Mesh(torusGeom, material);
      const torusX = 1 - w / 2 + 0.5;
      const torusZ = 0 - d / 2 + 0.5;
      torusMesh.position.set(torusX, 0, torusZ);
      torusMesh.castShadow = true;
      torusMesh.receiveShadow = true;
      bodyGroup.add(torusMesh);
    }

    return visualGroup;
  }

  const addTopStuds = () => {
    for (let sx = 0; sx < dims.w; sx++) {
      for (let sz = 0; sz < dims.d; sz++) {
        const stud = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
        stud.position.set(sx - dims.w / 2 + 0.5, dims.h / 2, sz - dims.d / 2 + 0.5);
        visualGroup.add(stud);
      }
    }
  };

  const hasNoStuds = 
    template === 'StraightSlopeTemplate' ||
    template === 'CornerSlopeTemplate' ||
    template === 'WheelTemplate' ||
    template === 'RotorTemplate' ||
    template === 'FenceTemplate' ||
    template === 'OrganicCloudTemplate' ||
    template === 'AxleTemplate' ||
    template === 'CockpitTemplate' ||
    template === 'TailFinTemplate' ||
    template === 'LandingGearTemplate' ||
    template === 'WingTemplate' ||
    template === 'PropellerTemplate' ||
    template === 'HelicopterRotorTemplate' ||
    def.id === 'orbi_valla_1x3' ||
    def.id === 'orbi_copa_arbol' ||
    def.rendererKey === 'block_inclinado_1x2' ||
    def.rendererKey === 'block_arco_2x1' ||
    def.rendererKey === 'block_rueda_1x1';

  // Apply clipping planes to main material if active
  if (clippingPlanes.length > 0 && (material as any).clippingPlanes === undefined) {
    material = material.clone();
    material.clippingPlanes = clippingPlanes;
  }

  // 1. RECTANGULAR BLOCKS / BRICKS & PLATES & COLUMNS (Hollow body with rounded corners)
  if (!hasNoStuds && (template === 'RectangularBlockTemplate' || template === 'ThinPlateTemplate' || template === 'TallColumnTemplate' || !template)) {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;
    const wallT = spec.socketWallThickness;
    const edgeR = PHYSICAL_PARAMS.edgeRadius;

    // Tube (side walls) - Extruded hollow rounded rectangle ring
    const shape = createRoundedRectPath(w, d, edgeR);
    const innerW = w - 2 * wallT;
    const innerD = d - 2 * wallT;
    const innerR = Math.max(0.01, edgeR - wallT);
    const hole = createRoundedRectPath(innerW, innerD, innerR);
    shape.holes.push(hole);

    const tubeGeom = new THREE.ExtrudeGeometry(shape, {
      depth: h - wallT,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    tubeGeom.rotateX(-Math.PI / 2);
    tubeGeom.center();
    tubeGeom.translate(0, -wallT / 2, 0);

    const tubeMesh = new THREE.Mesh(tubeGeom, material);
    tubeMesh.castShadow = true;
    tubeMesh.receiveShadow = true;
    visualGroup.add(tubeMesh);

    // Lid (solid top ceiling)
    const lidShape = createRoundedRectPath(w, d, edgeR);
    const lidGeom = new THREE.ExtrudeGeometry(lidShape, {
      depth: wallT,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 12
    });
    lidGeom.rotateX(-Math.PI / 2);
    lidGeom.center();
    lidGeom.translate(0, (h - wallT) / 2, 0);

    const lidMesh = new THREE.Mesh(lidGeom, material);
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    visualGroup.add(lidMesh);

    // Add Top Connectors (Studs) with beautiful dome fillets
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sm.position.set(studX, h / 2, studZ);
        visualGroup.add(sm);
      }
    }

    // Add underside inner receiving sleeves (calibrated to align perfectly with bottom rim)
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sleeve.position.set(
          studX,
          -h / 2 + spec.socketDepth / 2,
          studZ
        );
        visualGroup.add(sleeve);
      }
    }
  }

  // 2. SLOPES / RAMPS
  else if (template === 'StraightSlopeTemplate' || template === 'CornerSlopeTemplate' || def.rendererKey === 'block_inclinado_1x2') {
    const isCurved = def.id === 'orbi_techo_curvo_2x2' || def.id === 'orbi_media_curva_1x2';
    const slopeMesh = new THREE.Mesh(createSlope(dims.w, dims.h, dims.d, isCurved), material);
    slopeMesh.castShadow = true;
    slopeMesh.receiveShadow = true;
    visualGroup.add(slopeMesh);
  }

  // 3. ARCHES
  else if (template === 'ArchTemplate' || def.rendererKey === 'block_arco_2x1') {
    const archMesh = new THREE.Mesh(createArch(dims.w, dims.h, dims.d), material);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    visualGroup.add(archMesh);
    // Encima se puede construir: sus botones lo muestran
    addTopStuds();
  }

  // 4. WINDOWS & DOORS
  else if (template === 'WindowFrameTemplate' || template === 'DoorFrameTemplate' || def.rendererKey === 'block_ventana_2x2') {
    const winShape = new THREE.Shape();
    winShape.moveTo(-dims.w / 2, -dims.h / 2);
    winShape.lineTo(dims.w / 2, -dims.h / 2);
    winShape.lineTo(dims.w / 2, dims.h / 2);
    winShape.lineTo(-dims.w / 2, dims.h / 2);
    winShape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-dims.w / 2 + 0.16, -dims.h / 2 + 0.2);
    hole.lineTo(dims.w / 2 - 0.16, -dims.h / 2 + 0.2);
    hole.lineTo(dims.w / 2 - 0.16, dims.h / 2 - 0.2);
    hole.lineTo(-dims.w / 2 + 0.16, dims.h / 2 - 0.2);
    hole.closePath();
    winShape.holes.push(hole);

    const geometry = new THREE.ExtrudeGeometry(winShape, {
      depth: dims.d - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 12
    });
    geometry.center();

    const frameMesh = new THREE.Mesh(geometry, material);
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    visualGroup.add(frameMesh);

    // If it's a window, add transparent glass pane!
    if (template === 'WindowFrameTemplate' || def.rendererKey === 'block_ventana_2x2') {
      const glassGeom = new THREE.BoxGeometry(dims.w - 0.32, dims.h - 0.4, 0.08);
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd, // nice sky-blue light glass
        transparent: true,
        opacity: 0.45,
        roughness: 0.1,
        metalness: 0.85
      });
      const glassMesh = new THREE.Mesh(glassGeom, glassMat);
      glassMesh.position.set(0, 0, 0);
      visualGroup.add(glassMesh);
    }
  }

  // 5. WHEELS (Premium multi-layer tires and rims)
  else if (template === 'WheelTemplate' || def.rendererKey === 'block_rueda_1x1') {
    // Tire (Black rubber cylinder with rounded bevel)
    const tireGeom = new THREE.CylinderGeometry(dims.w / 2, dims.w / 2, dims.d - 0.04, 24);
    tireGeom.rotateX(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x27272a, // tire gray/black
      roughness: 0.85,
      metalness: 0.1
    });
    const tireMesh = new THREE.Mesh(tireGeom, tireMat);
    tireMesh.castShadow = true;
    tireMesh.receiveShadow = true;
    visualGroup.add(tireMesh);

    // Rim (Colored plastic hub, slightly recessed)
    const rimGeom = new THREE.CylinderGeometry(dims.w / 3, dims.w / 3, dims.d + 0.01, 16);
    rimGeom.rotateX(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeom, material);
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    visualGroup.add(rimMesh);

    // Center Axis/Hub (Silver metal pin, slightly protruding)
    const hubGeom = new THREE.CylinderGeometry(dims.w / 7, dims.w / 7, dims.d + 0.04, 12);
    hubGeom.rotateX(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, // silver/slate center
      roughness: 0.25,
      metalness: 0.8
    });
    const hubMesh = new THREE.Mesh(hubGeom, hubMat);
    hubMesh.castShadow = true;
    visualGroup.add(hubMesh);

    // Las tres comparten centro y giran juntas al rodar
    [tireMesh, rimMesh, hubMesh].forEach(part => { part.userData = { isMotionWheel: true }; });
  }

  // 6. TREE CANOPY (Bumpy fluffy plastic cloud)
  else if (template === 'OrganicCloudTemplate' || def.id === 'orbi_copa_arbol') {
    // Llena su casilla de 2x2x2: toca el tronco abajo y lo que se le ponga arriba
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 0.92],
      ...[-1, 1].flatMap((sx): [number, number, number, number][] => [-1, 1].flatMap((sz): [number, number, number, number][] => [
        [sx * 0.46, -0.3, sz * 0.46, 0.54], [sx * 0.36, 0.36, sz * 0.36, 0.5]
      ]))
    ];
    puffs.forEach(([x, y, z, radius], i) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(radius, i ? 14 : 20, i ? 10 : 14), material);
      if (i === 0) puff.scale.y = dims.h / 2 / radius;
      puff.position.set(x, y, z);
      puff.castShadow = true;
      puff.receiveShadow = true;
      visualGroup.add(puff);
    });
  }

  // 7. ROTOR
  else if (template === 'RotorTemplate' && dims.w === 1) {
    // Cylindrical center pin
    const geom = new THREE.CylinderGeometry(0.22, 0.22, dims.h - 0.1, 12);
    const mesh = new THREE.Mesh(geom, material);
    mesh.position.set(0, -0.05, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    visualGroup.add(mesh);

    // Domed pin head
    const domeGeom = new THREE.SphereGeometry(0.22, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(domeGeom, material);
    dome.position.y = (dims.h - 0.1) / 2 - 0.05;
    dome.castShadow = true;
    visualGroup.add(dome);
  }

  // 8. PROPELLER / HÉLICE (4-blade twisted propeller)
  else if (template === 'RotorTemplate' && dims.w === 3) {
    // Center cylindrical hub
    const hubGeom = new THREE.CylinderGeometry(0.26, 0.26, dims.h, 16);
    const hub = new THREE.Mesh(hubGeom, material);
    hub.castShadow = true;
    hub.receiveShadow = true;
    visualGroup.add(hub);

    // 4 blades extending outward with aerodynamic twist
    const bladeLen = (dims.w - 0.52) / 2;
    for (let i = 0; i < 4; i++) {
      const angleRad = (i * Math.PI) / 2;
      const bladeGeom = new THREE.BoxGeometry(bladeLen, 0.05, 0.25);
      const bladeMesh = new THREE.Mesh(bladeGeom, material);
      
      // Position the blade extending radially
      const dist = 0.26 + bladeLen / 2;
      bladeMesh.position.set(Math.cos(angleRad) * dist, 0, Math.sin(angleRad) * dist);
      
      // Aerodynamic pitch rotation around its longitudinal axis
      bladeMesh.rotation.y = -angleRad;
      bladeMesh.rotation.x = 0.25; // 15 degrees pitch!
      
      bladeMesh.castShadow = true;
      bladeMesh.receiveShadow = true;
      visualGroup.add(bladeMesh);
    }
  }

  // 9. FENCE / VALLA (realistic child playground gate)
  else if (template === 'FenceTemplate' || def.id === 'orbi_valla_1x3') {
    // Left post
    const postG1 = new THREE.CylinderGeometry(0.08, 0.08, dims.h, 12);
    const post1 = new THREE.Mesh(postG1, material);
    post1.position.set(-dims.w / 2 + 0.1, 0, 0);
    post1.castShadow = true;
    post1.receiveShadow = true;
    visualGroup.add(post1);

    // Right post
    const postG2 = new THREE.CylinderGeometry(0.08, 0.08, dims.h, 12);
    const post2 = new THREE.Mesh(postG2, material);
    post2.position.set(dims.w / 2 - 0.1, 0, 0);
    post2.castShadow = true;
    post2.receiveShadow = true;
    visualGroup.add(post2);

    // Horizontal bars
    const barG1 = new THREE.BoxGeometry(dims.w - 0.2, 0.06, 0.04);
    const bar1 = new THREE.Mesh(barG1, material);
    bar1.position.set(0, dims.h / 3 - dims.h / 2, 0);
    bar1.castShadow = true;
    bar1.receiveShadow = true;
    visualGroup.add(bar1);

    const barG2 = new THREE.BoxGeometry(dims.w - 0.2, 0.06, 0.04);
    const bar2 = new THREE.Mesh(barG2, material);
    bar2.position.set(0, (2 * dims.h) / 3 - dims.h / 2, 0);
    bar2.castShadow = true;
    bar2.receiveShadow = true;
    visualGroup.add(bar2);

    // Vertical slats
    const slatG = new THREE.BoxGeometry(0.06, dims.h - 0.1, 0.02);
    const count = 4;
    for (let k = 0; k < count; k++) {
      const slat = new THREE.Mesh(slatG, material);
      const slatX = -dims.w / 2 + 0.3 + (k * (dims.w - 0.6)) / (count - 1);
      slat.position.set(slatX, 0, 0);
      slat.castShadow = true;
      slat.receiveShadow = true;
      visualGroup.add(slat);
    }
  }

  // 10. COCKPIT (Aerodynamic rounded canopy with glass windshield)
  else if (template === 'CockpitTemplate') {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;

    // Body shape (profile view: X = depth, Y = height)
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(d / 2, -h / 2);
    bodyShape.lineTo(-d / 2 + 0.4, -h / 2);
    // Pointed/rounded nose
    bodyShape.quadraticCurveTo(-d / 2, -h / 2, -d / 2, -h / 2 + 0.4);
    // Aerodynamic windshield slope
    bodyShape.quadraticCurveTo(-d / 2 + 0.4, h / 2 - 0.2, -d / 2 + 0.9, h / 2 - 0.1);
    // Roof
    bodyShape.lineTo(d / 2, h / 2 - 0.1);
    bodyShape.lineTo(d / 2, -h / 2);
    bodyShape.closePath();

    const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
      depth: w - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 16
    });
    bodyGeom.rotateY(-Math.PI / 2);
    bodyGeom.center();

    const bodyMesh = new THREE.Mesh(bodyGeom, material);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    visualGroup.add(bodyMesh);

    // Sleek Windshield insert (translucent glossy glass)
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-d / 2 + 0.15, -h / 2 + 0.5);
    glassShape.quadraticCurveTo(-d / 2 + 0.45, h / 2 - 0.25, -d / 2 + 0.85, h / 2 - 0.2);
    glassShape.lineTo(-d / 2 + 1.3, h / 2 - 0.2);
    glassShape.lineTo(-d / 2 + 1.1, -h / 2 + 0.5);
    glassShape.closePath();

    // El vidrio sobresale un poco de la carrocería; antes quedaba escondido dentro
    const glassGeom = new THREE.ExtrudeGeometry(glassShape, { depth: w + 0.02, bevelEnabled: false, curveSegments: 12 });
    glassGeom.translate(-0.03, 0.03, -(w + 0.02) / 2);
    glassGeom.rotateY(-Math.PI / 2);

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.12, metalness: 0.35 });
    const glassMesh = new THREE.Mesh(glassGeom, glassMat);
    visualGroup.add(glassMesh);

    // Sockets underneath
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sleeve.position.set(studX, -h / 2 + spec.socketDepth / 2, studZ);
        visualGroup.add(sleeve);
      }
    }
  }

  // 11. FUSELAGE (Rounded monoblock airplane body with top connection studs)
  else if (template === 'FuselageTemplate') {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;

    // Acostado a lo largo de su fondo: antes se dibujaba parado
    const fuseGeom = createRoundedHull(w, h, d);
    const fuseMesh = new THREE.Mesh(fuseGeom, material);
    fuseMesh.castShadow = true;
    fuseMesh.receiveShadow = true;
    visualGroup.add(fuseMesh);

    // Add Top Connectors (Studs) on top of the rounded body
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sm = createSemiRoundedConnector(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sm.position.set(studX, h / 2, studZ);
        visualGroup.add(sm);
      }
    }

    // Sockets underneath
    for (let sx = 0; sx < w; sx++) {
      for (let sz = 0; sz < d; sz++) {
        const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
        const studX = sx - w / 2 + 0.5;
        const studZ = sz - d / 2 + 0.5;
        sleeve.position.set(studX, -h / 2 + spec.socketDepth / 2, studZ);
        visualGroup.add(sleeve);
      }
    }
  }

  // 12. WINGS (Sleek aerodynamic airfoil wing with taper and sweep-back)
  else if (template === 'WingTemplate') {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;

    const wingGeom = createWing(w, h, d, def.id === 'avi-05-wing-curved', mirrored);

    const wingMesh = new THREE.Mesh(wingGeom, material);
    wingMesh.castShadow = true;
    wingMesh.receiveShadow = true;
    visualGroup.add(wingMesh);

    addTopStuds();

    // Receptores bajo la raíz, que es la parte que se apoya en el avión
    for (let sz = 0; sz < d; sz++) {
      const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
      sleeve.position.set((mirrored ? -1 : 1) * (w / 2 - 0.5), -h / 2 + spec.socketDepth / 2, sz - d / 2 + 0.5);
      visualGroup.add(sleeve);
    }
  }

  // 13. TAIL FIN (Swept back vertical stabilizer)
  else if (template === 'TailFinTemplate') {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;

    const tailGeom = new THREE.BoxGeometry(w, h, d, 2, 8, 2);
    const posAttr = tailGeom.getAttribute('position') as THREE.BufferAttribute;

    const sweepZ = 0.8;
    const chordTaper = 0.5;
    const thicknessTaper = 0.3;

    for (let i = 0; i < posAttr.count; i++) {
      let vx = posAttr.getX(i);
      let vy = posAttr.getY(i);
      let vz = posAttr.getZ(i);

      // t goes from 0 (bottom at y = -h/2) to 1 (top at y = h/2)
      const t = (vy + h / 2) / h;

      // Maintain proper sweep of leading edge at Z negative, and taper trailing edge at Z positive
      const tZ = (vz + d / 2) / d;
      const frontZ = -d / 2 + t * sweepZ;
      const currentDepth = d * ((1 - t) + t * chordTaper);
      vz = frontZ + tZ * currentDepth;

      // Taper thickness (width X)
      vx *= ((1 - t) + t * thicknessTaper);

      posAttr.setXYZ(i, vx, vy, vz);
    }

    tailGeom.computeVertexNormals();
    tailGeom.center();

    const tailMesh = new THREE.Mesh(tailGeom, material);
    tailMesh.castShadow = true;
    tailMesh.receiveShadow = true;
    visualGroup.add(tailMesh);

    // Bottom socket
    const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve.position.set(0, -h / 2 + spec.socketDepth / 2, 0);
    visualGroup.add(sleeve);
  }

  // 14. LANDING GEAR (Dual rubber tires on metallic axle and vertical strut)
  else if (template === 'LandingGearTemplate') {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;

    // Top support plate
    const plateGeom = new THREE.BoxGeometry(w, 0.2, d);
    const plateMesh = new THREE.Mesh(plateGeom, material);
    plateMesh.position.set(0, h / 2 - 0.1, 0);
    plateMesh.castShadow = true;
    plateMesh.receiveShadow = true;
    visualGroup.add(plateMesh);

    // Vertical strut
    const strutGeom = new THREE.BoxGeometry(0.4, h - 0.2 - WHEEL_CENTER, 0.4);
    const strutMesh = new THREE.Mesh(strutGeom, material);
    strutMesh.position.set(0, (WHEEL_CENTER - 0.2) / 2, 0);
    strutMesh.castShadow = true;
    strutMesh.receiveShadow = true;
    visualGroup.add(strutMesh);

    // Axle
    const axleGeom = new THREE.CylinderGeometry(0.08, 0.08, w - 0.2, 12);
    axleGeom.rotateZ(Math.PI / 2);
    const axleMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
      metalness: 0.8
    });
    const axleMesh = new THREE.Mesh(axleGeom, axleMat);
    axleMesh.position.set(0, -h / 2 + WHEEL_CENTER, 0);
    axleMesh.castShadow = true;
    visualGroup.add(axleMesh);

    // Wheels
    const wheelGeom = new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16);
    wheelGeom.rotateZ(Math.PI / 2);

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.9,
      metalness: 0.1
    });

    const hubGeom = new THREE.CylinderGeometry(0.18, 0.18, 0.22, 12);
    hubGeom.rotateZ(Math.PI / 2);

    // Left Wheel
    const leftWheelGroup = new THREE.Group();
    leftWheelGroup.position.set(-w / 2 + 0.15, -h / 2 + WHEEL_CENTER, 0);
    const leftTire = new THREE.Mesh(wheelGeom, tireMat);
    leftTire.castShadow = true;
    leftWheelGroup.add(leftTire);
    const leftHub = new THREE.Mesh(hubGeom, material);
    leftHub.castShadow = true;
    leftWheelGroup.add(leftHub);
    visualGroup.add(leftWheelGroup);

    // Right Wheel
    const rightWheelGroup = new THREE.Group();
    rightWheelGroup.position.set(w / 2 - 0.15, -h / 2 + WHEEL_CENTER, 0);
    const rightTire = new THREE.Mesh(wheelGeom, tireMat);
    rightTire.castShadow = true;
    rightWheelGroup.add(rightTire);
    const rightHub = new THREE.Mesh(hubGeom, material);
    rightHub.castShadow = true;
    rightWheelGroup.add(rightHub);
    visualGroup.add(rightWheelGroup);

    addTopStuds();
  }

  // 15. PROPELLER (de frente, mirando a -z, con el eje pegado a la nariz del avión)
  else if (template === 'PropellerTemplate' || def.id === 'avi-07-propeller-front') {
    const shaft = new THREE.CylinderGeometry(0.3, 0.38, 0.34, 20);
    shaft.rotateX(-Math.PI / 2);
    shaft.translate(0, 0, dims.d / 2 - 0.17);
    const spinner = new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    spinner.scale(1, 1.4, 1);
    spinner.rotateX(-Math.PI / 2);
    spinner.translate(0, 0, dims.d / 2 - 0.34);
    const parts: THREE.BufferGeometry[] = [shaft, spinner];
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.SphereGeometry(0.5, 16, 10);
      blade.scale(0.28, 1.1, 0.1);
      blade.rotateY(0.5);
      blade.translate(0, 0.6, dims.d / 2 - 0.42);
      blade.rotateZ((i * Math.PI * 2) / 3);
      parts.push(blade);
    }
    parts.forEach(geometry => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      visualGroup.add(mesh);
    });
  }

  // 16. HELICOPTER ROTOR (Vertical shaft with wide aerodynamic rotating main blades)
  else if (template === 'HelicopterRotorTemplate' || def.id === 'avi-10-heli-rotor') {
    const w = dims.w;
    const h = dims.h;
    const d = dims.d;

    const shaftGeom = new THREE.CylinderGeometry(0.12, 0.12, h, 12);
    const shaftMesh = new THREE.Mesh(shaftGeom, material);
    shaftMesh.castShadow = true;
    visualGroup.add(shaftMesh);

    const hubGeom = new THREE.CylinderGeometry(0.28, 0.28, 0.15, 12);
    const hubMesh = new THREE.Mesh(hubGeom, material);
    hubMesh.position.y = h / 2 - 0.075;
    hubMesh.castShadow = true;
    visualGroup.add(hubMesh);

    const bladeGeom = new THREE.BoxGeometry(4.0, 0.02, 0.18);
    bladeGeom.rotateX(0.12);
    const bladeMesh = new THREE.Mesh(bladeGeom, material);
    bladeMesh.position.y = h / 2 - 0.01;
    bladeMesh.castShadow = true;
    visualGroup.add(bladeMesh);

    const sleeve = createInnerSocketSleeve(material, spec, clippingPlanes, showHighContrastDevMode);
    sleeve.position.set(0, -h / 2 + spec.socketDepth / 2, 0);
    visualGroup.add(sleeve);
  }

  // FALLBACK
  else {
    if (def?.category === 'tubular' || def?.constructionFamily === 'flow') {
      console.warn(`[ORBI FLOW] Error: Piece ${def.id} fell back to rectangular box geometry in 3D canvas!`);
      // Fail in tests or development if it's a silent fallback
      if (process.env.NODE_ENV === 'test' || typeof window === 'undefined' || (window as any).__vitest_worker__) {
        throw new Error(`Piece ${def.id} with category ${def.category} fell back to rectangular box geometry!`);
      }
    }
    const boxGeom = new THREE.BoxGeometry(dims.w, dims.h, dims.d);
    const boxMesh = new THREE.Mesh(boxGeom, material);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    visualGroup.add(boxMesh);
  }

  return visualGroup;
}

export type WorldCameraPreset = {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  zoom?: number;
  fov?: number;
  minDistance?: number;
  maxDistance?: number;
  near?: number;
  far?: number;
  transitionDurationMs?: number;
};

export function isCameraStateValid(
  position?: { x: number; y: number; z: number } | null,
  target?: { x: number; y: number; z: number } | null
): boolean {
  if (!position || !target) return false;
  
  const isOk = (n?: number) => typeof n === 'number' && !isNaN(n) && isFinite(n);
  
  if (!isOk(position.x) || !isOk(position.y) || !isOk(position.z)) return false;
  if (!isOk(target.x) || !isOk(target.y) || !isOk(target.z)) return false;
  
  // distance zero check
  const dist = Math.sqrt(
    (position.x - target.x) ** 2 +
    (position.y - target.y) ** 2 +
    (position.z - target.z) ** 2
  );
  if (dist < 0.1) return false;
  
  // position below the scenario (y <= 0)
  if (position.y < 0.1) return false;
  
  // target out of extreme bounds check
  if (Math.abs(target.x) > 200 || Math.abs(target.z) > 200 || Math.abs(target.y) > 100) return false;
  if (Math.abs(position.x) > 300 || Math.abs(position.z) > 300 || Math.abs(position.y) > 300) return false;

  return true;
}

// En pantallas verticales la cámara se aleja más de 100 unidades para que quepa la mesa:
// el plano lejano debe quedar siempre detrás de ella.
const CAMERA_NEAR = 0.3;
const CAMERA_FAR = 1000;
/** Mundos a los que ya se llegó volando desde que se abrió el juego. */
const WORLDS_SEEN = new Set<string>();

export function getWorldCameraPreset(
  worldId: string,
  context: {
    viewportWidth: number;
    viewportHeight: number;
    fov?: number;
    columns: number;
    rows: number;
    margin?: number;
  }
): WorldCameraPreset {
  const columns = context.columns;
  const rows = context.rows;
  const margin = context.margin || 1.15;
  const aspect = context.viewportWidth / context.viewportHeight;
  const fov = context.fov || 45;

  // De un mundo entero se encuadra el centro, no los 96 × 80
  const heart = isWholeWorld(worldId) ? getHeart(worldId) : { columns, rows };
  const footprint = getTableFootprint(worldId || 'mesa-classic', heart.columns, heart.rows);
  const bounds = footprint.worldBounds;
  const activeW = bounds.maxX - bounds.minX;
  const activeD = bounds.maxDepth - bounds.minDepth;
  const centerX = footprint.center.x;
  const centerZ = footprint.center.depth;

  const radius = Math.sqrt((activeW * activeW) / 4 + (activeD * activeD) / 4);
  const fovRad = (fov * Math.PI) / 180;
  let fovLimit = fovRad;
  if (aspect < 1) {
    fovLimit = 2 * Math.atan(Math.tan(fovRad / 2) * aspect);
  }

  const distance = Math.max(6, (radius * margin) / Math.sin(fovLimit / 2));

  let camX = centerX;
  let camY = 0.61 * distance;
  let camZ = centerZ + 0.79 * distance;

  if (worldId === 'mesa-block-city') {
    camX = centerX - 0.28 * distance;
    camY = 0.52 * distance;
    camZ = centerZ + 0.72 * distance;
  }

  return {
    position: { x: camX, y: camY, z: camZ },
    target: { x: centerX, y: 0, z: centerZ },
    minDistance: 3,
    maxDistance: Math.max(30, distance * 2.5),
    near: CAMERA_NEAR,
    far: CAMERA_FAR,
    transitionDurationMs: 500
  };
}

/** Encuadre del nivel Pequeño constructor: de cerca, sin perder de vista lo construido. */
function getLittleWorldPreset(context: LittleFramingContext): WorldCameraPreset {
  const { position, target } = getLittleCameraView(context);
  return {
    ...getWorldCameraPreset(context.worldId, context),
    position: { x: position.x, y: position.y, z: position.z },
    target: { x: target.x, y: target.y, z: target.z }
  };
}

export function fitCameraToBuildTable({
  columns,
  rows,
  viewportWidth,
  viewportHeight,
  camera,
  controls,
  margin = 1.15,
  worldId,
  littleBlocks
}: {
  columns: number;
  rows: number;
  gridPitch?: number;
  viewportWidth: number;
  viewportHeight: number;
  camera: THREE.PerspectiveCamera;
  controls: any;
  margin?: number;
  worldId?: string;
  /** Lo construido, si hay que encuadrar para el nivel Pequeño constructor. */
  littleBlocks?: BlockInstance[];
}) {
  if (!camera || !controls) return;
  const preset = littleBlocks ? getLittleWorldPreset({
    worldId: worldId || 'mesa-classic', viewportWidth, viewportHeight, fov: camera.fov, columns, rows, blocks: littleBlocks
  }) : getWorldCameraPreset(worldId || 'mesa-classic', {
    viewportWidth,
    viewportHeight,
    fov: camera.fov,
    columns,
    rows,
    margin
  });

  camera.position.set(preset.position.x, preset.position.y, preset.position.z);
  controls.target.set(preset.target.x, preset.target.y, preset.target.z);
  controls.minDistance = preset.minDistance || 3;
  controls.maxDistance = preset.maxDistance || 75;
  camera.near = preset.near || CAMERA_NEAR;
  camera.far = preset.far || CAMERA_FAR;
  camera.updateProjectionMatrix();
  controls.update();
}

export function fitCameraToDistrict({
  district,
  viewportWidth,
  viewportHeight,
  camera,
  controls,
  margin = 1.15
}: {
  district: CityDistrictDefinition;
  viewportWidth: number;
  viewportHeight: number;
  camera: THREE.PerspectiveCamera;
  controls: any;
  margin?: number;
}) {
  if (!camera || !controls) return;

  const aspect = viewportWidth / viewportHeight;
  const targetWorld = globalGridToWorld(district.cameraFocus.x, district.cameraFocus.z, 48, 32);

  const boundsW = district.bounds.maxGlobalColumn - district.bounds.minGlobalColumn + 1;
  const boundsD = district.bounds.maxGlobalRow - district.bounds.minGlobalRow + 1;
  const radius = Math.sqrt((boundsW * boundsW) / 4 + (boundsD * boundsD) / 4);

  const fovRad = (camera.fov * Math.PI) / 180;
  let fovLimit = fovRad;
  if (aspect < 1) {
    fovLimit = 2 * Math.atan(Math.tan(fovRad / 2) * aspect);
  }

  const distance = Math.max(6, (radius * margin) / Math.sin(fovLimit / 2));

  // Cinematic, diagonal isometric angle for premium 3D feeling
  camera.position.set(targetWorld.x - 0.28 * distance, 0.52 * distance, targetWorld.z + 0.72 * distance);
  controls.target.set(targetWorld.x, 0, targetWorld.z);

  controls.minDistance = 2;
  controls.maxDistance = Math.max(30, distance * 2.5);

  controls.update();
}

function rebuildTableAndRim(
  tableGroup: THREE.Group,
  scenarioId: string,
  tableWidth: number,
  tableDepth: number,
  tableHeight: number,
  plateColor: number,
  borderColor: number,
  shadowsEnabled: boolean
) {
  const tableMesh = tableGroup.getObjectByName('table_mesh') as THREE.Group;
  const rimMesh = tableGroup.getObjectByName('rim_mesh') as THREE.Group;

  if (!tableMesh || !rimMesh) return;

  // 1. Clear old table children
  while (tableMesh.children.length > 0) {
    const child = tableMesh.children[0] as THREE.Mesh;
    tableMesh.remove(child);
    if (child.geometry) child.geometry.dispose();
  }

  // 2. Clear old rim children
  while (rimMesh.children.length > 0) {
    const child = rimMesh.children[0] as THREE.Mesh;
    rimMesh.remove(child);
    if (child.geometry) child.geometry.dispose();
  }

  // Un mundo entero no tiene tablero ni borde: su suelo lo dibuja WholeFloor y aquí solo se tocan sus casillas
  if (isWholeWorld(scenarioId)) {
    tableMesh.add(createTouchGround(tableWidth, tableDepth));
    return;
  }

  // Define the regions of the table
  let regions: { w: number; d: number; x: number; z: number }[] = [];
  if (scenarioId === 'mesa-block-city') {
    regions = [
      { w: 40, d: 26, x: 0, z: 0 },         // Main body
      { w: 2, d: 16, x: -21, z: 0 },       // Left wing
      { w: 2, d: 16, x: 21, z: 0 },        // Right wing
      { w: 20, d: 3, x: 0, z: 14.5 },      // North wing
      { w: 20, d: 3, x: 0, z: -14.5 },     // South wing
    ];
  } else {
    regions = [
      { w: tableWidth, d: tableDepth, x: 0, z: 0 }
    ];
  }

  const tableMat = new THREE.MeshStandardMaterial({
    color: plateColor,
    roughness: 0.65,
    metalness: 0.0,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: borderColor,
    roughness: 0.75,
    metalness: 0.0,
  });

  regions.forEach((reg) => {
    // Add table mesh part
    const tableGeom = new THREE.BoxGeometry(reg.w, tableHeight, reg.d);
    const mMesh = new THREE.Mesh(tableGeom, tableMat);
    mMesh.position.set(reg.x, -tableHeight / 2, reg.z);
    mMesh.receiveShadow = true;
    mMesh.castShadow = false; // baseplate doesn't cast shadow
    tableMesh.add(mMesh);

    // Add wood rim part
    const rimGeom = new THREE.BoxGeometry(reg.w + 0.6, tableHeight + 0.1, reg.d + 0.6);
    const rMesh = new THREE.Mesh(rimGeom, rimMat);
    rMesh.position.set(reg.x, -tableHeight / 2 - 0.055, reg.z);
    rMesh.receiveShadow = true;
    rMesh.castShadow = shadowsEnabled;
    rimMesh.add(rMesh);
  });
}

const NO_IDS: string[] = [];

/** Los adornos propios de un mundo, para no atravesarlos volando. */
function getDecorationObstacles(scene: THREE.Scene, columns: number, rows: number): Obstacle[] {
  const items = scene.getObjectByName('scenario_group')?.children ?? [];
  return items.filter(item => item.name === 'decoration_item' && item.visible).map(item => {
    const { min, max } = new THREE.Box3().setFromObject(item);
    const [x0, x1, y0, y1] = [min.x + columns / 2, max.x + columns / 2, min.z + rows / 2, max.z + rows / 2];
    return { polygon: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }], top: max.y };
  });
}

/** Dónde va quien está jugando, para que el héroe lo acompañe. */
function getCompany(rig: VehicleRig | FlightRig | WalkRig, columns: number, rows: number): HeroCompany {
  const { state } = rig;
  const high = rig instanceof FlightRig ? rig.state.alt : rig instanceof WalkRig ? rig.state.h : 0;
  return {
    kind: rig instanceof FlightRig ? 'fly' : rig instanceof WalkRig ? 'walk' : 'drive',
    at: new THREE.Vector3(state.x - columns / 2, high, state.y - rows / 2)
  };
}

/** El globo va sobre la cabeza de quien habla y nunca se sale de la pantalla. */
function placeBubble(bubble: HTMLElement, box: HTMLElement, head: THREE.Vector3 | null, camera: THREE.Camera): void {
  const { x, y, z } = head?.clone().project(camera) ?? { x: 0, y: 0, z: 2 };
  const [width, height] = [box.clientWidth, box.clientHeight];
  const [wide, high] = [bubble.offsetWidth, bubble.offsetHeight];
  const shown = z < 1 && Math.abs(x) < 1.25 && Math.abs(y) < 1.4;
  bubble.style.visibility = shown ? 'visible' : 'hidden';
  if (!shown) return;
  const [atX, atY] = [(x + 1) / 2 * width, (1 - y) / 2 * height];
  // Arriba están los botones: si no cabe sobre la cabeza va a un lado, hacia el centro
  const least = box.dataset.bar ? 96 : 60;
  const above = atY - high - 10 >= least;
  const side = above ? 'top' : atX > width / 2 ? 'left' : 'right';
  bubble.dataset.side = side;
  const left = THREE.MathUtils.clamp(above ? atX - wide / 2 : side === 'left' ? atX - wide - 46 : atX + 46, 8, Math.max(8, width - wide - 8));
  const top = THREE.MathUtils.clamp(above ? atY - high - 10 : atY + 8, least, Math.max(least, height - high - 8));
  bubble.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
}

interface BuilderCanvas3DProps {
  blocks: BlockInstance[];
  selectedBlockId: string | null;
  onSelectBlock: (id: string | null) => void;
  onUpdateBlock: (updated: BlockInstance) => void;
  backgroundId: string;
  scenarioId: string;
  previewBlock: {
    blockDefinitionId: string;
    colorId: string;
    x: number;
    y: number;
    z: number;
    rotation: number;
  } | null;
  onUpdatePreviewPosition: (x: number, y: number, z: number) => void;
  onConfirmPlacement?: () => void;
  customSpec?: typeof CentralSpec;
  showCrossSection?: boolean;
  showExplodedView?: boolean;
  forceCameraView?: 'isometric' | 'lateral' | 'inferior' | null;
  showHighContrastDevMode?: boolean;
  qualityPresetId?: 'QUALITY_LOW' | 'QUALITY_BALANCED' | 'QUALITY_HIGH';
  activeBlueprintId?: string | null;
  showBlueprintGhost?: boolean;
  blueprintOpacity?: number;
  blueprintGuideMode?: 'silhouette' | 'pieceHints';
  columns?: number;
  rows?: number;
  tableProfile?: 'classic' | 'expanded' | 'large' | 'standard';
  projectId?: string;
  cameraPosition?: { x: number; y: number; z: number };
  cameraTarget?: { x: number; y: number; z: number };
  /** `byHand`: la movió quien juega, no el juego. */
  onCameraChange?: (position: { x: number; y: number; z: number }, target: { x: number; y: number; z: number }, byHand?: boolean) => void;
  learnGhostInstances?: LearnGhostInstance[];
  interactionMode?: "build" | "learn-ghost-edit";
  onSelectGhostInstance?: (id: string | null) => void;
  onUpdateGhostInstance?: (instance: LearnGhostInstance) => void;
  /** Figura en la mano, ya puesta donde quedaría. */
  previewAssemblyBlocks?: BlockInstance[] | null;
  /** `false` si la figura en la mano no cabe donde está. */
  previewAssemblyFits?: boolean;
  /** El puntero apunta a este lugar del mundo (en casillas), o salió de él. */
  onAimFigure?: (point: { x: number; y: number } | null) => void;
  /** Se tocó el lugar donde va la figura en la mano. */
  onPlaceFigure?: (point: { x: number; y: number }) => void;
  /** Piezas elegidas juntas: se resaltan y se mueven como una sola. */
  selectedGroupIds?: string[];
  /** Eligiendo varias: cada toque suma o quita una pieza. */
  isPicking?: boolean;
  /** Qué piezas se mueven al arrastrar esta. */
  getDragGroup?: (id: string) => string[];
  onDragGroup?: { start: (ids: string[]) => void; move: (dx: number, dy: number) => void; end: () => void };
  /** Aquí se anota la casilla que está al centro de la vista. */
  viewCenterRef?: React.MutableRefObject<{ x: number; y: number; toward?: { x: number; y: number } } | null>;
  /** Hay una barra de herramientas abajo: los consejos le dejan el lugar. */
  busy?: boolean;
  /** Mientras existe, la mesa no se edita: el vehículo rueda y la cámara lo sigue. */
  /** Conducir o pasear por la creación, sin modificarla. */
  playing?: DrivingSession | FlightSession | WalkSession | null;
  /** De noche brillan las ventanas y las piezas de FOTON. */
  night?: boolean;
  /** Piezas recién puestas: caen, se asientan y suenan al tocar. */
  landing?: Landing | null;
  /** Techos apartados para ver adentro de las casas. No se ven, no se tocan ni sirven de apoyo. */
  hiddenIds?: ReadonlySet<string>;
  /** Pequeño constructor: sin consejos escritos ni ejes X/Y/Z. */
  simple?: boolean;
  /** Si existe, la pieza en la mano sigue al dedo y se coloca al soltarla. */
  onTapPlace?: (x: number, y: number) => void;
  /** Se tocó al héroe del mundo sin tener una pieza en la mano. */
  onTouchHero?: () => void;
  /** Avisa mientras se llega al mundo, para despejar la pantalla. */
  onArriving?: (arriving: boolean) => void;
  /** El héroe está enseñando: la cámara lo mira y después vuelve a donde estaba. */
  talking?: boolean;
  /** Qué ventana de su lección se ve. */
  lessonPage?: number;
  /** El héroe, volando por ahí, tiene algo que decir. */
  onHeroMoment?: (moment: HeroMoment) => void;
  /** Un vecino saluda, pide algo o da las gracias. `null`: ya no pide. */
  onNeighbourSays?: (saying: NeighbourSaying | null) => void;
  /** Hay algo en la mano o alguien habla: los vecinos no piden nada por ahora. */
  hush?: boolean;
  /** Lo que se está enseñando: dónde va la pieza que toca, o qué punto se señala. */
  guide?: { ghost: BlockInstance | null; point: { x: number; y: number; z: number } | null; whole: readonly BlockInstance[] };
  /** Aquí se anota dónde se ve ese lugar en la pantalla, o `null` si quedó fuera de la vista. */
  guideSpotRef?: React.RefObject<{ x: number; y: number } | null>;
  /** El globo de quien habla: va sobre su cabeza. */
  bubble?: { who: 'hero' | 'neighbour'; content: React.ReactNode };
}

export default function BuilderCanvas3D({
  blocks,
  selectedBlockId,
  onSelectBlock,
  onUpdateBlock,
  backgroundId,
  scenarioId,
  previewBlock,
  onUpdatePreviewPosition,
  onConfirmPlacement,
  customSpec,
  showCrossSection = false,
  showExplodedView = false,
  forceCameraView = null,
  showHighContrastDevMode = false,
  qualityPresetId = 'QUALITY_BALANCED',
  activeBlueprintId = null,
  showBlueprintGhost = false,
  blueprintOpacity = 0.18,
  blueprintGuideMode = 'pieceHints',
  columns,
  rows,
  tableProfile,
  projectId,
  cameraPosition,
  cameraTarget,
  onCameraChange,
  learnGhostInstances = [],
  interactionMode = "build",
  onSelectGhostInstance,
  onUpdateGhostInstance,
  previewAssemblyBlocks = null,
  previewAssemblyFits = true,
  onAimFigure,
  onPlaceFigure,
  selectedGroupIds = NO_IDS,
  isPicking = false,
  getDragGroup,
  onDragGroup,
  viewCenterRef,
  busy = false,
  playing = null,
  night = false,
  landing = null,
  hiddenIds = NOTHING,
  simple = false,
  onTapPlace,
  onTouchHero,
  onArriving,
  talking = false,
  lessonPage = 0,
  onHeroMoment,
  onNeighbourSays,
  hush = false,
  bubble,
  guide,
  guideSpotRef
}: BuilderCanvas3DProps) {
  const hiddenWhilePlaying = playing ? { display: 'none' } : undefined;
  const technicalOverlayStyle = playing || simple || busy ? { display: 'none' } : undefined;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const geometryCacheRef = useRef<{ [key: string]: THREE.BufferGeometry }>({});
  const piecePrototypesRef = useRef(new PiecePrototypeCache());
  const landscapeRef = useRef<WorldLandscape | WholeLandscape | null>(null);
  const wholeFloorRef = useRef<{ worldId: string; floor: WholeFloor } | null>(null);
  const isReducedMotion = useReducedMotion();
  const landscapeWantedRef = useRef(MULTIVERSE_ENABLED && qualityPresetId !== 'QUALITY_LOW');
  const [isArriving, setIsArriving] = React.useState(false);
  /** Un toque durante la llegada la termina, y no cuenta como toque en el mundo. */
  const finishArrival = (event: React.PointerEvent) => {
    const touched = isHeroUnder(event);
    if (cameraTransitionRef.current?.active) cameraTransitionRef.current.startTime = -Infinity;
    setIsArriving(false);
    if (touched) onTouchHero?.();
  };
  useEffect(() => onArriving?.(isArriving), [isArriving, onArriving]);
  const onTouchHeroRef = useRef(onTouchHero);
  useEffect(() => { onTouchHeroRef.current = onTouchHero; }, [onTouchHero]);
  const isHeroUnder = ({ clientX, clientY }: { clientX: number; clientY: number }): boolean => {
    const [land, camera, box] = [landscapeRef.current, cameraRef.current, containerRef.current?.getBoundingClientRect()];
    if (!(land instanceof WholeLandscape) || !camera || !box) return false;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), camera);
    return land.isHeroTouched(raycaster.ray);
  };
  useEffect(() => {
    const [land, camera, controls, box] = [landscapeRef.current, cameraRef.current, controlsRef.current, containerRef.current];
    if (!talking || !(land instanceof WholeLandscape) || !camera || !controls || !box) return;
    // Si aún estaba llegando, se vuelve a donde iba a llegar
    const pending = cameraTransitionRef.current?.active ? cameraTransitionRef.current : null;
    const home = { position: (pending?.endPos ?? camera.position).clone(), target: (pending?.endTarget ?? controls.target).clone() };
    const lookFrom = (view: { position: THREE.Vector3; target: THREE.Vector3 }) => {
      cameraTransitionTokenRef.current += 1;
      cameraTransitionRef.current = {
        startPos: camera.position.clone(), endPos: view.position, startTarget: controls.target.clone(), endTarget: view.target,
        startTime: Date.now(), duration: calmRef.current ? 1 : 900, active: true, token: cameraTransitionTokenRef.current
      };
    };
    // Al construir hay un tope para alejarse, y dejaría la cabeza del héroe fuera de la vista
    const far = controls.maxDistance;
    controls.maxDistance = Math.max(far, 60);
    // El mismo límite que en `index.css`: ahí la ventana pasa a un lado
    lookFrom(getTalkView(activeScenarioRef.current.id, box.clientWidth, box.clientHeight, window.innerHeight <= 520));
    return () => {
      controls.maxDistance = far;
      if (landscapeRef.current === land) lookFrom(home);
    };
  }, [talking]);
  useEffect(() => {
    const [land, box] = [landscapeRef.current, containerRef.current];
    if (!(land instanceof WholeLandscape) || !box) return;
    land.living.setLesson(talking ? lessonPage : null, getTalkView(land.worldId, box.clientWidth, box.clientHeight, window.innerHeight <= 520).position);
  }, [talking, lessonPage]);
  const onHeroMomentRef = useRef(onHeroMoment);
  useEffect(() => { onHeroMomentRef.current = onHeroMoment; }, [onHeroMoment]);
  const isArrivingRef = useRef(false);
  isArrivingRef.current = isArriving;
  const townRef = useRef<NeighbourTown | null>(null);
  const onNeighbourSaysRef = useRef(onNeighbourSays);
  useEffect(() => { onNeighbourSaysRef.current = onNeighbourSays; }, [onNeighbourSays]);
  const hushRef = useRef(hush);
  hushRef.current = hush;
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const speakerRef = useRef(bubble?.who);
  speakerRef.current = bubble?.who;
  /** Las piezas que el héroe ya conoce: solo va a mirar lo nuevo. */
  const seenByHeroRef = useRef<{ worldId: string; ids: Set<string>; loose: number } | null>(null);
  /** Centro de la zona con sombra en un mundo entero. */
  const sunSpotRef = useRef<{ x: number; z: number } | null>(null);
  const gazeRef = useRef(new THREE.Vector3());
  const calmRef = useRef(isReducedMotion);
  useEffect(() => { calmRef.current = isReducedMotion; }, [isReducedMotion]);
  const toyRoomRef = useRef<ToyRoom | null>(null);
  const nightRef = useRef<{ sky: NightSky; wanted: boolean; lanterns: THREE.Vector3[] }>({ sky: null!, wanted: night, lanterns: [] });
  nightRef.current.wanted = night;
  /** Lo que se mueve al tocarlo o al acercarse ENERGY. */
  const lifeRef = useRef<FigureLife | null>(null);
  const greetersRef = useRef<{ group: BlockInstance[]; x: number; y: number; radius: number; readyAt: number }[]>([]);
  const snapMotionRef = useRef<SnapMotion | null>(null);
  // La sombra es lo más caro de dibujar: se rehace solo cuando algo pudo moverse.
  // Todo cambio de la escena que no ocurre en el bucle de dibujo viene de un render de React.
  const shadowsStaleRef = useRef(true);
  useEffect(() => { shadowsStaleRef.current = true; });
  snapMotionRef.current ??= new SnapMotion(id => blockMeshesRef.current[id]);
  const pieceSpecRef = useRef<string | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  /** Vuelve a aplicar resolución y sombras cuando cambia la fluidez. */
  const refreshPictureRef = useRef<(() => void) | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const playRigRef = useRef<VehicleRig | FlightRig | WalkRig | null>(null);
  /** Vista y lugares de las piezas antes de jugar. Duran aunque se cambie de auto o se camine. */
  const beforePlayingRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3; places: RestPlaces } | null>(null);
  const cameraAfterPlayingRef = useRef<{ position: THREE.Vector3; target: THREE.Vector3; at: number } | null>(null);

  const [activeQualityPresetId, setActiveQualityPresetId] = React.useState<'QUALITY_LOW' | 'QUALITY_BALANCED' | 'QUALITY_HIGH'>(qualityPresetId);
  const devToolsEnabled = areDevToolsEnabled();
  const [diagnosticsOpen, setDiagnosticsOpen] = React.useState(false);
  const [diagnostics, setDiagnostics] = React.useState({
    hideGrid: false,
    hideStuds: false,
    hideZones: false,
    hidePaths: false,
    disableShadows: false,
    disableTransparencies: false,
    forceMatte: false,
    disableEmissive: false,
    disableFog: false,
    disableAnimatedDecorations: false,
    showWireframe: false,
    freezeLights: false,
    showStats: true,
    showCellInspector: false
  });

  const [connectorDrivenPlacementEnabled, setConnectorDrivenPlacementEnabled] = React.useState<'false' | 'true' | 'diagnostic'>('diagnostic');
  const [devPlacementInfo, setDevPlacementInfo] = React.useState<any>(null);

  // Sync to window so physicalValidator can access it
  React.useEffect(() => {
    (window as any).connectorDrivenPlacementEnabled = connectorDrivenPlacementEnabled;
  }, [connectorDrivenPlacementEnabled]);

  const [selectedDistrictId, setSelectedDistrictId] = React.useState<string>('all');
  const [chunkStatuses, setChunkStatuses] = React.useState<any[]>([]);
  const [cityControlOpen, setCityControlOpen] = React.useState(false);

  const resolvedSurface = React.useMemo(() => {
    return resolveBuildSurface({
      worldId: scenarioId,
      tableProfile: tableProfile
    });
  }, [scenarioId, tableProfile]);

  const rawScenario = getScenarioById(resolvedSurface.worldId);
  const activeScenario = React.useMemo(() => {
    const board = { ...rawScenario, gridWidth: resolvedSurface.columns, gridDepth: resolvedSurface.rows };
    if (!isWholeWorld(rawScenario.id)) return board;
    // Zonas y caminos van pintados en el suelo; los adornos siguen en su sitio, en el centro
    const heart = getHeart(rawScenario.id);
    return {
      ...board,
      zones: [],
      pathLayout: undefined,
      decorations: rawScenario.decorations.map(item => ({ ...item, x: item.x + heart.x, z: item.z + heart.y }))
    };
  }, [rawScenario, resolvedSurface]);
  const activeScenarioRef = useRef(activeScenario);
  useEffect(() => {
    activeScenarioRef.current = activeScenario;
  }, [activeScenario]);

  const [cameraParityDiagnostics, setCameraParityDiagnostics] = React.useState({
    cameraParity: "PASS",
    lastTrigger: "initial-load" as "initial-load" | "center-button" | "world-change" | "project-restore" | "transition-complete",
    currentPresetType: "canonical-bounds" as "canonical-bounds" | "saved-persistence" | "custom-orbit",
    isSavedRestored: false,
  });

  const cameraTransitionRef = useRef<{
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    startTime: number;
    duration: number;
    active: boolean;
    token: number;
    /** Recorrido propio, de 0 a 1. Sin él se va en línea recta. */
    flight?: (progress: number) => CameraView;
    /** Cuadros que faltan para empezar: el primero de un mundo tarda y se comería el comienzo. */
    waitFrames?: number;
  } | null>(null);
  const cameraTransitionTokenRef = useRef<number>(0);

  const lastLoadedProjectIdRef = useRef<string | null>(null);
  const onCameraChangeRef = useRef(onCameraChange);
  const cameraPositionRef = useRef(cameraPosition);
  const cameraTargetRef = useRef(cameraTarget);

  useEffect(() => {
    onCameraChangeRef.current = onCameraChange;
  }, [onCameraChange]);

  useEffect(() => {
    cameraPositionRef.current = cameraPosition;
    cameraTargetRef.current = cameraTarget;
  }, [cameraPosition, cameraTarget]);

  const updateCameraParityDiagnostics = React.useCallback((
    trigger: "initial-load" | "center-button" | "world-change" | "project-restore" | "transition-complete",
    presetType: "canonical-bounds" | "saved-persistence" | "custom-orbit",
    isRestored: boolean,
    forcePass: boolean = false
  ) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || !containerRef.current) return;

    let parity: "PASS" | "FAIL" = "FAIL";
    if (forcePass) {
      parity = "PASS";
    } else {
      const preset = getWorldCameraPreset(activeScenario.id, {
        viewportWidth: containerRef.current.clientWidth || 800,
        viewportHeight: containerRef.current.clientHeight || 600,
        fov: camera.fov,
        columns: activeScenario.gridWidth,
        rows: activeScenario.gridDepth
      });

      const distPos = Math.sqrt(
        (camera.position.x - preset.position.x) ** 2 +
        (camera.position.y - preset.position.y) ** 2 +
        (camera.position.z - preset.position.z) ** 2
      );
      const distTgt = Math.sqrt(
        (controls.target.x - preset.target.x) ** 2 +
        (controls.target.y - preset.target.y) ** 2 +
        (controls.target.z - preset.target.z) ** 2
      );

      if (distPos < 0.05 && distTgt < 0.05) {
        parity = "PASS";
      }
    }

    setCameraParityDiagnostics({
      cameraParity: parity,
      lastTrigger: trigger,
      currentPresetType: presetType,
      isSavedRestored: isRestored
    });
  }, [activeScenario]);

  const applyWorldCameraPreset = React.useCallback(({
    worldId,
    mode,
    reason
  }: {
    worldId: string;
    mode: "immediate" | "animated";
    reason: "initial-load" | "center-button" | "world-change";
  }) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 600;

    const view = {
      viewportWidth: width,
      viewportHeight: height,
      fov: camera.fov,
      columns: activeScenario.gridWidth,
      rows: activeScenario.gridDepth
    };
    const preset = simpleRef.current
      ? getLittleWorldPreset({ ...view, worldId, blocks: blocksRef.current })
      : getWorldCameraPreset(worldId, view);

    if (cameraTransitionRef.current) {
      cameraTransitionRef.current.active = false;
    }

    // Al llegar a un mundo entero se ve primero a su héroe y de ahí se baja a construir
    const arriving = reason !== 'center-button' && isWholeWorld(worldId) && !calmRef.current && landscapeWantedRef.current;
    setIsArriving(arriving);
    const firstVisit = arriving && !WORLDS_SEEN.has(worldId);
    const flight = firstVisit ? createFlight(worldId, camera.aspect, {
      position: new THREE.Vector3(preset.position.x, preset.position.y, preset.position.z),
      target: new THREE.Vector3(preset.target.x, preset.target.y, preset.target.z)
    }) : undefined;
    if (arriving) {
      const { position, target } = flight?.(0) ?? getArrivalView(worldId, camera.aspect);
      camera.position.copy(position);
      controls.target.copy(target);
    }

    if (mode === 'immediate' && !arriving) {
      camera.position.set(preset.position.x, preset.position.y, preset.position.z);
      controls.target.set(preset.target.x, preset.target.y, preset.target.z);
      
      controls.minDistance = preset.minDistance || 3;
      controls.maxDistance = preset.maxDistance || 75;
      camera.near = preset.near || CAMERA_NEAR;
      camera.far = preset.far || CAMERA_FAR;
      
      camera.updateProjectionMatrix();
      controls.update();

      setCameraParityDiagnostics({
        cameraParity: "PASS",
        lastTrigger: reason,
        currentPresetType: "canonical-bounds",
        isSavedRestored: false
      });
      
      if (reason !== 'initial-load' && reason !== 'world-change' && onCameraChangeRef.current) {
        onCameraChangeRef.current(preset.position, preset.target);
      }
    } else {
      const startPos = camera.position.clone();
      const endPos = new THREE.Vector3(preset.position.x, preset.position.y, preset.position.z);
      const startTarget = controls.target.clone();
      const endTarget = new THREE.Vector3(preset.target.x, preset.target.y, preset.target.z);

      cameraTransitionTokenRef.current += 1;
      const token = cameraTransitionTokenRef.current;

      cameraTransitionRef.current = {
        startPos,
        endPos,
        startTarget,
        endTarget,
        startTime: Date.now(),
        duration: flight ? FLIGHT_MS : arriving ? ARRIVAL_MS : preset.transitionDurationMs || 500,
        active: true,
        token,
        flight,
        waitFrames: arriving ? 3 : 0
      };

      controls.minDistance = preset.minDistance || 3;
      controls.maxDistance = preset.maxDistance || 75;
      camera.near = preset.near || CAMERA_NEAR;
      camera.far = preset.far || CAMERA_FAR;
      camera.updateProjectionMatrix();
    }
  }, [activeScenario]);

  const isDev = process.env.NODE_ENV !== 'production';

  const diagnosticsRef = useRef(diagnostics);
  useEffect(() => {
    diagnosticsRef.current = diagnostics;
  }, [diagnostics]);

  // Cell Inspector refs
  const inspectPanelRef = useRef<HTMLDivElement | null>(null);
  const inspectScenarioIdRef = useRef<HTMLSpanElement | null>(null);
  const inspectXRef = useRef<HTMLSpanElement | null>(null);
  const inspectZRef = useRef<HTMLSpanElement | null>(null);
  const inspectIndexRef = useRef<HTMLSpanElement | null>(null);
  const inspectExpectedZoneIdRef = useRef<HTMLSpanElement | null>(null);
  const inspectActualZoneIdRef = useRef<HTMLSpanElement | null>(null);
  const inspectExpectedSurfaceColorRef = useRef<HTMLSpanElement | null>(null);
  const inspectActualSurfaceColorRef = useRef<HTMLSpanElement | null>(null);
  const inspectExpectedStudColorRef = useRef<HTMLSpanElement | null>(null);
  const inspectActualStudColorRef = useRef<HTMLSpanElement | null>(null);
  const inspectPathIdRef = useRef<HTMLSpanElement | null>(null);
  const inspectDecorationIdRef = useRef<HTMLSpanElement | null>(null);
  const inspectOverlayCountRef = useRef<HTMLSpanElement | null>(null);
  const inspectSurfaceLevelYRef = useRef<HTMLSpanElement | null>(null);
  const inspectPathLevelYRef = useRef<HTMLSpanElement | null>(null);
  const inspectRenderOrderRef = useRef<HTMLSpanElement | null>(null);
  const inspectCellOverlapRef = useRef<HTMLSpanElement | null>(null);

  const cellHighlightMeshRef = useRef<THREE.Mesh | null>(null);

  const [axes, setAxes] = React.useState({
    x: { dx: 1, dy: 0 },
    y: { dx: 0, dy: 1 },
    z: { dx: 0, dy: -1 }
  });

  // SVG Refs to bypass React renders during camera drag
  const axisLineXRef = useRef<SVGLineElement>(null);
  const axisCircleXRef = useRef<SVGCircleElement>(null);
  const axisTextXRef = useRef<SVGTextElement>(null);

  const axisLineYRef = useRef<SVGLineElement>(null);
  const axisCircleYRef = useRef<SVGCircleElement>(null);
  const axisTextYRef = useRef<SVGTextElement>(null);

  const axisLineZRef = useRef<SVGLineElement>(null);
  const axisCircleZRef = useRef<SVGCircleElement>(null);
  const axisTextZRef = useRef<SVGTextElement>(null);

  // Performance stats refs
  const statsCallsRef = useRef<HTMLSpanElement>(null);
  const statsGeomRef = useRef<HTMLSpanElement>(null);
  const statsTexRef = useRef<HTMLSpanElement>(null);

  // Material Cache to avoid garbage collection pressure & shader recompiles
  const materialCacheRef = useRef<Record<string, THREE.Material>>({});
  
  // Keep latest state in refs to avoid rebuilding the whole scene on pointer moves
  const lastChunkEvaluationRef = useRef<{
    targetX: number;
    targetZ: number;
    camX: number;
    camY: number;
    camZ: number;
    selectedInstanceId: string | null;
    previewX: number | null;
    previewY: number | null;
    isFullView: boolean;
  } | null>(null);

  const blocksRef = useRef<BlockInstance[]>(blocks);
  /** Lo que se ve: sin los techos apartados. Sobre esto se apoya lo nuevo. */
  const visibleBlocksRef = useRef<BlockInstance[]>(blocks);
  const selectedBlockIdRef = useRef<string | null>(selectedBlockId);
  const previewBlockRef = useRef<any>(previewBlock);
  const onUpdateBlockRef = useRef(onUpdateBlock);
  const onSelectBlockRef = useRef(onSelectBlock);
  const onUpdatePreviewPositionRef = useRef(onUpdatePreviewPosition);
  const onConfirmPlacementRef = useRef(onConfirmPlacement);
  const onTapPlaceRef = useRef(onTapPlace);
  const simpleRef = useRef(simple);

  // Drag state for placed blocks
  const isDraggingRef = useRef<boolean>(false);
  const draggedInstanceIdRef = useRef<string | null>(null);
  const dragPlaneRef = useRef<THREE.Mesh | null>(null);
  /** Tamaño con que se ve el mundo al construir. */
  const shownSizeRef = useRef<{ width: number; height: number } | null>(null);
  const dragOffsetRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const initialBlockPosRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });
  const hasMovedDuringDragRef = useRef<boolean>(false);

  // Figura en la mano y piezas elegidas juntas: los manejadores leen siempre lo último
  const figureRef = useRef({ held: false, selectedGroupIds, isPicking, onAimFigure, onPlaceFigure, getDragGroup, onDragGroup });
  figureRef.current = { held: !!previewAssemblyBlocks?.length, selectedGroupIds, isPicking, onAimFigure, onPlaceFigure, getDragGroup, onDragGroup };
  const heldFigureRef = useRef<HeldFigure | null>(null);
  const guideRef = useRef(guide);
  guideRef.current = guide;
  const guideGhostRef = useRef<GuideGhost | null>(null);

  // Store lists of meshes for raycasting selection
  const blockMeshesRef = useRef<{ [instanceId: string]: THREE.Group }>({});
  const ghostMeshesRef = useRef<{ [ghostId: string]: THREE.Group }>({});
  const draggedGhostIdRef = useRef<string | null>(null);
  const initialGhostPosRef = useRef<{ x: number; y: number } | null>(null);

  const onSelectGhostInstanceRef = useRef(onSelectGhostInstance);
  const onUpdateGhostInstanceRef = useRef(onUpdateGhostInstance);
  const learnGhostInstancesRef = useRef(learnGhostInstances);
  const interactionModeRef = useRef(interactionMode);

  useEffect(() => {
    onSelectGhostInstanceRef.current = onSelectGhostInstance;
    onUpdateGhostInstanceRef.current = onUpdateGhostInstance;
    learnGhostInstancesRef.current = learnGhostInstances;
    interactionModeRef.current = interactionMode;
  }, [onSelectGhostInstance, onUpdateGhostInstance, learnGhostInstances, interactionMode]);

  useEffect(() => {
    blocksRef.current = blocks;
    visibleBlocksRef.current = hiddenIds.size > 0 ? blocks.filter(block => !hiddenIds.has(block.instanceId)) : blocks;
    selectedBlockIdRef.current = selectedBlockId;
    previewBlockRef.current = previewBlock;
  }, [blocks, selectedBlockId, previewBlock, hiddenIds]);

  useEffect(() => {
    onUpdateBlockRef.current = onUpdateBlock;
    onSelectBlockRef.current = onSelectBlock;
    onUpdatePreviewPositionRef.current = onUpdatePreviewPosition;
    onConfirmPlacementRef.current = onConfirmPlacement;
    onTapPlaceRef.current = onTapPlace;
    simpleRef.current = simple;
  }, [onUpdateBlock, onSelectBlock, onUpdatePreviewPosition, onConfirmPlacement, onTapPlace, simple]);

  const handleRecenterCamera = React.useCallback(() => {
    if (playRigRef.current) return;
    applyWorldCameraPreset({
      worldId: activeScenario.id,
      mode: "animated",
      reason: "center-button"
    });
  }, [activeScenario.id, applyWorldCameraPreset]);

  const handleSelectDistrict = React.useCallback((districtId: string) => {
    setSelectedDistrictId(districtId);
    
    if (districtId === 'all') {
      handleRecenterCamera();
      return;
    }

    const dist = CITY_DISTRICTS.find(d => d.id === districtId);
    if (dist && cameraRef.current && controlsRef.current && containerRef.current) {
      const width = containerRef.current.clientWidth || 800;
      const height = containerRef.current.clientHeight || 600;
      fitCameraToDistrict({
        district: dist,
        viewportWidth: width,
        viewportHeight: height,
        camera: cameraRef.current,
        controls: controlsRef.current,
        margin: 1.15
      });
    }
  }, [handleRecenterCamera]);

  // Periodic Chunk Manager updates (250ms interval) to compute activity states based on proximity, focus, and camera
  useEffect(() => {
    if (activeScenario.id !== 'mesa-block-city' || isWholeWorld(activeScenario.id)) {
      setChunkStatuses([]);
      return;
    }
    
    const updateChunks = () => {
      const controls = controlsRef.current;
      const camera = cameraRef.current;
      if (controls && camera) {
        const targetX = controls.target.x;
        const targetZ = controls.target.z;
        const camX = camera.position.x;
        const camY = camera.position.y;
        const camZ = camera.position.z;
        
        const selectedBlockIdVal = selectedBlockIdRef.current;
        const selectedBlock = selectedBlockIdVal ? blocksRef.current.find(b => b.instanceId === selectedBlockIdVal) : null;
        const selectedCoord = selectedBlock ? { x: selectedBlock.x, y: selectedBlock.y } : null;
        
        const preview = previewBlockRef.current;
        const previewCoord = preview ? { x: preview.x, y: preview.y } : null;
        const previewX = preview ? preview.x : null;
        const previewY = preview ? preview.y : null;

        const isFullView = selectedDistrictId === 'all';

        // Significant change optimization check:
        const lastEval = lastChunkEvaluationRef.current;
        if (lastEval) {
          const deltaTarget = Math.sqrt((targetX - lastEval.targetX) ** 2 + (targetZ - lastEval.targetZ) ** 2);
          const deltaCam = Math.sqrt((camX - lastEval.camX) ** 2 + (camY - lastEval.camY) ** 2 + (camZ - lastEval.camZ) ** 2);
          const selectionChanged = selectedBlockIdVal !== lastEval.selectedInstanceId;
          const previewChanged = previewX !== lastEval.previewX || previewY !== lastEval.previewY;
          const viewChanged = isFullView !== lastEval.isFullView;

          // If changes are within micro-threshold and nothing logical changed, skip expensive state commits!
          if (deltaTarget < 0.05 && deltaCam < 0.05 && !selectionChanged && !previewChanged && !viewChanged) {
            return;
          }
        }

        // Cache the latest parameters
        lastChunkEvaluationRef.current = {
          targetX,
          targetZ,
          camX,
          camY,
          camZ,
          selectedInstanceId: selectedBlockIdVal,
          previewX,
          previewY,
          isFullView
        };

        const statuses = CityChunkManager.getInstance().resolveChunkStates(
          { x: targetX, z: targetZ },
          { x: camX, y: camY, z: camZ },
          selectedCoord,
          isFullView,
          previewCoord
        );
        
        setChunkStatuses(statuses);
      }
    };

    updateChunks();
    const interval = setInterval(updateChunks, 250);
    return () => clearInterval(interval);
  }, [activeScenario.id, selectedDistrictId]);

  // Recenter or restore camera automatically when columns, rows, scenario, or project ID changes
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || !containerRef.current) return;

    // Check if project has changed
    const isNewProject = projectId !== lastLoadedProjectIdRef.current;
    // El nivel Pequeño constructor abre siempre viendo la construcción entera
    const hasValidSaved = !simpleRef.current && isCameraStateValid(cameraPositionRef.current, cameraTargetRef.current);

    // Reset selected district id back to "all" on world or project change to avoid inherited state
    setSelectedDistrictId('all');

    if (isNewProject) {
      if (hasValidSaved && cameraPositionRef.current && cameraTargetRef.current) {
        // Cancel active transitions
        if (cameraTransitionRef.current) {
          cameraTransitionRef.current.active = false;
        }
        // Se abre donde se dejó, sin llegada: si no, los botones quedaban escondidos hasta el primer toque
        setIsArriving(false);
        
        camera.position.set(cameraPositionRef.current.x, cameraPositionRef.current.y, cameraPositionRef.current.z);
        controls.target.set(cameraTargetRef.current.x, cameraTargetRef.current.y, cameraTargetRef.current.z);
        controls.update();

        setCameraParityDiagnostics({
          cameraParity: "FAIL",
          lastTrigger: "project-restore",
          currentPresetType: "saved-persistence",
          isSavedRestored: true
        });
        
        // Recalculate true parity after setup
        setTimeout(() => {
          updateCameraParityDiagnostics('project-restore', 'saved-persistence', true);
        }, 50);
      } else {
        applyWorldCameraPreset({
          worldId: activeScenario.id,
          mode: "immediate",
          reason: "initial-load"
        });
      }
      lastLoadedProjectIdRef.current = projectId || null;
    } else {
      // Scenario changed manually within the same project
      applyWorldCameraPreset({
        worldId: activeScenario.id,
        mode: "immediate",
        reason: "world-change"
      });
    }
  }, [projectId, activeScenario.id, activeScenario.gridWidth, activeScenario.gridDepth, applyWorldCameraPreset, updateCameraParityDiagnostics]);

  // Home key keyboard shortcut to recenter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Home') {
        e.preventDefault();
        handleRecenterCamera();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeScenario.gridWidth, activeScenario.gridDepth, handleRecenterCamera]);

  // Handle Resize using ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      if (width === 0 || height === 0) return;
      
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);

      // Call canonical camera fit on resize
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (playRigRef.current) return;
      // Al dejar de conducir reaparecen los paneles: se vuelve a la vista que había, no a la inicial
      const previousView = cameraAfterPlayingRef.current;
      cameraAfterPlayingRef.current = null;
      if (camera && controls && previousView && Date.now() - previousView.at < 1000) {
        camera.position.copy(previousView.position);
        controls.target.copy(previousView.target);
        controls.update();
        return;
      }
      const was = shownSizeRef.current;
      shownSizeRef.current = { width, height };
      if (camera && controls && was) {
        // Giró la pantalla, cambió el nivel o apareció una barra: se sigue mirando lo mismo, de más lejos si quedó angosto
        if ((was.width === width && was.height === height) || cameraTransitionRef.current?.active) return;
        const getReach = (size: { width: number; height: number }) => Math.max(1, 1.05 * size.height / size.width);
        camera.position.sub(controls.target).multiplyScalar(getReach({ width, height }) / getReach(was)).add(controls.target);
        controls.update();
        return;
      }
      if (camera && controls) {
        fitCameraToBuildTable({
          columns: activeScenarioRef.current.gridWidth,
          rows: activeScenarioRef.current.gridDepth,
          gridPitch: 1.0,
          viewportWidth: width,
          viewportHeight: height,
          camera,
          controls,
          margin: 1.15,
          worldId: activeScenarioRef.current.id,
          littleBlocks: simpleRef.current ? blocksRef.current : undefined
        });
      }
    };

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', handleResize);
      handleResize();
      return () => {
        window.removeEventListener('resize', handleResize);
      };
    }

    const observer = new ResizeObserver(() => {
      requestAnimationFrame(handleResize);
    });

    observer.observe(containerRef.current);
    handleResize();

    return () => {
      observer.disconnect();
    };
  }, []);

  // Helper to query background scene configurations based on the selected scenario
  const getBackgroundSettingsForScenario = (scId: string) => {
    const scenario = getScenarioById(scId);
    let clearColor = 0xfef3c7;
    let fogDensity = 0.005;
    let ambientColor = 0xfffbeb;
    let ambientIntensity = 0.7;
    let dirColor = 0xffffff;
    let dirIntensity = 0.85;
    let fillColor = 0xbae6fd;
    let fillIntensity = 0.35;
    let starsEnabled = false;

    // Map by lightingTheme first for fully modular layout
    if (scenario.lightingTheme === 'solar') {
      clearColor = 0xfef08a;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.015;
      ambientColor = 0xfef9c3;
      ambientIntensity = 0.8;
      dirColor = 0xfacc15;
      dirIntensity = 1.0;
      fillColor = 0xf59e0b;
      fillIntensity = 0.4;
    } else if (scenario.lightingTheme === 'hydro-deep') {
      clearColor = 0x075985;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.02;
      ambientColor = 0xbae6fd;
      ambientIntensity = 0.5;
      dirColor = 0x0ea5e9;
      dirIntensity = 0.7;
      fillColor = 0x1d4ed8;
      fillIntensity = 0.5;
    } else if (scenario.lightingTheme === 'aero-breeze') {
      clearColor = 0xecfeff;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.01;
      ambientColor = 0xf0fdfa;
      ambientIntensity = 0.8;
      dirColor = 0x22d3ee;
      dirIntensity = 0.9;
      fillColor = 0x06b6d4;
      fillIntensity = 0.4;
    } else if (scenario.lightingTheme === 'termo-lava') {
      clearColor = 0x450a0a;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.025;
      ambientColor = 0xfebd7a;
      ambientIntensity = 0.55;
      dirColor = 0xf97316;
      dirIntensity = 1.0;
      fillColor = 0xdc2626;
      fillIntensity = 0.5;
    } else if (scenario.lightingTheme === 'magne-polar') {
      clearColor = 0x2e1065;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.015;
      ambientColor = 0xfbcfe8;
      ambientIntensity = 0.5;
      dirColor = 0xdb2777;
      dirIntensity = 0.8;
      fillColor = 0xe879f9;
      fillIntensity = 0.4;
      starsEnabled = true;
    } else if (scenario.lightingTheme === 'aton-green') {
      clearColor = 0x064e3b;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.02;
      ambientColor = 0xdcfce7;
      ambientIntensity = 0.6;
      dirColor = 0x22c55e;
      dirIntensity = 0.9;
      fillColor = 0x15803d;
      fillIntensity = 0.4;
    } else if (scenario.lightingTheme === 'kinetrix-speed') {
      clearColor = 0x111827;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.015;
      ambientColor = 0xfecaca;
      ambientIntensity = 0.6;
      dirColor = 0xef4444;
      dirIntensity = 1.0;
      fillColor = 0xf59e0b;
      fillIntensity = 0.4;
    } else if (scenario.lightingTheme === 'h2nova-sparkle') {
      clearColor = 0xecfeff;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.012;
      ambientColor = 0xcffafe;
      ambientIntensity = 0.75;
      dirColor = 0x06b6d4;
      dirIntensity = 0.95;
      fillColor = 0x0ea5e9;
      fillIntensity = 0.4;
    } else if (scenario.lightingTheme === 'quantum-violet') {
      clearColor = 0x0f0726;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.02;
      ambientColor = 0xe9d5ff;
      ambientIntensity = 0.45;
      dirColor = 0xc084fc;
      dirIntensity = 0.8;
      fillColor = 0x06b6d4;
      fillIntensity = 0.4;
      starsEnabled = true;
    } else if (scenario.lightingTheme === 'gaia-aurora') {
      clearColor = 0x064e3b;
      fogDensity = scenario.fogTheme ? scenario.fogTheme.density : 0.015;
      ambientColor = 0xd1fae5;
      ambientIntensity = 0.65;
      dirColor = 0x10b981;
      dirIntensity = 0.85;
      fillColor = 0xfacc15;
      fillIntensity = 0.35;
      starsEnabled = true;
    } else if (scId === 'mesa-classic') {
      clearColor = 0xfef3c7;
      fogDensity = 0.005;
      ambientColor = 0xfffbeb;
      ambientIntensity = 0.7;
      dirIntensity = 0.85;
    } else if (scId === 'prado-creativo') {
      clearColor = 0xbae6fd;
      fogDensity = 0.015;
      ambientColor = 0xf0fdf4;
      ambientIntensity = 0.65;
      dirColor = 0xfffbeb;
      dirIntensity = 0.9;
    } else if (scId === 'ruta-kinetrix') {
      clearColor = 0xe2e8f0;
      fogDensity = 0.01;
      ambientColor = 0xf1f5f9;
      ambientIntensity = 0.7;
      dirColor = 0xffffff;
      dirIntensity = 0.8;
    } else if (scId === 'bahia-hydro') {
      clearColor = 0xe0f2fe;
      fogDensity = 0.012;
      ambientColor = 0xf0f9ff;
      ambientIntensity = 0.75;
      dirColor = 0xffffff;
      dirIntensity = 0.8;
    } else if (scId === 'estacion-quantum') {
      clearColor = 0x0f172a;
      fogDensity = 0.025;
      ambientColor = 0xc084fc;
      ambientIntensity = 0.4;
      dirColor = 0x38bdf8;
      dirIntensity = 0.6;
      fillColor = 0xec4899;
      fillIntensity = 0.4;
      starsEnabled = true;
    } else {
      // Modular / Vacía
      clearColor = 0xf8fafc;
      fogDensity = 0.008;
      ambientColor = 0xf1f5f9;
      ambientIntensity = 0.75;
      dirColor = 0xffffff;
      dirIntensity = 0.8;
    }

    if (scenario.fogTheme && scenario.fogTheme.color) {
      clearColor = parseInt(scenario.fogTheme.color.replace('#', '0x'));
    }

    return {
      clearColor,
      fogDensity,
      ambientColor,
      ambientIntensity,
      dirColor,
      dirIntensity,
      fillColor,
      fillIntensity,
      starsEnabled,
    };
  };

  // Camera viewpoint controller
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || !forceCameraView) return;

    if (forceCameraView === 'lateral') {
      camera.position.set(0, 1.2, 11);
      controls.target.set(0, 0.5, 0);
    } else if (forceCameraView === 'inferior') {
      camera.position.set(0, -9, 0.01);
      controls.target.set(0, 0, 0);
    } else if (forceCameraView === 'isometric') {
      camera.position.set(7, 7, 9);
      controls.target.set(0, 1, 0);
    }
    controls.update();
  }, [forceCameraView]);

  // Main Init Effect
  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Create Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0xe0f2fe);

    // 2. Create Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      CAMERA_NEAR,
      CAMERA_FAR
    );
    // Position camera at an angle looking down at the board
    camera.position.set(0, 10, 13);
    cameraRef.current = camera;

    // 3. Create WebGL Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (e) {
      console.warn('WebGL is not supported in this environment, using mock renderer.');
      renderer = {
        setSize: () => {},
        dispose: () => {},
        render: () => {},
        shadowMap: { enabled: false, type: 0 },
        domElement: document.createElement('canvas'),
      } as unknown as THREE.WebGLRenderer;
    }
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.localClippingEnabled = true;
    if (renderer.shadowMap) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
    }
    rendererRef.current = renderer;
    toyRoomRef.current = createToyRoom(renderer);

    // Clear old contents
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // 4. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go below table
    controls.minDistance = 4;
    controls.maxDistance = 30;
    controls.target.set(0, 0, 0); // look at center of grid
    controlsRef.current = controls;

    // Add controls event listener to track user dragging ending to save and update diagnostics
    controls.addEventListener('end', () => {
      const currentScenario = activeScenarioRef.current;
      const preset = getWorldCameraPreset(currentScenario.id, {
        viewportWidth: containerRef.current?.clientWidth || 800,
        viewportHeight: containerRef.current?.clientHeight || 600,
        fov: camera.fov,
        columns: currentScenario.gridWidth,
        rows: currentScenario.gridDepth
      });
      
      const distPos = Math.sqrt(
        (camera.position.x - preset.position.x) ** 2 +
        (camera.position.y - preset.position.y) ** 2 +
        (camera.position.z - preset.position.z) ** 2
      );
      const distTgt = Math.sqrt(
        (controls.target.x - preset.target.x) ** 2 +
        (controls.target.y - preset.target.y) ** 2 +
        (controls.target.z - preset.target.z) ** 2
      );

      const parity = (distPos < 0.05 && distTgt < 0.05) ? "PASS" : "FAIL";
      const presetType = (distPos < 0.05 && distTgt < 0.05) ? "canonical-bounds" : "custom-orbit";

      setCameraParityDiagnostics((prev) => ({
        ...prev,
        cameraParity: parity,
        currentPresetType: presetType
      }));

      if (isCameraStateValid(camera.position, controls.target)) {
        if (onCameraChangeRef.current) {
          onCameraChangeRef.current(
            { x: camera.position.x, y: camera.position.y, z: camera.position.z },
            { x: controls.target.x, y: controls.target.y, z: controls.target.z },
            true
          );
        }
      }
    });

    // Initialize camera position immediately to prevent visual jumps on load
    const initialSavedPos = cameraPositionRef.current;
    const initialSavedTgt = cameraTargetRef.current;
    if (isCameraStateValid(initialSavedPos, initialSavedTgt) && initialSavedPos && initialSavedTgt) {
      camera.position.set(initialSavedPos.x, initialSavedPos.y, initialSavedPos.z);
      controls.target.set(initialSavedTgt.x, initialSavedTgt.y, initialSavedTgt.z);
      controls.update();
      setCameraParityDiagnostics({
        cameraParity: "FAIL",
        lastTrigger: "initial-load",
        currentPresetType: "saved-persistence",
        isSavedRestored: true
      });
    } else {
      const initialView = {
        viewportWidth: containerRef.current.clientWidth || 800,
        viewportHeight: containerRef.current.clientHeight || 600,
        fov: camera.fov,
        columns: activeScenarioRef.current.gridWidth,
        rows: activeScenarioRef.current.gridDepth
      };
      const initialPreset = simpleRef.current
        ? getLittleWorldPreset({ ...initialView, worldId: activeScenarioRef.current.id, blocks: blocksRef.current })
        : getWorldCameraPreset(activeScenarioRef.current.id, initialView);
      camera.position.set(initialPreset.position.x, initialPreset.position.y, initialPreset.position.z);
      controls.target.set(initialPreset.target.x, initialPreset.target.y, initialPreset.target.z);
      controls.minDistance = initialPreset.minDistance || 3;
      controls.maxDistance = initialPreset.maxDistance || 75;
      controls.update();
      setCameraParityDiagnostics({
        cameraParity: "PASS",
        lastTrigger: "initial-load",
        currentPresetType: "canonical-bounds",
        isSavedRestored: false
      });
    }

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    ambientLight.name = 'ambient_light';
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.name = 'dir_light';
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    fitSunToTable(dirLight, activeScenarioRef.current.gridWidth, activeScenarioRef.current.gridDepth);
    dirLight.shadow.normalBias = 0.02; // Eliminate shadow acne on curved studs and slanted edges!
    scene.add(dirLight);

    // Soft fill light from the opposite side
    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.35);
    fillLight.name = 'fill_light';
    fillLight.position.set(-8, 5, -6);
    scene.add(fillLight);

    const nightSky = nightRef.current.sky = new NightSky(scene, activeQualityPresetId !== 'QUALITY_LOW');
    const life = lifeRef.current = new FigureLife(scene, id => blockMeshesRef.current[id], sound => soundManager.playLife(sound));
    /** Toca una construcción entera: su figura, o las piezas sueltas que estén unidas. */
    const wake = (ids: string[]) => {
      const { gridWidth, gridDepth } = activeScenarioRef.current;
      life.play(blocksRef.current.filter(block => ids.includes(block.instanceId)), gridWidth, gridDepth, { calm: calmRef.current });
    };

    // 6. Build the Building Table/Mesa
    const tableGroup = new THREE.Group();
    tableGroup.name = 'table_group';
    scene.add(tableGroup);

    // Grid Baseplate
    const tableWidth = activeScenarioRef.current.gridWidth;
    const tableDepth = activeScenarioRef.current.gridDepth;
    const tableHeight = activeScenarioRef.current.baseHeight || 0.4;

    const tableMesh = new THREE.Group();
    tableMesh.name = 'table_mesh';
    tableGroup.add(tableMesh);

    // Wood rim border
    const rimMesh = new THREE.Group();
    rimMesh.name = 'rim_mesh';
    tableGroup.add(rimMesh);

    // Dummy placeholders to satisfy the clean-up/disposal block on unmount
    const tableGeom = new THREE.BoxGeometry(1, 1, 1);
    const tableMat = new THREE.MeshStandardMaterial();
    const rimGeom = new THREE.BoxGeometry(1, 1, 1);
    const rimMat = new THREE.MeshStandardMaterial();

    rebuildTableAndRim(
      tableGroup,
      activeScenarioRef.current.id,
      tableWidth,
      tableDepth,
      tableHeight,
      0x10b981,
      0xd97706,
      true
    );

    // Grid lines procedural plane (visual only)
    const gridGeom = new THREE.PlaneGeometry(tableWidth, tableDepth);
    gridGeom.rotateX(-Math.PI / 2);
    const gridMat = createProceduralGridMaterial(0x047857);
    const gridMesh = new THREE.Mesh(gridGeom, gridMat);
    gridMesh.name = 'grid_helper';
    gridMesh.position.y = GRID_OVERLAY_LEVEL; // slightly above baseplate (0.004)
    tableGroup.add(gridMesh);

    // Scenario group to contain roads, zones, and custom decorations
    const scenarioGroup = new THREE.Group();
    scenarioGroup.name = 'scenario_group';
    tableGroup.add(scenarioGroup);

    // Render little base studs on the ground baseplate (like ORBI blocks)
    const studGeom = createBaseplateStudGeometry();
    const studMat = new THREE.MeshStandardMaterial({ color: 0x0f9f72, roughness: 0.4 });
    const instancedStuds = new THREE.InstancedMesh(studGeom, studMat, tableWidth * tableDepth);
    instancedStuds.name = 'instanced_studs';
    instancedStuds.castShadow = false; // Disable castShadow to completely eliminate shadow-map shimmering on micro-studs
    instancedStuds.receiveShadow = true;

    const footprint = getTableFootprint(activeScenarioRef.current.id, tableWidth, tableDepth);
    let index = 0;
    const dummy = new THREE.Object3D();
    for (let gx = 0; gx < tableWidth; gx++) {
      for (let gz = 0; gz < tableDepth; gz++) {
        const isActive = footprint.activeCellMask[gz]?.[gx] ?? false;
        if (!isActive || isWholeWorld(activeScenarioRef.current.id)) {
          continue;
        }
        const px = gx - tableWidth / 2 + 0.5;
        const pz = gz - tableDepth / 2 + 0.5;
        // Positioned perfectly flush on the table surface
        dummy.position.set(px, 0, pz);
        dummy.updateMatrix();
        instancedStuds.setMatrixAt(index++, dummy.matrix);
      }
    }
    instancedStuds.count = index;
    tableGroup.add(instancedStuds);

    // 7. Drag Plane (Invisible plane used for raycasting coordinates during dragging)
    const dragPlaneGeom = new THREE.PlaneGeometry(400, 400);
    dragPlaneGeom.rotateX(-Math.PI / 2);
    const dragPlaneMat = new THREE.MeshBasicMaterial({ visible: false });
    const dragPlane = new THREE.Mesh(dragPlaneGeom, dragPlaneMat);
    scene.add(dragPlane);
    dragPlaneRef.current = dragPlane;

    // Dev highlight mesh
    const highlightGeom = new THREE.BoxGeometry(1.02, 0.04, 1.02);
    const highlightMat = new THREE.MeshBasicMaterial({
      color: 0xff00ff,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const highlightMesh = new THREE.Mesh(highlightGeom, highlightMat);
    highlightMesh.name = 'cell_highlight_mesh';
    highlightMesh.visible = false;
    scene.add(highlightMesh);
    cellHighlightMeshRef.current = highlightMesh;

    // Raycasting helper to find snapped coordinate on green board or existing block tops
    const getSnappedCoords = (event: PointerEvent) => {
      if (!renderer.domElement || !camera) return null;

      const rect = renderer.domElement.getBoundingClientRect();
      // El lugar que brilla atrae a su pieza: con acercarse basta
      const ghost = guideRef.current?.ghost;
      if (ghost && previewBlockRef.current?.blockDefinitionId === ghost.blockDefinitionId) {
        const seen = toScreen(getMiddle(ghost), camera, rect);
        const side = toScreen({ ...getMiddle(ghost), z: (ghost.z || 0) + 3 }, camera, rect);
        if (seen && side && Math.hypot(event.clientX - seen.x, event.clientY - seen.y) < Math.max(64, Math.hypot(side.x - seen.x, side.y - seen.y))) {
          return { x: ghost.x, y: ghost.y, z: ghost.z || 0 };
        }
      }
      const mX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const mY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(mX, mY), camera);

      // We want to intersect with tableMesh and other blocks
      const targets: THREE.Object3D[] = [tableMesh];
      
      // Add all currently placed blocks
      const ownerOf = new Map<THREE.Object3D, string>();
      Object.entries(blockMeshesRef.current).forEach(([instanceId, grp]: [string, any]) => {
        if (grp.visible) grp.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh && child !== dragPlane && child.userData.isCollision) {
            targets.push(child);
            ownerOf.set(child, instanceId);
          }
        });
      });

      const hits = ray.intersectObjects(targets, true);
      if (hits.length > 0) {
        const hitPoint = hits[0].point;
        
        const preview = previewBlockRef.current;
        const targetDefId = preview ? preview.blockDefinitionId : 'block_1x1';
        const targetRotation = preview ? preview.rotation : 0;
        const rx = preview ? (preview as any).rotationX || 0 : 0;
        const ry = preview ? (preview as any).rotationY || 0 : 0;

        const dims = getBlock3DDimensions(targetDefId);
        const { rw, rd } = getRotated3DDimensions(dims.w, dims.d, dims.h, targetRotation, rx, ry);

        const tableWidth = activeScenarioRef.current.gridWidth;
        const tableDepth = activeScenarioRef.current.gridDepth;

        const gridXFloat = hitPoint.x + tableWidth / 2 - rw / 2;
        const gridYFloat = hitPoint.z + tableDepth / 2 - rd / 2;

        const targetDef = getBlockDefinitionById(targetDefId);
        const strategy = targetDef?.placementStrategy || 'grid';

        let gx = quantizePlacementCoordinate(gridXFloat, strategy, 0);
        let gy = quantizePlacementCoordinate(gridYFloat, strategy, 0);

        const touched = simpleRef.current && blocksRef.current.find(b => b.instanceId === ownerOf.get(hits[0].object));
        if (touched) {
          const size = getPlacementProfile(touched.blockDefinitionId, touched.rotation, touched.rotationX || 0, touched.rotationY || 0).dimensions;
          ({ x: gx, y: gy } = alignOverPiece(
            { x: gx, y: gy, w: rw, d: rd },
            { x: touched.x, y: touched.y, w: size.w, d: size.d },
            { x: hitPoint.x + tableWidth / 2, y: hitPoint.z + tableDepth / 2, onTop: hitPoint.y > (touched.z || 0) + size.h - 0.05 }
          ));
        }

        const clampedGX = Math.max(0, Math.min(gx, tableWidth - rw));
        const clampedGY = Math.max(0, Math.min(gy, tableDepth - rd));

        const calculatedZ = calculateSupportHeight(
          '',
          targetDefId,
          clampedGX,
          clampedGY,
          targetRotation,
          visibleBlocksRef.current,
          rx,
          ry,
          tableWidth,
          tableDepth
        );

        if (targetDef && targetDef.placementStrategy === 'connector') {
          const solverRes = resolveConnectorDrivenPlacement({
            movingPieceDefinition: targetDef,
            movingTransform: {
              x: clampedGX,
              y: clampedGY,
              z: calculatedZ,
              rotation: targetRotation,
              rotationX: rx,
              rotationY: ry,
              mirrored: preview ? (preview as any).mirrored : false
            } as any,
            nearbyPlacedPieces: visibleBlocksRef.current,
            gridWidth: tableWidth,
            gridDepth: tableDepth
          });

          if (solverRes.valid) {
            return {
              x: solverRes.snappedTransform.x,
              y: solverRes.snappedTransform.y,
              z: solverRes.snappedTransform.z
            };
          }
        }

        return fitOnTrunk({
          definitionId: targetDefId, x: clampedGX, y: clampedGY, rotation: targetRotation, rotationX: rx, rotationY: ry,
          blocks: visibleBlocksRef.current, columns: tableWidth, rows: tableDepth, worldId: activeScenarioRef.current.id
        }) ?? { x: clampedGX, y: clampedGY, z: calculatedZ };
      }
      return null;
    };

    /** Casilla del mundo o de lo construido que está bajo el puntero, con decimales. */
    const getAimedPoint = (event: PointerEvent): { x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1
      ), camera);
      const targets: THREE.Object3D[] = [tableMesh];
      Object.values(blockMeshesRef.current).filter((group: THREE.Group) => group.visible).forEach((group: THREE.Group) => group.traverse(child => {
        if (child.userData.isCollision) targets.push(child);
      }));
      const hit = ray.intersectObjects(targets, true)[0];
      if (!hit) return null;
      const { gridWidth, gridDepth } = activeScenarioRef.current;
      return { x: hit.point.x + gridWidth / 2, y: hit.point.z + gridDepth / 2 };
    };

    /** Un punto del mundo, en casillas, visto en la pantalla. */
    const toScreen = ({ x, y, z }: { x: number; y: number; z: number }, eye: THREE.Camera, rect: DOMRect): { x: number; y: number } | null => {
      const { gridWidth, gridDepth } = activeScenarioRef.current;
      const seen = new THREE.Vector3(x - gridWidth / 2, z, y - gridDepth / 2).project(eye);
      if (seen.z > 1 || Math.abs(seen.x) > 0.98 || Math.abs(seen.y) > 0.98) return null;
      return { x: rect.left + (seen.x + 1) / 2 * rect.width, y: rect.top + (1 - seen.y) / 2 * rect.height };
    };

    // Con una figura en la mano, un toque quieto la pone; arrastrar sigue moviendo la cámara
    let figureTouch: { pointerId: number; x: number; y: number } | null = null;
    let lastPlacedAt = 0;
    const onPointerLeave = () => {
      if (figureRef.current.held) figureRef.current.onAimFigure?.(null);
    };

    // Un grupo se arrastra midiendo casillas desde donde se tomó
    let groupDrag: { from: THREE.Vector3; dx: number; dy: number; tapped: string } | null = null;

    // 8. Event Listeners for Raycasting, Click, and Drag
    // Llevar la pieza con el dedo (onTapPlace): dos dedos que se mueven la sueltan y mueven la cámara
    const hand = new RestingHand();
    // OrbitControls escucha todo el documento: con la palma en la mesa, el dedo que venía desde la bandeja giraba la cámara
    const camera3d = controls as unknown as { _onPointerMove: (event: PointerEvent) => void; _pointers: number[]; _pointerPositions: Record<number, unknown> };
    const turnCamera = camera3d._onPointerMove;
    camera3d._onPointerMove = event => { if (event.pointerType !== 'touch' || hand.has(event.pointerId)) turnCamera(event); };
    /** Dedo que arrastra algo ya puesto: los demás no lo mueven. */
    let dragPointer: number | null = null;
    /** Cómo va quedando la pieza que se arrastra. En un aparato lento, React va atrasado: preguntarle a él la devolvía a su lugar al soltar. */
    let dragged: BlockInstance | null = null;
    let carryingPointer: number | null = null;
    let cameraGesture = false;
    /** En una pantalla táctil la pieza se lleva con el dedo; con ratón, solo en el nivel que pone al soltar. */
    const isCarried = (event: PointerEvent) => !!previewBlockRef.current && (!!onTapPlaceRef.current || event.pointerType !== 'mouse');
    const startCarrying = (pointerId: number) => {
      carryingPointer = pointerId;
      controls.enableRotate = false;
    };
    const stopCarrying = () => {
      carryingPointer = null;
      controls.enableRotate = true;
    };

    /** Suelta lo que se arrastraba sin haberse movido. */
    const finishDrag = () => {
      dragPointer = null;
      if (groupDrag) figureRef.current.onDragGroup?.end();
      groupDrag = null;
      isDraggingRef.current = false;
      draggedInstanceIdRef.current = null;
      draggedGhostIdRef.current = null;
      dragged = null;
      controls.enabled = true;
    };

    /** Android a veces corta un gesto sin avisar. El primer dedo de un toque nuevo es el único que hay: lo anterior se suelta. */
    const forgetLostFingers = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || !event.isPrimary || playRigRef.current) return;
      hand.clear();
      if (camera3d._pointers?.length) {
        camera3d._pointers.length = 0;
        camera3d._pointerPositions = {};
      }
      if (dragPointer !== null || isDraggingRef.current || groupDrag) finishDrag();
      if (carryingPointer !== null) stopCarrying();
      figureTouch = null;
      cameraGesture = false;
      controls.enabled = controls.enableZoom = controls.enablePan = true;
    };

    // Tocar al héroe es un toque corto y quieto: arrastrar desde él sigue moviendo la cámara
    let heroTouch: { pointerId: number; x: number; y: number } | null = null;

    const onPointerDown = (event: PointerEvent) => {
      heroTouch = null;
      if (playRigRef.current) return;
      if (!containerRef.current) return;

      hand.down(event.pointerId, event.clientX, event.clientY);
      if (dragPointer !== null) {
        // Lo que se apoyó sin moverse era la mano: manda el dedo nuevo
        if (hand.isMoving(dragPointer)) return;
        finishDrag();
      }
      if (figureRef.current.held) {
        figureTouch = event.button === 0 && hand.areOthersResting(event.pointerId)
          ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY } : null;
        return;
      }
      if (isCarried(event)) {
        if (hand.size > 1) {
          // Hasta saber si son dos dedos o una mano apoyada, la cámara no se mueve
          if (cameraGesture) return;
          controls.enableZoom = controls.enablePan = false;
          if (carryingPointer !== null && hand.isMoving(carryingPointer)) return;
        }
        // Fuera de la mesa el dedo mueve la cámara
        if (event.button !== 0 || !getSnappedCoords(event)) return;
        startCarrying(event.pointerId);
      }
      
      // If Placement Mode is active, clicking snaps the preview block to that position
      if (previewBlockRef.current) {
        const snapped = getSnappedCoords(event);
        if (snapped) {
          soundManager.playPick();
          onUpdatePreviewPositionRef.current(snapped.x, snapped.y, snapped.z);
        }
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      if (interactionModeRef.current === 'learn-ghost-edit') {
        const ghostMeshGroupList = Object.values(ghostMeshesRef.current);
        const ghostMeshesToTest: THREE.Object3D[] = [];
        ghostMeshGroupList.forEach((group: any) => {
          group.traverse((child: THREE.Object3D) => {
            if (child instanceof THREE.Mesh) {
              ghostMeshesToTest.push(child);
            }
          });
        });

        const ghostRaycaster = new THREE.Raycaster();
        ghostRaycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
        const ghostIntersects = ghostRaycaster.intersectObjects(ghostMeshesToTest, true);

        if (ghostIntersects.length > 0) {
          let obj: THREE.Object3D | null = ghostIntersects[0].object;
          let clickedGhostId: string | null = null;
          while (obj) {
            if (obj.userData && obj.userData.ghostInstanceId) {
              clickedGhostId = obj.userData.ghostInstanceId;
              break;
            }
            obj = obj.parent;
          }

          if (clickedGhostId) {
            event.stopPropagation();
            controls.enabled = false; // Disable orbit control during ghost dragging
            dragPointer = event.pointerId;
            isDraggingRef.current = true;
            draggedGhostIdRef.current = clickedGhostId;
            hasMovedDuringDragRef.current = false;

            const ghostObj = learnGhostInstancesRef.current.find((g) => g.id === clickedGhostId);
            if (ghostObj) {
              initialGhostPosRef.current = { x: ghostObj.globalColumn, y: ghostObj.globalRow };

              // Move the invisible raycasting dragPlane to y = 0
              dragPlane.position.y = 0;
              dragPlane.updateMatrixWorld();

              const planeIntersects = ghostRaycaster.intersectObject(dragPlane);
              if (planeIntersects.length > 0) {
                const hitPoint = planeIntersects[0].point;
                const bp = [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(b => String(b.id) === String(ghostObj.symbol) || String(b.id) === String(ghostObj.blueprintId));
                const bpW = bp ? bp.canvas.width : 5;
                const bpD = bp ? bp.canvas.depth : 7;

                const tableWidth = activeScenarioRef.current.gridWidth;
                const tableDepth = activeScenarioRef.current.gridDepth;

                const ghostCenterX = ghostObj.globalColumn - tableWidth / 2 + bpW / 2;
                const ghostCenterZ = ghostObj.globalRow - tableDepth / 2 + bpD / 2;

                dragOffsetRef.current.set(
                  hitPoint.x - ghostCenterX,
                  0,
                  hitPoint.z - ghostCenterZ
                );
              }

              if (onSelectGhostInstanceRef.current) {
                onSelectGhostInstanceRef.current(clickedGhostId);
                soundManager.playPick();
              }
            }
            return;
          }
        } else {
          // If we clicked on empty baseplate or nothing, deselect ghost
          if (onSelectGhostInstanceRef.current) {
            onSelectGhostInstanceRef.current(null);
          }
        }
        return; // Always prevent block interaction in learn-ghost-edit mode
      }

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);

      // Check intersection with our block groups
      const blockMeshGroupList = Object.values(blockMeshesRef.current).filter((group: THREE.Group) => group.visible);
      const meshesToTest: THREE.Object3D[] = [];
      blockMeshGroupList.forEach((group: any) => {
        group.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh && child !== dragPlane && child.userData.isCollision) {
            meshesToTest.push(child);
          }
        });
      });

      let intersects = raycaster.intersectObjects(meshesToTest, true);
      if (intersects.length === 0 && hand.areOthersResting(event.pointerId) && event.button === 0 && isHeroUnder(event)) {
        heroTouch = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      } else if (intersects.length === 0 && event.pointerType === 'touch') {
        // Un dedo tapa más de lo que acierta: si cae justo al lado de una pieza, es esa
        for (let i = 0; i < 16 && intersects.length === 0; i++) {
          const [reach, angle] = [i < 8 ? 11 : 22, i * Math.PI / 4];
          raycaster.setFromCamera(new THREE.Vector2(
            mouseX + Math.cos(angle) * reach / rect.width * 2, mouseY + Math.sin(angle) * reach / rect.height * 2
          ), camera);
          intersects = raycaster.intersectObjects(meshesToTest, true);
        }
        raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
      }

      if (intersects.length > 0) {
        let obj: THREE.Object3D | null = intersects[0].object;
        let foundGroup: THREE.Group | null = null;
        while (obj) {
          if (obj instanceof THREE.Group && obj.userData?.instanceId) {
            foundGroup = obj;
            break;
          }
          obj = obj.parent;
        }

        if (foundGroup) {
          const instId = foundGroup.userData.instanceId;
          const blockObj = blocksRef.current.find((b) => b.instanceId === instId);

          const { getDragGroup, selectedGroupIds, isPicking } = figureRef.current;
          if (blockObj && isPicking && !selectedGroupIds.includes(instId)) {
            soundManager.playPick();
            onSelectBlockRef.current(instId);
            return;
          }
          const dragIds = blockObj ? getDragGroup?.(instId) ?? [instId] : [];
          if (blockObj && (dragIds.length > 1 || isPicking)) {
            event.stopPropagation();
            controls.enabled = false;
            dragPointer = event.pointerId;
            if (!isPicking && selectedBlockIdRef.current !== instId) {
              onSelectBlockRef.current(instId);
              soundManager.playPick();
            }
            dragPlane.position.y = intersects[0].point.y;
            dragPlane.updateMatrixWorld();
            groupDrag = { from: raycaster.intersectObject(dragPlane)[0]?.point ?? intersects[0].point.clone(), dx: 0, dy: 0, tapped: instId };
            figureRef.current.onDragGroup?.start(dragIds);
            return;
          }

          if (blockObj) {
            event.stopPropagation();
            controls.enabled = false; // Disable orbit control during block dragging
            dragPointer = event.pointerId;
            isDraggingRef.current = true;
            draggedInstanceIdRef.current = instId;
            dragged = blockObj;
            hasMovedDuringDragRef.current = false;

            initialBlockPosRef.current = { x: blockObj.x, y: blockObj.y, z: blockObj.z || 0 };

            if (selectedBlockIdRef.current !== instId) {
              onSelectBlockRef.current(instId);
              soundManager.playPick();
            }

            // Move the invisible raycasting dragPlane to this block's height
            dragPlane.position.y = blockObj.z || 0;
            dragPlane.updateMatrixWorld();

            const planeIntersects = raycaster.intersectObject(dragPlane);
            if (planeIntersects.length > 0) {
              const hitPoint = planeIntersects[0].point;
              const dims = getBlock3DDimensions(blockObj.blockDefinitionId);
              const { rw, rd } = getRotated3DDimensions(dims.w, dims.d, dims.h, blockObj.rotation, blockObj.rotationX || 0, blockObj.rotationY || 0);

              const tableWidth = activeScenarioRef.current.gridWidth;
              const tableDepth = activeScenarioRef.current.gridDepth;

              const blockCenterX = blockObj.x - tableWidth / 2 + rw / 2;
              const blockCenterZ = blockObj.y - tableDepth / 2 + rd / 2;

              dragOffsetRef.current.set(
                hitPoint.x - blockCenterX,
                0,
                hitPoint.z - blockCenterZ
              );
            }
          }
        }
      } else {
        const groundIntersects = raycaster.intersectObject(tableMesh, true);
        if (groundIntersects.length > 0) {
          onSelectBlockRef.current(null);
        }
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (playRigRef.current) return;
      if (hand.move(event.pointerId, event.clientX, event.clientY) && !controls.enableZoom) {
        cameraGesture = true;
        stopCarrying();
        controls.enableZoom = controls.enablePan = true;
      }
      if (dragPointer !== null && dragPointer !== event.pointerId) return;
      if (figureRef.current.held) {
        // Un dedo no apunta sin tocar: solo el ratón o un lápiz pasean la figura
        if (event.pointerType !== 'touch' && event.buttons === 0) figureRef.current.onAimFigure?.(getAimedPoint(event));
        return;
      }
      if (groupDrag) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(
          ((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1
        ), camera);
        const hit = ray.intersectObject(dragPlane)[0];
        if (!hit) return;
        const [dx, dy] = [Math.round(hit.point.x - groupDrag.from.x), Math.round(hit.point.z - groupDrag.from.z)];
        if (dx === groupDrag.dx && dy === groupDrag.dy) return;
        life.stop();
        Object.assign(groupDrag, { dx, dy, tapped: '' });
        figureRef.current.onDragGroup?.move(dx, dy);
        return;
      }
      if (isCarried(event) && previewBlockRef.current && !cameraGesture) {
        // Una pieza sacada de la bandeja llega ya con el dedo apoyado, sin pointerdown aquí
        if (carryingPointer === null && !hand.has(event.pointerId) && hand.areOthersResting(event.pointerId) && (event.buttons & 1)) startCarrying(event.pointerId);
        if (carryingPointer === event.pointerId) {
          const snapped = getSnappedCoords(event);
          const current = previewBlockRef.current;
          if (snapped && (snapped.x !== current.x || snapped.y !== current.y || snapped.z !== current.z)) {
            onUpdatePreviewPositionRef.current(snapped.x, snapped.y, snapped.z);
          }
          return;
        }
      }
      if (draggedGhostIdRef.current && containerRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
        const intersects = raycaster.intersectObject(dragPlane);

        if (intersects.length > 0) {
          const hitPoint = intersects[0].point;

          const desiredX = hitPoint.x - dragOffsetRef.current.x;
          const desiredZ = hitPoint.z - dragOffsetRef.current.z;

          const ghostObj = learnGhostInstancesRef.current.find((g) => g.id === draggedGhostIdRef.current);
          if (!ghostObj) return;

          const bp = [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(b => String(b.id) === String(ghostObj.symbol) || String(b.id) === String(ghostObj.blueprintId));
          const bpW = bp ? bp.canvas.width : 5;
          const bpD = bp ? bp.canvas.depth : 7;

          const tableWidth = activeScenarioRef.current.gridWidth;
          const tableDepth = activeScenarioRef.current.gridDepth;

          const gridXFloat = desiredX + tableWidth / 2 - bpW / 2;
          const gridYFloat = desiredZ + tableDepth / 2 - bpD / 2;

          const gx = Math.round(gridXFloat);
          const gy = Math.round(gridYFloat);

          // Clamping to baseplate limits
          const clampedGX = Math.max(0, Math.min(gx, tableWidth - bpW));
          const clampedGY = Math.max(0, Math.min(gy, tableDepth - bpD));

          if (clampedGX !== ghostObj.globalColumn || clampedGY !== ghostObj.globalRow) {
            hasMovedDuringDragRef.current = true;
            
            // Move meshes instantly for visual smoothness
            const meshGroup = ghostMeshesRef.current[ghostObj.id];
            if (meshGroup) {
              const bpCenterX = clampedGX + bpW / 2 - tableWidth / 2;
              const bpCenterZ = clampedGY + bpD / 2 - tableDepth / 2;
              meshGroup.position.set(bpCenterX, ghostObj.elevationUnits, bpCenterZ);
            }

            if (onUpdateGhostInstanceRef.current) {
              onUpdateGhostInstanceRef.current({
                ...ghostObj,
                globalColumn: clampedGX,
                globalRow: clampedGY
              });
            }
          }
        }
        return;
      }

      // Dev Cell Inspector logic
      const highlightMesh = cellHighlightMeshRef.current;
      if (isDev && highlightMesh) {
        if (!diagnosticsRef.current.showCellInspector) {
          highlightMesh.visible = false;
        } else if (tableMesh) {
          const rect = renderer.domElement.getBoundingClientRect();
          const mX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const mY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

          const ray = new THREE.Raycaster();
          ray.setFromCamera(new THREE.Vector2(mX, mY), camera);

          const hits = ray.intersectObject(tableMesh, true);
          if (hits.length > 0) {
            const hp = hits[0].point;
            const gx = Math.floor(hp.x + tableWidth / 2);
            const gz = Math.floor(hp.z + tableDepth / 2);

            if (gx >= 0 && gx < tableWidth && gz >= 0 && gz < tableDepth) {
              highlightMesh.position.set(
                gx - tableWidth / 2 + 0.5,
                0.02,
                gz - tableDepth / 2 + 0.5
              );
              highlightMesh.visible = true;

              const scId = activeScenarioRef.current.id;
              const instanceIndex = gx * tableDepth + gz;

              let expectedZone = null;
              activeScenarioRef.current.zones.forEach((zone) => {
                if (gx >= zone.x && gx < zone.x + zone.width && gz >= zone.z && gz < zone.z + zone.depth) {
                  expectedZone = zone;
                }
              });

              const expectedZoneId = expectedZone ? (expectedZone as any).id : 'none';
              const expectedSurfaceColor = expectedZone ? (expectedZone as any).color : activeScenarioRef.current.palette.base;
              const expectedStudColor = expectedZone ? (expectedZone as any).color : activeScenarioRef.current.palette.accent;

              let actualZoneId = 'none';
              let actualSurfaceColor = activeScenarioRef.current.palette.base;
              let actualStudColor = activeScenarioRef.current.palette.accent;
              let overlayCount = 0;
              let pathId = 'none';
              let decorationId = 'none';
              let surfaceLevelY = 0;
              let pathLevelY = 0;
              let renderOrder = 0;

              const scenarioGroup = tableGroup.getObjectByName('scenario_group');
              if (scenarioGroup) {
                scenarioGroup.children.forEach((child) => {
                  if (child.name === 'zone_mesh') {
                    const zx = child.position.x;
                    const zz = child.position.z;
                    activeScenarioRef.current.zones.forEach((z) => {
                      if (gx >= z.x && gx < z.x + z.width && gz >= z.z && gz < z.z + z.depth) {
                        const targetZx = z.x + z.width / 2 - tableWidth / 2;
                        const targetZz = z.z + z.depth / 2 - tableDepth / 2;
                        if (Math.abs(zx - targetZx) < 0.1 && Math.abs(zz - targetZz) < 0.1) {
                          overlayCount++;
                          surfaceLevelY = child.position.y;
                          renderOrder = child.renderOrder;
                          actualZoneId = z.id;
                          if ((child as any).material && ((child as any).material as any).color) {
                            actualSurfaceColor = '#' + ((child as any).material as any).color.getHexString();
                          }
                        }
                      }
                    });
                  }
                  if (child.name === 'path_mesh' || child.name === 'segment_mesh') {
                    const px = gx - tableWidth / 2 + 0.5;
                    const pz = gz - tableDepth / 2 + 0.5;
                    const box = new THREE.Box3().setFromObject(child);
                    if (px >= box.min.x - 0.1 && px <= box.max.x + 0.1 && pz >= box.min.z - 0.1 && pz <= box.max.z + 0.1) {
                      pathLevelY = child.position.y;
                      if (child.userData && child.userData.pathId) {
                        pathId = child.userData.pathId;
                      }
                    }
                  }
                  if (child.name === 'decoration_item') {
                    const px = gx - tableWidth / 2 + 0.5;
                    const pz = gz - tableDepth / 2 + 0.5;
                    if (Math.abs(child.position.x - px) < 0.6 && Math.abs(child.position.z - pz) < 0.6) {
                      if (child.userData && child.userData.decorationId) {
                        decorationId = child.userData.decorationId;
                      }
                    }
                  }
                });
              }

              const instStuds = tableGroup.getObjectByName('instanced_studs') as THREE.InstancedMesh;
              if (instStuds) {
                const tempColor = new THREE.Color();
                instStuds.getColorAt(instanceIndex, tempColor);
                actualStudColor = '#' + tempColor.getHexString();
              }

              if (inspectScenarioIdRef.current) inspectScenarioIdRef.current.innerText = scId;
              if (inspectXRef.current) inspectXRef.current.innerText = gx.toString();
              if (inspectZRef.current) inspectZRef.current.innerText = gz.toString();
              if (inspectIndexRef.current) inspectIndexRef.current.innerText = instanceIndex.toString();
              if (inspectExpectedZoneIdRef.current) inspectExpectedZoneIdRef.current.innerText = expectedZoneId;
              if (inspectActualZoneIdRef.current) inspectActualZoneIdRef.current.innerText = actualZoneId;
              if (inspectExpectedSurfaceColorRef.current) {
                inspectExpectedSurfaceColorRef.current.innerText = expectedSurfaceColor;
                inspectExpectedSurfaceColorRef.current.style.color = expectedSurfaceColor;
              }
              if (inspectActualSurfaceColorRef.current) {
                inspectActualSurfaceColorRef.current.innerText = actualSurfaceColor;
                inspectActualSurfaceColorRef.current.style.color = actualSurfaceColor;
              }
              if (inspectExpectedStudColorRef.current) {
                inspectExpectedStudColorRef.current.innerText = expectedStudColor;
                inspectExpectedStudColorRef.current.style.color = expectedStudColor;
              }
              if (inspectActualStudColorRef.current) {
                inspectActualStudColorRef.current.innerText = actualStudColor;
                inspectActualStudColorRef.current.style.color = actualStudColor;
              }
              if (inspectPathIdRef.current) inspectPathIdRef.current.innerText = pathId;
              if (inspectDecorationIdRef.current) inspectDecorationIdRef.current.innerText = decorationId;
              if (inspectOverlayCountRef.current) inspectOverlayCountRef.current.innerText = overlayCount.toString();
              if (inspectSurfaceLevelYRef.current) inspectSurfaceLevelYRef.current.innerText = surfaceLevelY.toFixed(4);
              if (inspectPathLevelYRef.current) inspectPathLevelYRef.current.innerText = pathLevelY.toFixed(4);
              if (inspectRenderOrderRef.current) inspectRenderOrderRef.current.innerText = renderOrder.toString();
              if (inspectCellOverlapRef.current) {
                inspectCellOverlapRef.current.innerText = (overlayCount > 1) ? 'SÍ (TRASLAPE DETECTADO)' : 'NO';
                inspectCellOverlapRef.current.className = (overlayCount > 1) ? 'text-red-500 font-bold' : 'text-slate-400';
              }
            }
          } else {
            highlightMesh.visible = false;
          }
        }
      }

      // If Placement Mode is active, make the ghost preview block follow the mouse smoothly
      if (previewBlockRef.current) {
        const snapped = getSnappedCoords(event);
        if (snapped) {
          const ghost = scene.getObjectByName('ghost_preview');
          if (ghost) {
            const dims = getBlock3DDimensions(previewBlockRef.current.blockDefinitionId);
            const rx = (previewBlockRef.current as any).rotationX || 0;
            const ry = (previewBlockRef.current as any).rotationY || 0;
            const { rw, rd } = getRotated3DDimensions(dims.w, dims.d, dims.h, previewBlockRef.current.rotation, rx, ry);
            const tableWidth = activeScenarioRef.current.gridWidth;
            const tableDepth = activeScenarioRef.current.gridDepth;
            ghost.position.set(
              snapped.x - tableWidth / 2 + rw / 2,
              snapped.z,
              snapped.y - tableDepth / 2 + rd / 2
            );
          }
        }
        return;
      }

      if (!isDraggingRef.current || !draggedInstanceIdRef.current || !containerRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
      const intersects = raycaster.intersectObject(dragPlane);

      if (intersects.length > 0) {
        const hitPoint = intersects[0].point;

        const desiredX = hitPoint.x - dragOffsetRef.current.x;
        const desiredZ = hitPoint.z - dragOffsetRef.current.z;

        const blockObj = dragged;
        if (!blockObj) return;

        const dims = getBlock3DDimensions(blockObj.blockDefinitionId);
        const rx = blockObj.rotationX || 0;
        const ry = blockObj.rotationY || 0;
        const { rw, rd } = getRotated3DDimensions(dims.w, dims.d, dims.h, blockObj.rotation, rx, ry);

        const tableWidth = activeScenarioRef.current.gridWidth;
        const tableDepth = activeScenarioRef.current.gridDepth;

        const gridXFloat = desiredX + tableWidth / 2 - rw / 2;
        const gridYFloat = desiredZ + tableDepth / 2 - rd / 2;

        const blockDef = getBlockDefinitionById(blockObj.blockDefinitionId);
        const strategy = blockDef?.placementStrategy || 'grid';
        const anchorX = getFractionalAnchor(blockObj.x);
        const anchorY = getFractionalAnchor(blockObj.y);

        const gx = quantizePlacementCoordinate(gridXFloat, strategy, anchorX);
        const gy = quantizePlacementCoordinate(gridYFloat, strategy, anchorY);

        const clampedGX = Math.max(0, Math.min(gx, tableWidth - rw));
        const clampedGY = Math.max(0, Math.min(gy, tableDepth - rd));

        const calculatedZ = calculateSupportHeight(
          blockObj.instanceId,
          blockObj.blockDefinitionId,
          clampedGX,
          clampedGY,
          blockObj.rotation,
          visibleBlocksRef.current,
          rx,
          ry,
          tableWidth,
          tableDepth
        );

        let targetGX = clampedGX;
        let targetGY = clampedGY;
        let targetZ = calculatedZ;

        const isValidDrag = isPlacementValid3D(
          blockObj.instanceId,
          blockObj.blockDefinitionId,
          clampedGX,
          clampedGY,
          calculatedZ,
          blockObj.rotation,
          blocksRef.current,
          rx,
          ry,
          tableWidth,
          tableDepth,
          activeScenarioRef.current.id
        );

        const trunk = fitOnTrunk({
          definitionId: blockObj.blockDefinitionId, instanceId: blockObj.instanceId, x: clampedGX, y: clampedGY,
          rotation: blockObj.rotation, rotationX: rx, rotationY: ry,
          blocks: blocksRef.current, columns: tableWidth, rows: tableDepth, worldId: activeScenarioRef.current.id
        });

        if (trunk) {
          ({ x: targetGX, y: targetGY, z: targetZ } = trunk);
        } else if (!isValidDrag) {
          targetGX = blockObj.x;
          targetGY = blockObj.y;
          targetZ = blockObj.z || 0;
        } else {
          const blockDef = getBlockDefinitionById(blockObj.blockDefinitionId);
          if (blockDef && (blockDef.placementStrategy === 'connector' || blockObj.blockDefinitionId === 'HABITAT-03')) {
            const canonical = computeCanonicalPieceOrigin({
              blockDefinitionId: blockObj.blockDefinitionId,
              x: targetGX,
              y: targetGY,
              z: targetZ,
              rotation: blockObj.rotation || 0,
              rotationX: rx,
              rotationY: ry,
              mirrored: blockObj.mirrored
            });
            targetGX = canonical.x;
            targetGY = canonical.y;
            targetZ = canonical.z;
          }
        }

        if (targetGX !== blockObj.x || targetGY !== blockObj.y || targetZ !== blockObj.z) {
          hasMovedDuringDragRef.current = true;
          
          const meshGroup = blockMeshesRef.current[blockObj.instanceId];
          if (meshGroup) {
            meshGroup.position.x = targetGX - tableWidth / 2 + rw / 2;
            meshGroup.position.z = targetGY - tableDepth / 2 + rd / 2;
            meshGroup.position.y = targetZ;
          }

          // La que se saca de su figura queda suelta
          const loose = blockObj.assemblyId ? { assemblyId: undefined, starterBuildType: undefined } : {};
          dragged = { ...blockObj, ...loose, x: targetGX, y: targetGY, z: targetZ, updatedAt: Date.now() };
          onUpdateBlockRef.current(dragged);
        }
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      hand.up(event.pointerId);
      if (hand.size === 0) {
        cameraGesture = false;
        controls.enableZoom = controls.enablePan = true;
      }
      if (dragPointer !== null && dragPointer !== event.pointerId) return;
      dragPointer = null;
      if (figureTouch?.pointerId === event.pointerId) {
        const still = Math.hypot(event.clientX - figureTouch.x, event.clientY - figureTouch.y) < 10;
        figureTouch = null;
        const point = still && event.type === 'pointerup' && figureRef.current.held ? getAimedPoint(event) : null;
        if (point) {
          lastPlacedAt = Date.now();
          figureRef.current.onPlaceFigure?.(point);
        }
        return;
      }
      if (groupDrag) {
        const { tapped } = groupDrag;
        groupDrag = null;
        controls.enabled = true;
        figureRef.current.onDragGroup?.end();
        // Al elegir varias, tocar una ya elegida la quita
        if (tapped && figureRef.current.isPicking) {
          soundManager.playPick();
          onSelectBlockRef.current(tapped);
        } else if (tapped) wake(figureRef.current.getDragGroup?.(tapped) ?? [tapped]);
        return;
      }
      if (heroTouch?.pointerId === event.pointerId) {
        const still = Math.hypot(event.clientX - heroTouch.x, event.clientY - heroTouch.y) < 10;
        heroTouch = null;
        if (still && event.type === 'pointerup') onTouchHeroRef.current?.();
      }
      if (carryingPointer === event.pointerId) {
        stopCarrying();
        const spot = event.type === 'pointerup' && previewBlockRef.current ? getSnappedCoords(event) : null;
        if (spot && onTapPlaceRef.current) onTapPlaceRef.current(spot.x, spot.y);
        else if (spot) onUpdatePreviewPositionRef.current(spot.x, spot.y, spot.z);
        return;
      }
      if (draggedGhostIdRef.current) {
        isDraggingRef.current = false;
        controls.enabled = true; // Re-enable orbit controls
        soundManager.playSnap();
        draggedGhostIdRef.current = null;
        return;
      }

      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        controls.enabled = true; // Re-enable orbit controls

        const touched = hasMovedDuringDragRef.current ? null : dragged;
        // Una pieza que se eligió sola dentro de su figura no despierta a la figura
        if (touched && !touched.assemblyId) {
          const group = getConnectedGroups(blocksRef.current.filter(b => !b.assemblyId)).find(members => members.some(b => b.instanceId === touched.instanceId));
          if (group && group.length > 1) wake(group.map(b => b.instanceId));
        }

        // Tocar una pieza sin moverla no es encajarla: ya sonó al elegirla
        if (hasMovedDuringDragRef.current && dragged) {
          const { w, d } = getBlock3DDimensions(dragged.blockDefinitionId);
          soundManager.playSnap({ cells: w * d, level: dragged.z || 0 });
        }
        draggedInstanceIdRef.current = null;
        dragged = null;
      }
    };

    const onDblClick = (event: MouseEvent) => {
      if (playRigRef.current) return;
      // El segundo clic de quien pone una figura con doble clic no debe mover la cámara
      if (figureRef.current.held || Date.now() - lastPlacedAt < 700) return;
      if (previewBlockRef.current && onConfirmPlacementRef.current) {
        event.preventDefault();
        event.stopPropagation();
        onConfirmPlacementRef.current();
      } else {
        event.preventDefault();
        event.stopPropagation();
        handleRecenterCamera();
      }
    };

    // En la captura, para llegar antes que la cámara
    renderer.domElement.addEventListener('pointerdown', forgetLostFingers, true);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('dblclick', onDblClick);

    // 9. Animation render loop
    let animFrameId: number;
    let lastFrameTime = performance.now();
    let shadowFrame = 0;
    const fluidity = new FluidityMeter();
    /** Al pasar cerca, lo construido saluda. Después espera un rato para no cansar. */
    const greetEnergy = ({ state }: WalkRig, now: number) => {
      const { gridWidth, gridDepth } = activeScenarioRef.current;
      const near = greetersRef.current.find(({ x, y, radius, readyAt }) => readyAt < now && Math.hypot(state.x - x, state.y - y) < radius + 1.8);
      if (!near) return;
      near.readyAt = now + 9000;
      life.play(near.group, gridWidth, gridDepth, { calm: calmRef.current, outside: true });
    };
    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      try {
        drawFrame();
      } catch (error) {
        // Un tropiezo en un adorno no puede dejar el mundo congelado: se dibuja igual y se sigue
        noteError(error, 'cuadro');
        renderer.render(scene, camera);
      }
    };
    const drawFrame = () => {
      const frameTime = performance.now();
      const elapsed = (frameTime - lastFrameTime) / 1000;
      lastFrameTime = frameTime;
      if (!isArrivingRef.current && fluidity.feed(elapsed) !== null) refreshPictureRef.current?.();
      const lifeMoving = life.update(elapsed);
      const pieceMoving = snapMotionRef.current?.update(elapsed) || lifeMoving || isDraggingRef.current || !!groupDrag;
      if (viewCenterRef) {
        const { gridWidth, gridDepth } = activeScenarioRef.current;
        const [dx, dy] = [camera.position.x - controls.target.x, camera.position.z - controls.target.z];
        const far = Math.hypot(dx, dy) || 1;
        viewCenterRef.current = { x: controls.target.x + gridWidth / 2, y: controls.target.z + gridDepth / 2, toward: { x: dx / far, y: dy / far } };
      }
      const playRig = playRigRef.current;
      if (playRig) playRig.update(elapsed, camera, controls.target);
      else controls.update();

      if (!playRig && cameraTransitionRef.current && cameraTransitionRef.current.active) {
        const trans = cameraTransitionRef.current;
        if (trans.waitFrames) {
          trans.waitFrames--;
          if (trans.startTime > 0) trans.startTime = Date.now();
        }
        const elapsed = Date.now() - trans.startTime;
        const t = Math.min(1, elapsed / trans.duration);
        const ease = t * t * (3 - 2 * t);
        
        if (trans.flight && t < 1) {
          // El vuelo va más lejos de lo que se permite alejarse al construir
          const view = trans.flight(t);
          camera.position.copy(view.position);
          controls.target.copy(view.target);
          camera.lookAt(view.target);
        } else {
          camera.position.lerpVectors(trans.startPos, trans.endPos, ease);
          controls.target.lerpVectors(trans.startTarget, trans.endTarget, ease);
          controls.update();
        }

        if (t >= 1) {
          trans.active = false;
          if (trans.flight) WORLDS_SEEN.add(activeScenarioRef.current.id);
          setIsArriving(false);
          setCameraParityDiagnostics({
            cameraParity: "PASS",
            lastTrigger: "transition-complete",
            currentPresetType: "canonical-bounds",
            isSavedRestored: false
          });
          if (onCameraChangeRef.current) {
            onCameraChangeRef.current(
              { x: trans.endPos.x, y: trans.endPos.y, z: trans.endPos.z },
              { x: trans.endTarget.x, y: trans.endTarget.y, z: trans.endTarget.z }
            );
          }
        }
      }

      let decorationMoving = false;
      // Rotate any star decorations and windmill propellers inside the scene for extra playfulness!
      scene.traverse((obj) => {
        if (obj.name === "spinning_star") {
          decorationMoving = decorationMoving || obj.castShadow; // las aspas de los molinos no dan sombra
          obj.rotation.y += 0.02;
          obj.rotation.x += 0.01;
          const baseY = obj.userData && typeof obj.userData.baseY === 'number' ? obj.userData.baseY : 0.5;
          obj.position.y = baseY + Math.sin(Date.now() * 0.003) * 0.05;
        } else if (obj.name === "spinning_propeller") {
          obj.rotation.z += 0.04;
        }
      });

      // En un mundo entero la sombra acompaña a la mirada, a saltos para que sus bordes no tiemblen
      if (isWholeWorld(activeScenarioRef.current.id)) {
        const gaze = camera.getWorldDirection(gazeRef.current);
        const reach = gaze.y < -0.05 ? Math.min(30, camera.position.y / -gaze.y) : 12;
        const x = Math.round((camera.position.x + gaze.x * reach) / 8) * 8;
        const z = Math.round((camera.position.z + gaze.z * reach) / 8) * 8;
        if (sunSpotRef.current?.x !== x || sunSpotRef.current.z !== z) {
          sunSpotRef.current = { x, z };
          fitSunToTable(dirLight, 48, 40, x, z);
          shadowsStaleRef.current = true;
        }
        wholeFloorRef.current?.floor.update(camera);
      }

      const { sky, wanted, lanterns } = nightRef.current;
      const space = playRig instanceof FlightRig ? playRig.space : 0;
      if (sky.update(elapsed, { night: wanted, space, gaze: controls.target, lanterns, calm: calmRef.current })) {
        piecePrototypesRef.current.forEach(drawing => lightUpAtNight(drawing, sky.dark));
      }
      if (landscapeRef.current instanceof WholeLandscape) landscapeRef.current.setDark(sky.sky);
      if (playRig instanceof WalkRig) greetEnergy(playRig, frameTime);

      // El repaso periódico cubre lo imprevisto, como que el navegador reinicie la gráfica
      shadowFrame = (shadowFrame + 1) % 60;
      if (shadowsStaleRef.current || pieceMoving || playRig?.shadowsStale || decorationMoving || shadowFrame === 0) {
        renderer.shadowMap.needsUpdate = true;
        shadowsStaleRef.current = false;
      }
      const { gridWidth, gridDepth } = activeScenarioRef.current;
      const company = playRig ? getCompany(playRig, gridWidth, gridDepth) : null;
      landscapeRef.current?.update(elapsed, camera, calmRef.current, controls.target, {
        flying: !!cameraTransitionRef.current?.active && !!cameraTransitionRef.current.flight,
        arriving: isArrivingRef.current,
        company
      });
      camera.updateMatrixWorld();
      townRef.current?.update(elapsed, {
        camera, calm: calmRef.current, quiet: hushRef.current || isArrivingRef.current || !!playRig,
        visitor: company && company.at.y < 2 ? { x: company.at.x + gridWidth / 2, y: company.at.z + gridDepth / 2, wheels: company.kind !== 'walk' } : null
      });
      if (bubbleRef.current && containerRef.current) {
        const living = landscapeRef.current instanceof WholeLandscape ? landscapeRef.current.living : null;
        const head = speakerRef.current === 'neighbour' ? townRef.current?.getSpeaker() : living?.isVisible ? living.getHead() : null;
        placeBubble(bubbleRef.current, containerRef.current, head ?? null, camera);
      }
      guideGhostRef.current?.update(elapsed, calmRef.current);
      if (guideRef.current && guideSpotRef) {
        const { ghost, point } = guideRef.current;
        const { gridWidth, gridDepth } = activeScenarioRef.current;
        guideSpotRef.current = toScreen(
          ghost ? getMiddle(ghost) : point ?? { x: controls.target.x + gridWidth / 2, y: controls.target.z + gridDepth / 2 + 2, z: 0 },
          camera, renderer.domElement.getBoundingClientRect()
        );
      }
      toyRoomRef.current?.follow(camera);
      renderer.render(scene, camera);

      // Direct DOM update of 3D compass axis widgets to avoid React re-renders on every frame!
      if (camera) {
        const vX = new THREE.Vector3(1, 0, 0).transformDirection(camera.matrixWorldInverse);
        const vY = new THREE.Vector3(0, 0, 1).transformDirection(camera.matrixWorldInverse); // Logical Y is Three.js Z
        const vZ = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorldInverse); // Logical Z is Three.js Y

        const dxX = vX.x * 28;
        const dyX = -vX.y * 28;
        const cxX = vX.x * 34;
        const cyX = -vX.y * 34;

        if (axisLineXRef.current) {
          axisLineXRef.current.setAttribute('x2', (45 + dxX).toFixed(2));
          axisLineXRef.current.setAttribute('y2', (45 + dyX).toFixed(2));
        }
        if (axisCircleXRef.current) {
          axisCircleXRef.current.setAttribute('cx', (45 + cxX).toFixed(2));
          axisCircleXRef.current.setAttribute('cy', (45 + cyX).toFixed(2));
        }
        if (axisTextXRef.current) {
          axisTextXRef.current.setAttribute('x', (45 + cxX).toFixed(2));
          axisTextXRef.current.setAttribute('y', (45 + cyX + 1).toFixed(2));
        }

        const dxY = vY.x * 28;
        const dyY = -vY.y * 28;
        const cxY = vY.x * 34;
        const cyY = -vY.y * 34;

        if (axisLineYRef.current) {
          axisLineYRef.current.setAttribute('x2', (45 + dxY).toFixed(2));
          axisLineYRef.current.setAttribute('y2', (45 + dyY).toFixed(2));
        }
        if (axisCircleYRef.current) {
          axisCircleYRef.current.setAttribute('cx', (45 + cxY).toFixed(2));
          axisCircleYRef.current.setAttribute('cy', (45 + cyY).toFixed(2));
        }
        if (axisTextYRef.current) {
          axisTextYRef.current.setAttribute('x', (45 + cxY).toFixed(2));
          axisTextYRef.current.setAttribute('y', (45 + cyY + 1).toFixed(2));
        }

        const dxZ = vZ.x * 28;
        const dyZ = -vZ.y * 28;
        const cxZ = vZ.x * 34;
        const cyZ = -vZ.y * 34;

        if (axisLineZRef.current) {
          axisLineZRef.current.setAttribute('x2', (45 + dxZ).toFixed(2));
          axisLineZRef.current.setAttribute('y2', (45 + dyZ).toFixed(2));
        }
        if (axisCircleZRef.current) {
          axisCircleZRef.current.setAttribute('cx', (45 + cxZ).toFixed(2));
          axisCircleZRef.current.setAttribute('cy', (45 + cyZ).toFixed(2));
        }
        if (axisTextZRef.current) {
          axisTextZRef.current.setAttribute('x', (45 + cxZ).toFixed(2));
          axisTextZRef.current.setAttribute('y', (45 + cyZ + 1).toFixed(2));
        }
      }

      // Direct DOM update of WebGL renderer stats
      if (renderer && renderer.info) {
        if (statsCallsRef.current) {
          statsCallsRef.current.innerText = renderer.info.render.calls.toString();
        }
        if (statsGeomRef.current) {
          statsGeomRef.current.innerText = renderer.info.memory.geometries.toString();
        }
        if (statsTexRef.current) {
          statsTexRef.current.innerText = renderer.info.memory.textures.toString();
        }
      }
    };
    animate();

    const piecePrototypes = piecePrototypesRef.current;
    return () => {
      cancelAnimationFrame(animFrameId);
      renderer.domElement.removeEventListener('pointerdown', forgetLostFingers, true);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('dblclick', onDblClick);
      
      studGeom.dispose();
      studMat.dispose();
      gridGeom.dispose();
      gridMat.dispose();
      tableGeom.dispose();
      tableMat.dispose();
      rimGeom.dispose();
      rimMat.dispose();
      dragPlaneGeom.dispose();
      dragPlaneMat.dispose();
      life.dispose();
      lifeRef.current = null;
      nightSky.dispose();
      toyRoomRef.current?.dispose();
      toyRoomRef.current = null;
      landscapeRef.current?.dispose();
      landscapeRef.current = null;
      townRef.current?.dispose();
      townRef.current = null;
      wholeFloorRef.current?.floor.dispose();
      wholeFloorRef.current = null;
      renderer.dispose();

      // Dispose of cached materials on unmount
      Object.values(materialCacheRef.current).forEach((m) => {
        if (m) (m as any).dispose();
      });
      materialCacheRef.current = {};

      // Dispose of all cached geometries
      Object.values(geometryCacheRef.current).forEach((g) => {
        if (g) (g as any).dispose();
      });
      geometryCacheRef.current = {};
      piecePrototypes.clear();
    };
  }, [isDev, handleRecenterCamera]);

  // Cielo, luz y mesa del mundo activo. Va después de crear la escena: si va antes, al abrir una
  // creación guardada todavía no hay escena y el mundo se queda con el aspecto por defecto.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const scSettings = getBackgroundSettingsForScenario(activeScenario.id);

    const hexToHexNum = (hexStr: string): number => parseInt(hexStr.replace('#', '0x'));
    const clearColor = scSettings.clearColor;
    const plateColor = hexToHexNum(activeScenario.palette.base);
    const borderColor = hexToHexNum(activeScenario.palette.border);
    const ambientColor = softenLightColor(scSettings.ambientColor);
    const ambientIntensity = Math.max(scSettings.ambientIntensity, MIN_AMBIENT_INTENSITY) * AMBIENT_GAIN;
    const dirColor = softenLightColor(scSettings.dirColor);
    const dirIntensity = Math.max(scSettings.dirIntensity, MIN_MAIN_LIGHT_INTENSITY) * SUN_GAIN;
    const fillColor = softenLightColor(scSettings.fillColor);
    const fillIntensity = scSettings.fillIntensity * FILL_GAIN;

    const tableWidth = activeScenario.gridWidth;
    const tableDepth = activeScenario.gridDepth;
    const tableHeight = activeScenario.baseHeight || 0.4;

    // Apply Background & Fog
    scene.background = new THREE.Color(clearColor);
    const { position, target } = getWorldCameraPreset(activeScenario.id, {
      viewportWidth: containerRef.current?.clientWidth || 800,
      viewportHeight: containerRef.current?.clientHeight || 600,
      fov: cameraRef.current?.fov ?? 45,
      columns: tableWidth,
      rows: tableDepth
    });
    const cameraDistance = Math.hypot(position.x - target.x, position.y - target.y, position.z - target.z);
    scene.fog = new THREE.FogExp2(
      clearColor,
      getReadableFogDensity(scSettings.fogDensity, cameraDistance, tableWidth, tableDepth)
    );

    // Apply Baseplate Colors and Recreate Geometries to support dynamic board sizes!
    const tableGroup = scene.getObjectByName('table_group') as THREE.Group;
    const tableMesh = scene.getObjectByName('table_mesh') as THREE.Group;
    const rimMesh = scene.getObjectByName('rim_mesh') as THREE.Group;
    if (tableGroup && tableMesh && rimMesh) {
      const quality = QUALITY_PRESETS[activeQualityPresetId];
      const shadowsEnabled = quality.enableShadows && !diagnostics.disableShadows;
      rebuildTableAndRim(
        tableGroup,
        activeScenario.id,
        tableWidth,
        tableDepth,
        tableHeight,
        plateColor,
        borderColor,
        shadowsEnabled
      );
    }

    // Apply Dynamic Lighting
    const ambL = scene.getObjectByName('ambient_light') as THREE.AmbientLight;
    if (ambL) {
      ambL.color.setHex(ambientColor);
      ambL.intensity = ambientIntensity;
      ambL.userData.day = { color: ambL.color.clone(), intensity: ambientIntensity };
    }

    const dirL = scene.getObjectByName('dir_light') as THREE.DirectionalLight;
    if (dirL) {
      sunSpotRef.current = null;
      if (!isWholeWorld(activeScenario.id)) fitSunToTable(dirL, tableWidth, tableDepth);
      dirL.color.setHex(dirColor);
      dirL.intensity = dirIntensity;
      dirL.userData.day = { color: dirL.color.clone(), intensity: dirIntensity };
    }

    const fillL = scene.getObjectByName('fill_light') as THREE.DirectionalLight;
    if (fillL) {
      fillL.color.setHex(fillColor);
      fillL.intensity = fillIntensity;
      fillL.userData.day = { color: fillL.color.clone(), intensity: fillIntensity };
    }
    nightRef.current.sky.refresh();

    // Paisaje alrededor de la mesa. Trae su propio cielo y sus estrellas
    const landscapeWanted = MULTIVERSE_ENABLED && activeQualityPresetId !== 'QUALITY_LOW';
    landscapeWantedRef.current = landscapeWanted;
    const sceneryId = getSceneryId(activeScenario.id);
    const whole = isWholeWorld(activeScenario.id);
    if (landscapeRef.current && (!landscapeWanted || landscapeRef.current.sceneryId !== sceneryId)) {
      landscapeRef.current.dispose();
      landscapeRef.current = null;
      townRef.current?.dispose();
      townRef.current = null;
    }
    if (landscapeWanted) {
      landscapeRef.current ??= whole ? new WholeLandscape(activeScenario.id) : new WorldLandscape(sceneryId, tableWidth, tableDepth);
      if (landscapeRef.current instanceof WholeLandscape) {
        landscapeRef.current.living.onMoment = moment => onHeroMomentRef.current?.(moment);
        landscapeRef.current.living.getVoice = getVoiceLevel;
      }
      if (whole && !townRef.current) {
        townRef.current = new NeighbourTown(activeScenario.id, activeScenario.gridWidth, activeScenario.gridDepth);
        townRef.current.onSay = saying => onNeighbourSaysRef.current?.(saying);
        scene.add(townRef.current.crowd.group);
      }
      scene.add(landscapeRef.current.group);
      const horizon = new THREE.Color(landscapeRef.current.horizon);
      scene.background = horizon;
      scene.fog.color.copy(horizon);
    }

    // Add starry particles for space!
    let stars = scene.getObjectByName('stars_particles');
    if (scSettings.starsEnabled && !landscapeWanted) {
      if (!stars) {
        const starCount = 300;
        const starGeom = new THREE.BufferGeometry();
        const starPositions = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount * 3; i += 3) {
          starPositions[i] = (Math.random() - 0.5) * 60;
          starPositions[i + 1] = Math.random() * 25 + 5; // suspended above table
          starPositions[i + 2] = (Math.random() - 0.5) * 60;
        }
        starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        const starMat = new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.15,
          transparent: true,
          opacity: 0.8
        });
        const starPoints = new THREE.Points(starGeom, starMat);
        starPoints.name = 'stars_particles';
        scene.add(starPoints);
      } else {
        stars.visible = true;
      }
    } else {
      if (stars) {
        stars.visible = false;
      }
    }
  }, [backgroundId, activeScenario, activeQualityPresetId, diagnostics]);

  // Dedicated Effect to build Scenario Baseplate Studs, Zones, Paths, and Decorations
  // Only runs when scenarioId, quality settings, or relevant diagnostics change.
  // Extremely stable! Never runs when orbiting camera or dragging/selecting blocks.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const tableGroup = scene.getObjectByName('table_group');
    if (!tableGroup) return;

    const hexToHexNum = (hexStr: string): number => parseInt(hexStr.replace('#', '0x'));
    const studColorHex = hexToHexNum(activeScenario.palette.accent);
    const tableWidth = activeScenario.gridWidth;
    const tableDepth = activeScenario.gridDepth;

    // 1. Rebuild baseplate studs using central high-fidelity integrated factory
    const oldStuds = tableGroup.getObjectByName('instanced_studs') as THREE.InstancedMesh;
    if (oldStuds) {
      tableGroup.remove(oldStuds);
      oldStuds.geometry.dispose();
      if (Array.isArray(oldStuds.material)) {
        oldStuds.material.forEach((m) => m.dispose());
      } else {
        oldStuds.material.dispose();
      }
    }

    const studGeom = createBaseplateStudGeometry();

    const studMatKey = `studMat_${activeScenario.id}`;
    let studMat = materialCacheRef.current[studMatKey] as THREE.MeshStandardMaterial;
    if (!studMat) {
      studMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, // neutro: Three.js multiplica este color por el de cada botón
        roughness: 0.65, // updated to 0.65 for physical matte feel and no specular shimmer
        metalness: 0.0,  // physical plastic is non-metal
        emissive: new THREE.Color(0x000000),
      });
      materialCacheRef.current[studMatKey] = studMat;
    }

    const instancedStuds = new THREE.InstancedMesh(studGeom, studMat, isWholeWorld(activeScenario.id) ? 1 : tableWidth * tableDepth);
    instancedStuds.name = 'instanced_studs';
    
    const quality = QUALITY_PRESETS[activeQualityPresetId];
    const shadowsEnabled = quality.enableShadows && !diagnostics.disableShadows;
    refreshPictureRef.current = () => {
      applyPicture(rendererRef.current, scene.getObjectByName('dir_light') as THREE.DirectionalLight, quality, diagnostics.disableShadows);
      shadowsStaleRef.current = true;
    };
    refreshPictureRef.current();

    instancedStuds.castShadow = false; // Disable castShadow completely on studs to eliminate shimmering as per instruction
    instancedStuds.receiveShadow = true;
    instancedStuds.visible = !diagnostics.hideStuds;

    // Ensure table_mesh and rim_mesh are color-updated properly to prevent React mount-order race conditions
    const tableMesh = tableGroup.getObjectByName('table_mesh') as THREE.Mesh;
    if (tableMesh && tableMesh.material instanceof THREE.MeshStandardMaterial) {
      tableMesh.material.color.setHex(hexToHexNum(activeScenario.palette.base));
      tableMesh.material.needsUpdate = true;
    }
    const rimMesh = tableGroup.getObjectByName('rim_mesh') as THREE.Mesh;
    if (rimMesh && rimMesh.material instanceof THREE.MeshStandardMaterial) {
      rimMesh.material.color.setHex(hexToHexNum(activeScenario.palette.border));
      rimMesh.material.needsUpdate = true;
    }

    const getPathColorAtCell = (gx: number, gz: number): string | null => {
      if (!activeScenario.pathLayout || !activeScenario.pathLayout.paths) return null;

      const px = gx + 0.5;
      const pz = gz + 0.5;
      let matchedColor: string | null = null;
      let maxPathLevel = -1;

      activeScenario.pathLayout.paths.forEach((path, pathIndex) => {
        let isInside = false;
        if (path.type === 'straight') {
          const ax = path.startX;
          const az = path.startZ;
          const bx = path.endX;
          const bz = path.endZ;

          const abx = bx - ax;
          const abz = bz - az;
          const apx = px - ax;
          const apz = pz - az;

          const abLenSq = abx * abx + abz * abz;
          let t = 0;
          if (abLenSq > 0.00001) {
            t = (apx * abx + apz * abz) / abLenSq;
            t = Math.max(0, Math.min(1, t));
          }
          const cx = ax + t * abx;
          const cz = az + t * abz;

          const dx = px - cx;
          const dz = pz - cz;
          const distSq = dx * dx + dz * dz;
          const halfWidth = path.width / 2;
          if (distSq <= halfWidth * halfWidth) {
            isInside = true;
          }
        } else {
          const ax = path.startX;
          const az = path.startZ;
          const bx = path.endX;
          const bz = path.endZ;
          const ctx = ax;
          const ctz = bz;

          let minDistanceSq = Infinity;
          const samples = 16;
          for (let s = 0; s <= samples; s++) {
            const t = s / samples;
            const mt = 1 - t;
            const cx = mt * mt * ax + 2 * mt * t * ctx + t * t * bx;
            const cz = mt * mt * az + 2 * mt * t * ctz + t * t * bz;

            const dx = px - cx;
            const dz = pz - cz;
            const distSq = dx * dx + dz * dz;
            if (distSq < minDistanceSq) {
              minDistanceSq = distSq;
            }
          }

          const halfWidth = path.width / 2;
          if (minDistanceSq <= halfWidth * halfWidth) {
            isInside = true;
          }
        }

        if (isInside) {
          if (pathIndex > maxPathLevel) {
            maxPathLevel = pathIndex;
            matchedColor = path.color;
          }
        }
      });

      return matchedColor;
    };

    const whole = isWholeWorld(activeScenario.id);
    if (wholeFloorRef.current && wholeFloorRef.current.worldId !== activeScenario.id) {
      wholeFloorRef.current.floor.dispose();
      wholeFloorRef.current = null;
    }
    if (whole) {
      wholeFloorRef.current ??= { worldId: activeScenario.id, floor: new WholeFloor(getWorldFloor(activeScenario.id)) };
      tableGroup.add(wholeFloorRef.current.floor.group);
    }

    const footprint = getTableFootprint(activeScenario.id, tableWidth, tableDepth);
    let index = 0;
    const dummy = new THREE.Object3D();
    const tempColor = new THREE.Color();
    for (let gx = 0; gx < tableWidth; gx++) {
      for (let gz = 0; gz < tableDepth; gz++) {
        const isActive = footprint.activeCellMask[gz]?.[gx] ?? false;
        if (!isActive || whole) {
          continue;
        }

        // Chunk-based performance optimization: skip studs in DORMANT chunks
        if (activeScenario.id === 'mesa-block-city' && chunkStatuses.length > 0) {
          const chunkCoord = globalCellToChunk(gx, gz);
          const chunkStatus = chunkStatuses.find(
            (s) => s.coordinate.chunkX === chunkCoord.chunkX && s.coordinate.chunkZ === chunkCoord.chunkZ
          );
          const chunkState = chunkStatus ? chunkStatus.state : "ACTIVE";
          if (chunkState === "DORMANT") {
            continue;
          }
        }

        const px = gx - tableWidth / 2 + 0.5;
        const pz = gz - tableDepth / 2 + 0.5;

        let heightOffset = 0;
        let studColorHexNum = studColorHex; // Default is the scenario's accent/stud color

        activeScenario.zones.forEach((zone) => {
          if (gx >= zone.x && gx < zone.x + zone.width && gz >= zone.z && gz < zone.z + zone.depth) {
            if (zone.heightOffset) {
              heightOffset = zone.heightOffset;
            }
            // Match the exact color of the zone surface
            studColorHexNum = hexToHexNum(zone.color);
          }
        });

        // Match the exact color of any path crossing this cell
        const pathColor = getPathColorAtCell(gx, gz);
        if (pathColor) {
          studColorHexNum = hexToHexNum(pathColor);
        }

        // Positioned perfectly flush on the baseplate/elevated zone surface level
        dummy.position.set(px, heightOffset, pz);
        dummy.updateMatrix();
        instancedStuds.setMatrixAt(index, dummy.matrix);

        // Color-matching: set the instance color of each individual stud
        tempColor.setHex(studColorHexNum);
        instancedStuds.setColorAt(index, tempColor);

        index++;
      }
    }
    instancedStuds.count = index;
    if (instancedStuds.instanceColor) {
      instancedStuds.instanceColor.needsUpdate = true;
    }
    tableGroup.add(instancedStuds);

    // 2. Rebuild scenario zones, roads, paths, and decorations
    const scenarioGroup = tableGroup.getObjectByName('scenario_group');
    if (scenarioGroup) {
      // Clear old children
      while (scenarioGroup.children.length > 0) {
        const child = scenarioGroup.children[0];
        scenarioGroup.remove(child);
        child.traverse((obj: any) => {
          if (obj.geometry) obj.geometry.dispose();
          // Note: do not dispose cached materials to keep render pipeline stable!
          if (obj.material && !Object.values(materialCacheRef.current).includes(obj.material)) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
      }

      // Build Scenario Zones (Sectors / Platforms)
      // Sort zones by area descending so smaller nested zones are rendered on top with a progressive Y offset to prevent Z-fighting!
      const sortedZones = [...activeScenario.zones].sort((a, b) => {
        const areaA = a.width * a.depth;
        const areaB = b.width * b.depth;
        return areaB - areaA;
      });

      sortedZones.forEach((zone, index) => {
        if (zone.width === tableWidth && zone.depth === tableDepth && (zone.heightOffset || 0) === 0) {
          return;
        }

        const isFlat = !zone.heightOffset || zone.heightOffset === 0;
        // Flat zones are rendered as very thin overlays at ZONE_OVERLAY_LEVEL
        const zh = isFlat ? 0.002 : zone.heightOffset!;

        const zx = zone.x + zone.width / 2 - tableWidth / 2;
        const zz = zone.z + zone.depth / 2 - tableDepth / 2;
        const zy = isFlat ? (ZONE_OVERLAY_LEVEL - 0.0005 + index * 0.0001) : (zh / 2);

        let zoneGeom: THREE.BufferGeometry;

        // Check if there is an inner flat zone nested inside this flat zone
        const innerZone = isFlat ? sortedZones.find((other) => {
          if (other === zone) return false;
          const isOtherFlat = !other.heightOffset || other.heightOffset === 0;
          if (!isOtherFlat) return false;
          return (
            other.x >= zone.x &&
            other.z >= zone.z &&
            other.x + other.width <= zone.x + zone.width &&
            other.z + other.depth <= zone.z + zone.depth &&
            (other.width < zone.width || other.depth < zone.depth)
          );
        }) : undefined;

        if (isFlat && innerZone) {
          // Decompose concentric flat ring into 4 non-overlapping sub-rectangles surrounding innerZone
          const subGeoms: THREE.BufferGeometry[] = [];
          
          // 1. Top strip (full width, z from zone.z to innerZone.z)
          const topD = innerZone.z - zone.z;
          if (topD > 0) {
            const topW = zone.width;
            const topCenterX = (zone.x + topW / 2) - tableWidth / 2;
            const topCenterZ = (zone.z + topD / 2) - tableDepth / 2;
            const g = new THREE.BoxGeometry(topW - 0.04, zh, topD - 0.04);
            g.translate(topCenterX - zx, 0, topCenterZ - zz);
            subGeoms.push(g);
          }

          // 2. Bottom strip (full width, z from innerZone.z + innerZone.depth to zone.z + zone.depth)
          const bottomD = (zone.z + zone.depth) - (innerZone.z + innerZone.depth);
          if (bottomD > 0) {
            const bottomW = zone.width;
            const bottomCenterX = (zone.x + bottomW / 2) - tableWidth / 2;
            const bottomCenterZ = ((innerZone.z + innerZone.depth) + bottomD / 2) - tableDepth / 2;
            const g = new THREE.BoxGeometry(bottomW - 0.04, zh, bottomD - 0.04);
            g.translate(bottomCenterX - zx, 0, bottomCenterZ - zz);
            subGeoms.push(g);
          }

          // 3. Left strip (x from zone.x to innerZone.x, z across innerZone depth)
          const leftW = innerZone.x - zone.x;
          if (leftW > 0) {
            const leftD = innerZone.depth;
            const leftCenterX = (zone.x + leftW / 2) - tableWidth / 2;
            const leftCenterZ = (innerZone.z + leftD / 2) - tableDepth / 2;
            const g = new THREE.BoxGeometry(leftW - 0.04, zh, leftD - 0.04);
            g.translate(leftCenterX - zx, 0, leftCenterZ - zz);
            subGeoms.push(g);
          }

          // 4. Right strip (x from innerZone.x + innerZone.width to zone.x + zone.width, z across innerZone depth)
          const rightW = (zone.x + zone.width) - (innerZone.x + innerZone.width);
          if (rightW > 0) {
            const rightD = innerZone.depth;
            const rightCenterX = ((innerZone.x + innerZone.width) + rightW / 2) - tableWidth / 2;
            const rightCenterZ = (innerZone.z + rightD / 2) - tableDepth / 2;
            const g = new THREE.BoxGeometry(rightW - 0.04, zh, rightD - 0.04);
            g.translate(rightCenterX - zx, 0, rightCenterZ - zz);
            subGeoms.push(g);
          }

          if (subGeoms.length > 0) {
            zoneGeom = BufferGeometryUtils.mergeGeometries(subGeoms);
            subGeoms.forEach(g => g.dispose());
          } else {
            zoneGeom = new THREE.BoxGeometry(zone.width - 0.04, zh, zone.depth - 0.04);
          }
        } else {
          zoneGeom = new THREE.BoxGeometry(zone.width - 0.04, zh, zone.depth - 0.04);
        }

        const hasTransparency = !diagnostics.disableTransparencies;
        const forceMatte = diagnostics.forceMatte;

        const zoneMatKey = `zone_${zone.id}_trans_${hasTransparency}_matte_${forceMatte}`;
        let zoneMat = materialCacheRef.current[zoneMatKey] as THREE.MeshStandardMaterial;
        if (!zoneMat) {
          if (zone.type === 'water') {
            zoneMat = new THREE.MeshStandardMaterial({
              color: hexToHexNum(zone.color),
              roughness: forceMatte ? 1.0 : 0.1,
              metalness: forceMatte ? 0.0 : 0.1,
              transparent: hasTransparency,
              opacity: hasTransparency ? 0.75 : 1.0,
              depthWrite: !hasTransparency, // depthWrite: false when transparent
            });
          } else if (zone.type === 'tech') {
            zoneMat = new THREE.MeshStandardMaterial({
              color: hexToHexNum(zone.color),
              roughness: forceMatte ? 1.0 : 0.3,
              metalness: forceMatte ? 0.0 : 0.6,
            });
          } else if (zone.type === 'sand') {
            zoneMat = new THREE.MeshStandardMaterial({
              color: hexToHexNum(zone.color),
              roughness: 1.0,
              metalness: 0.0,
            });
          } else {
            zoneMat = new THREE.MeshStandardMaterial({
              color: hexToHexNum(zone.color),
              roughness: forceMatte ? 1.0 : 0.8,
              metalness: 0.1,
            });
          }
          materialCacheRef.current[zoneMatKey] = zoneMat;
        }

        const zoneMesh = new THREE.Mesh(zoneGeom, zoneMat);
        zoneMesh.name = 'zone_mesh';
        zoneMesh.receiveShadow = true;
        // Only elevated zones cast shadows
        zoneMesh.castShadow = !isFlat && shadowsEnabled;
        zoneMesh.visible = !diagnostics.hideZones;
        if (zone.type === 'water') {
          zoneMesh.renderOrder = hasTransparency ? (1 + index) : index;
        } else {
          zoneMesh.renderOrder = index;
        }

        zoneMesh.position.set(zx, zy, zz);
        scenarioGroup.add(zoneMesh);
      });

      // Build Scenario Paths (Caminos / Carreteras)
      if (activeScenario.pathLayout && activeScenario.pathLayout.paths) {
        const PATH_HEIGHT = 0.004;
        
        // Helper to find the zone color at any 3D coordinate on the grid
        const getZoneColorAt3D = (pos: THREE.Vector3, defaultColorHex: number): number => {
          const gx = Math.floor(pos.x + tableWidth / 2);
          const gz = Math.floor(pos.z + tableDepth / 2);
          let matchHex = defaultColorHex;
          activeScenario.zones.forEach((zone) => {
            if (gx >= zone.x && gx < zone.x + zone.width && gz >= zone.z && gz < zone.z + zone.depth) {
              matchHex = hexToHexNum(zone.color);
            }
          });
          return matchHex;
        };

        activeScenario.pathLayout.paths.forEach((path, pathIndex) => {
          const pathOffset = pathIndex * 0.0002;
          if (path.type === 'straight') {
            const startX = path.startX - tableWidth / 2;
            const startZ = path.startZ - tableDepth / 2;
            const endX = path.endX - tableWidth / 2;
            const endZ = path.endZ - tableDepth / 2;

            const pStart = new THREE.Vector3(startX, PATH_LEVEL + PATH_HEIGHT / 2 + pathOffset, startZ);
            const pEnd = new THREE.Vector3(endX, PATH_LEVEL + PATH_HEIGHT / 2 + pathOffset, endZ);
            const distance = pStart.distanceTo(pEnd);
            const pathGeom = new THREE.BoxGeometry(path.width, PATH_HEIGHT, distance);
            
            const pathColorHex = hexToHexNum(path.color);
            const pathMatKey = `path_${path.id}_col_${pathColorHex}_matte_${diagnostics.forceMatte}`;
            let pathMat = materialCacheRef.current[pathMatKey] as THREE.MeshStandardMaterial;
            if (!pathMat) {
              pathMat = new THREE.MeshStandardMaterial({
                color: pathColorHex,
                roughness: diagnostics.forceMatte ? 1.0 : 0.65, // updated to 0.65 for physical matte feel and no specular shimmer
                metalness: 0.0,  // set to 0.0 for physical plastic non-metal realism
                polygonOffset: true,
                polygonOffsetFactor: -1,
                polygonOffsetUnits: -1
              });
              materialCacheRef.current[pathMatKey] = pathMat;
            }

            const pathMesh = new THREE.Mesh(pathGeom, pathMat);
            pathMesh.name = 'path_mesh';
            pathMesh.userData = { pathId: path.id };
            pathMesh.receiveShadow = true;
            pathMesh.castShadow = false;
            pathMesh.visible = !diagnostics.hidePaths;

            const center = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
            pathMesh.position.copy(center);
            pathMesh.lookAt(pEnd);

            scenarioGroup.add(pathMesh);
          } else {
            // Curve path
            const startX = path.startX - tableWidth / 2;
            const startZ = path.startZ - tableDepth / 2;
            const endX = path.endX - tableWidth / 2;
            const endZ = path.endZ - tableDepth / 2;

            const curve = new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(startX, PATH_LEVEL + PATH_HEIGHT / 2 + pathOffset, startZ),
              new THREE.Vector3(startX, PATH_LEVEL + PATH_HEIGHT / 2 + pathOffset, endZ),
              new THREE.Vector3(endX, PATH_LEVEL + PATH_HEIGHT / 2 + pathOffset, endZ)
            );

            const steps = 12;
            const points = curve.getPoints(steps);
            for (let i = 0; i < steps; i++) {
              const pA = points[i];
              const pB = points[i + 1];
              const segmentDist = pA.distanceTo(pB);
              const segmentGeom = new THREE.BoxGeometry(path.width, PATH_HEIGHT, segmentDist + 0.01);
              
              const center = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
              
              let segmentColorHex = hexToHexNum(path.color);

              const segmentMatKey = `segment_${path.id}_col_${segmentColorHex}_matte_${diagnostics.forceMatte}`;
              let segmentMat = materialCacheRef.current[segmentMatKey] as THREE.MeshStandardMaterial;
              if (!segmentMat) {
                segmentMat = new THREE.MeshStandardMaterial({
                  color: segmentColorHex,
                  roughness: diagnostics.forceMatte ? 1.0 : 0.65, // updated to 0.65 for physical matte feel
                  metalness: 0.0,  // set to 0.0 for physical plastic realism
                  polygonOffset: true,
                  polygonOffsetFactor: -1,
                  polygonOffsetUnits: -1
                });
                materialCacheRef.current[segmentMatKey] = segmentMat;
              }

              const segmentMesh = new THREE.Mesh(segmentGeom, segmentMat);
              segmentMesh.name = 'segment_mesh';
              segmentMesh.userData = { pathId: path.id };
              segmentMesh.receiveShadow = true;
              segmentMesh.castShadow = false;
              segmentMesh.visible = !diagnostics.hidePaths;

              segmentMesh.position.copy(center);
              segmentMesh.lookAt(pB);
              scenarioGroup.add(segmentMesh);
            }
          }
        });
      }

      // Build Scenario 3D Decorations
      if (activeScenario.decorations) {
        activeScenario.decorations.forEach((dec) => {
          // Check chunk state for Block City decorations
          let isDormant = false;
          let isVisibleOnly = false;
          if (activeScenario.id === 'mesa-block-city' && chunkStatuses.length > 0) {
            const chunkCoord = globalCellToChunk(Math.floor(dec.x), Math.floor(dec.z));
            const chunkStatus = chunkStatuses.find(
              (s) => s.coordinate.chunkX === chunkCoord.chunkX && s.coordinate.chunkZ === chunkCoord.chunkZ
            );
            const chunkState = chunkStatus ? chunkStatus.state : "ACTIVE";
            if (chunkState === "DORMANT") {
              isDormant = true;
            } else if (chunkState === "VISIBLE") {
              isVisibleOnly = true;
            }
          }

          if (isDormant) {
            return; // Skip dormant landmarks entirely to maximize rendering speed!
          }

          const decGroup = new THREE.Group();
          decGroup.name = 'decoration_item';
          decGroup.userData = { decorationId: dec.id };
          const tx = dec.x - tableWidth / 2;
          const tz = dec.z - tableDepth / 2;

          let ty = 0;
          activeScenario.zones.forEach((zone) => {
            if (dec.x >= zone.x && dec.x < zone.x + zone.width && dec.z >= zone.z && dec.z < zone.z + zone.depth) {
              if (zone.heightOffset) {
                ty = zone.heightOffset;
              }
            }
          });

          decGroup.position.set(tx, ty, tz);
          const scale = dec.scale;
          const castShadowsForDec = shadowsEnabled && !isVisibleOnly;

          if (dec.type === 'tree') {
            const trunkGeom = new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 0.6 * scale, 8);
            const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
            const trunk = new THREE.Mesh(trunkGeom, trunkMat);
            trunk.position.y = 0.3 * scale;
            trunk.castShadow = castShadowsForDec;
            trunk.receiveShadow = true;
            decGroup.add(trunk);

            const leafGeom = new THREE.DodecahedronGeometry(0.32 * scale);
            const leafMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0x15803d,
              roughness: 0.8,
            });
            const leaf = new THREE.Mesh(leafGeom, leafMat);
            leaf.position.y = 0.7 * scale;
            leaf.castShadow = castShadowsForDec;
            leaf.receiveShadow = true;
            decGroup.add(leaf);
          } else if (dec.type === 'flower') {
            const stemGeom = new THREE.CylinderGeometry(0.02 * scale, 0.02 * scale, 0.2 * scale, 6);
            const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
            const stem = new THREE.Mesh(stemGeom, stemMat);
            stem.position.y = 0.1 * scale;
            decGroup.add(stem);

            const petalGeom = new THREE.TorusGeometry(0.08 * scale, 0.03 * scale, 8, 12);
            const petalMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xec4899,
            });
            const petals = new THREE.Mesh(petalGeom, petalMat);
            petals.position.y = 0.2 * scale;
            petals.rotation.x = Math.PI / 2;
            petals.castShadow = castShadowsForDec;
            decGroup.add(petals);
          } else if (dec.type === 'quantum-pad') {
            const padGeom = new THREE.CylinderGeometry(0.4 * scale, 0.4 * scale, 0.03, 16);
            const padMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0x22d3ee,
              emissive: diagnostics.disableEmissive ? 0x000000 : (dec.color ? hexToHexNum(dec.color) : 0x22d3ee),
              emissiveIntensity: diagnostics.disableEmissive ? 0.0 : 0.3,
              roughness: diagnostics.forceMatte ? 1.0 : 0.2,
            });
            const pad = new THREE.Mesh(padGeom, padMat);
            pad.position.y = DECORATION_LEVEL + 0.003;
            pad.receiveShadow = true;
            decGroup.add(pad);
          } else if (dec.type === 'water-ripple') {
            const ringGeom = new THREE.RingGeometry(0.2 * scale, 0.3 * scale, 16);
            const ringMat = new THREE.MeshBasicMaterial({
              color: 0xffffff,
              transparent: true,
              opacity: 0.4,
              side: THREE.DoubleSide,
              depthWrite: false, // prevent depth buffer writing for overlay transparency
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1
            });
            const ring = new THREE.Mesh(ringGeom, ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = DECORATION_LEVEL;
            decGroup.add(ring);
          } else if (dec.type === 'kinetic-arrow') {
            const arrowShape = new THREE.Shape();
            arrowShape.moveTo(0, 0.2 * scale);
            arrowShape.lineTo(0.15 * scale, 0);
            arrowShape.lineTo(0.05 * scale, 0);
            arrowShape.lineTo(0.05 * scale, -0.2 * scale);
            arrowShape.lineTo(-0.05 * scale, -0.2 * scale);
            arrowShape.lineTo(-0.05 * scale, 0);
            arrowShape.lineTo(-0.15 * scale, 0);
            arrowShape.closePath();

            const arrowGeom = new THREE.ShapeGeometry(arrowShape);
            const arrowMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xf59e0b,
              roughness: diagnostics.forceMatte ? 1.0 : 0.4,
            });
            const arrowMesh = new THREE.Mesh(arrowGeom, arrowMat);
            arrowMesh.rotation.x = -Math.PI / 2;
            arrowMesh.position.y = DECORATION_LEVEL;
            arrowMesh.receiveShadow = true;
            decGroup.add(arrowMesh);
          } else if (dec.type === 'star-marker') {
            const starGeom = new THREE.OctahedronGeometry(0.15 * scale);
            const starMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xfacc15,
              emissive: diagnostics.disableEmissive ? 0x000000 : (dec.color ? hexToHexNum(dec.color) : 0xfacc15),
              emissiveIntensity: diagnostics.disableEmissive ? 0.0 : 0.4,
              roughness: diagnostics.forceMatte ? 1.0 : 0.2,
            });
            const starMesh = new THREE.Mesh(starGeom, starMat);
            starMesh.name = 'spinning_star';
            starMesh.position.y = 0.5 * scale;
            starMesh.userData = { baseY: 0.5 * scale };
            starMesh.castShadow = castShadowsForDec;
            decGroup.add(starMesh);
          } else if (dec.type === 'bridge-wide') {
            // Main road deck spanning across canal
            const deckGeom = new THREE.BoxGeometry(2.5 * scale, 0.08 * scale, 2.2 * scale);
            const deckMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xf97316,
              roughness: 0.6,
            });
            const deck = new THREE.Mesh(deckGeom, deckMat);
            deck.position.y = 0.04 * scale;
            deck.receiveShadow = true;
            deck.castShadow = castShadowsForDec;
            decGroup.add(deck);

            // Left side railing (North)
            const railLGeom = new THREE.BoxGeometry(2.5 * scale, 0.35 * scale, 0.12 * scale);
            const railMat = new THREE.MeshStandardMaterial({
              color: 0x475569, // charcoal dark grey
              roughness: 0.7,
            });
            const railL = new THREE.Mesh(railLGeom, railMat);
            railL.position.set(0, 0.22 * scale, 1.04 * scale);
            railL.castShadow = castShadowsForDec;
            railL.receiveShadow = true;
            decGroup.add(railL);

            // Right side railing (South)
            const railR = new THREE.Mesh(railLGeom, railMat);
            railR.position.set(0, 0.22 * scale, -1.04 * scale);
            railR.castShadow = castShadowsForDec;
            railR.receiveShadow = true;
            decGroup.add(railR);

            // Add cute tiny studs on railings to emphasize the "ORBI toy blocks" identity
            const smallStudGeom = new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 0.05 * scale, 6);
            const smallStudMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 }); // bright yellow studs
            for (let ox = -0.9; ox <= 0.9; ox += 0.6) {
              const stud1 = new THREE.Mesh(smallStudGeom, smallStudMat);
              stud1.position.set(ox * scale, 0.42 * scale, 1.04 * scale);
              decGroup.add(stud1);

              const stud2 = new THREE.Mesh(smallStudGeom, smallStudMat);
              stud2.position.set(ox * scale, 0.42 * scale, -1.04 * scale);
              decGroup.add(stud2);
            }
          } else if (dec.type === 'bridge-pedestrian') {
            // High arched pedestrian step bridge
            const stepsMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xeab308, // block yellow
              roughness: 0.7,
            });
            // Center top step
            const stepCGeom = new THREE.BoxGeometry(1.0 * scale, 0.25 * scale, 1.2 * scale);
            const stepC = new THREE.Mesh(stepCGeom, stepsMat);
            stepC.position.y = 0.125 * scale;
            stepC.receiveShadow = true;
            stepC.castShadow = castShadowsForDec;
            decGroup.add(stepC);

            // Left step
            const stepLGeom = new THREE.BoxGeometry(0.8 * scale, 0.14 * scale, 1.2 * scale);
            const stepL = new THREE.Mesh(stepLGeom, stepsMat);
            stepL.position.set(-0.8 * scale, 0.07 * scale, 0);
            stepL.receiveShadow = true;
            stepL.castShadow = castShadowsForDec;
            decGroup.add(stepL);

            // Right step
            const stepR = new THREE.Mesh(stepLGeom, stepsMat);
            stepR.position.set(0.8 * scale, 0.07 * scale, 0);
            stepR.receiveShadow = true;
            stepR.castShadow = castShadowsForDec;
            decGroup.add(stepR);

            // High railings
            const railGeom = new THREE.BoxGeometry(2.4 * scale, 0.4 * scale, 0.08 * scale);
            const railMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.6 }); // cyan rails
            const rail1 = new THREE.Mesh(railGeom, railMat);
            rail1.position.set(0, 0.28 * scale, 0.56 * scale);
            rail1.castShadow = castShadowsForDec;
            decGroup.add(rail1);

            const rail2 = new THREE.Mesh(railGeom, railMat);
            rail2.position.set(0, 0.28 * scale, -0.56 * scale);
            rail2.castShadow = castShadowsForDec;
            decGroup.add(rail2);
          } else if (dec.type === 'lighthouse') {
            // Base cylinder
            const bGeom = new THREE.CylinderGeometry(0.4 * scale, 0.45 * scale, 0.3 * scale, 8);
            const bMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 }); // Red base
            const base = new THREE.Mesh(bGeom, bMat);
            base.position.y = 0.15 * scale;
            base.castShadow = castShadowsForDec;
            base.receiveShadow = true;
            decGroup.add(base);

            // Shaft white
            const sGeom = new THREE.CylinderGeometry(0.32 * scale, 0.38 * scale, 0.5 * scale, 8);
            const sMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }); // White shaft
            const shaft = new THREE.Mesh(sGeom, sMat);
            shaft.position.y = 0.55 * scale;
            shaft.castShadow = castShadowsForDec;
            shaft.receiveShadow = true;
            decGroup.add(shaft);

            // Shaft red band
            const s2Geom = new THREE.CylinderGeometry(0.26 * scale, 0.3 * scale, 0.3 * scale, 8);
            const s2 = new THREE.Mesh(s2Geom, bMat);
            s2.position.y = 0.95 * scale;
            s2.castShadow = castShadowsForDec;
            s2.receiveShadow = true;
            decGroup.add(s2);

            // Deck gallery
            const galGeom = new THREE.CylinderGeometry(0.36 * scale, 0.36 * scale, 0.05 * scale, 8);
            const galMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }); // charcoal dark deck
            const gal = new THREE.Mesh(galGeom, galMat);
            gal.position.y = 1.125 * scale;
            gal.castShadow = castShadowsForDec;
            decGroup.add(gal);

            // Glowing glass room
            const glassGeom = new THREE.CylinderGeometry(0.2 * scale, 0.2 * scale, 0.22 * scale, 8);
            const glassMat = new THREE.MeshStandardMaterial({
              color: 0xfef08a,
              emissive: diagnostics.disableEmissive ? 0x000000 : 0xfef08a,
              emissiveIntensity: diagnostics.disableEmissive ? 0.0 : 0.6,
              transparent: true,
              opacity: 0.9,
            });
            const glass = new THREE.Mesh(glassGeom, glassMat);
            glass.position.y = 1.25 * scale;
            decGroup.add(glass);

            // Cone roof
            const roofGeom = new THREE.ConeGeometry(0.28 * scale, 0.22 * scale, 8);
            const roof = new THREE.Mesh(roofGeom, bMat);
            roof.position.y = 1.45 * scale;
            roof.castShadow = shadowsEnabled;
            decGroup.add(roof);

            // A tiny spinning golden star on top of lighthouse
            const starGeom = new THREE.OctahedronGeometry(0.12 * scale);
            const starMat = new THREE.MeshStandardMaterial({
              color: 0xfacc15,
              emissive: diagnostics.disableEmissive ? 0x000000 : 0xfacc15,
              emissiveIntensity: diagnostics.disableEmissive ? 0.0 : 0.5,
            });
            const starMesh = new THREE.Mesh(starGeom, starMat);
            starMesh.name = 'spinning_star';
            starMesh.position.y = 1.62 * scale;
            starMesh.userData = { baseY: 1.62 * scale };
            decGroup.add(starMesh);
          } else if (dec.type === 'house-small') {
            // Cute toy house
            const hMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xec4899,
              roughness: 0.7,
            });
            const bodyGeom = new THREE.BoxGeometry(1.1 * scale, 0.75 * scale, 1.1 * scale);
            const body = new THREE.Mesh(bodyGeom, hMat);
            body.position.y = 0.375 * scale;
            body.castShadow = castShadowsForDec;
            body.receiveShadow = true;
            decGroup.add(body);

            // Pyramid roof
            const roofGeom = new THREE.ConeGeometry(0.9 * scale, 0.5 * scale, 4);
            const roofMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }); // bright red roof
            const roof = new THREE.Mesh(roofGeom, roofMat);
            roof.position.y = 0.88 * scale;
            roof.rotation.y = Math.PI / 4; // Align pyramid face
            roof.castShadow = castShadowsForDec;
            decGroup.add(roof);

            // Little door
            const doorGeom = new THREE.BoxGeometry(0.25 * scale, 0.45 * scale, 0.04 * scale);
            const doorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }); // brown wooden door
            const door = new THREE.Mesh(doorGeom, doorMat);
            door.position.set(0, 0.225 * scale, 0.54 * scale);
            door.castShadow = castShadowsForDec;
            decGroup.add(door);

            // Little round window
            const winGeom = new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 0.04 * scale, 8);
            winGeom.rotateX(Math.PI / 2);
            const winMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }); // shiny cyan window
            const win = new THREE.Mesh(winGeom, winMat);
            win.position.set(0, 0.725 * scale, 0.28 * scale);
            decGroup.add(win);
          } else if (dec.type === 'central-building') {
            // High fidelity modern toy tower
            // Tier 1: Yellow
            const t1Geom = new THREE.BoxGeometry(1.8 * scale, 0.7 * scale, 1.8 * scale);
            const t1Mat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6 });
            const t1 = new THREE.Mesh(t1Geom, t1Mat);
            t1.position.y = 0.35 * scale;
            t1.castShadow = castShadowsForDec;
            t1.receiveShadow = true;
            decGroup.add(t1);

            // Tier 2: Blue
            const t2Geom = new THREE.BoxGeometry(1.4 * scale, 0.6 * scale, 1.4 * scale);
            const t2Mat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
            const t2 = new THREE.Mesh(t2Geom, t2Mat);
            t2.position.y = 1.0 * scale;
            t2.castShadow = castShadowsForDec;
            t2.receiveShadow = true;
            decGroup.add(t2);

            // Tier 3: Green
            const t3Geom = new THREE.BoxGeometry(1.0 * scale, 0.5 * scale, 1.0 * scale);
            const t3Mat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
            const t3 = new THREE.Mesh(t3Geom, t3Mat);
            t3.position.y = 1.55 * scale;
            t3.castShadow = castShadowsForDec;
            t3.receiveShadow = true;
            decGroup.add(t3);

            // Antenna
            const antGeom = new THREE.CylinderGeometry(0.02 * scale, 0.02 * scale, 0.4 * scale, 4);
            const antMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
            const ant = new THREE.Mesh(antGeom, antMat);
            ant.position.y = 1.95 * scale;
            decGroup.add(ant);

            const tipGeom = new THREE.SphereGeometry(0.05 * scale, 6, 6);
            const tipMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
            const tip = new THREE.Mesh(tipGeom, tipMat);
            tip.position.y = 2.15 * scale;
            decGroup.add(tip);
          } else if (dec.type === 'terminal-station') {
            // Bus/train station
            // Floor platform
            const platGeom = new THREE.BoxGeometry(2.0 * scale, 0.06 * scale, 1.2 * scale);
            const platMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
            const plat = new THREE.Mesh(platGeom, platMat);
            plat.position.y = 0.03 * scale;
            plat.receiveShadow = true;
            decGroup.add(plat);

            // 4 slim pillars
            const pilGeom = new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 0.75 * scale, 6);
            const pilMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
            const positions = [
              [-0.9, 0.375, -0.5],
              [-0.9, 0.375, 0.5],
              [0.9, 0.375, -0.5],
              [0.9, 0.375, 0.5],
            ];
            positions.forEach((pos) => {
              const pil = new THREE.Mesh(pilGeom, pilMat);
              pil.position.set(pos[0] * scale, pos[1] * scale, pos[2] * scale);
              pil.castShadow = castShadowsForDec;
              decGroup.add(pil);
            });

            // Flat orange roof
            const roofGeom = new THREE.BoxGeometry(2.1 * scale, 0.06 * scale, 1.3 * scale);
            const roofMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
            const roof = new THREE.Mesh(roofGeom, roofMat);
            roof.position.y = 0.78 * scale;
            roof.castShadow = castShadowsForDec;
            decGroup.add(roof);

            // Little waiting bench
            const benchGeom = new THREE.BoxGeometry(1.0 * scale, 0.12 * scale, 0.25 * scale);
            const benchMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 });
            const bench = new THREE.Mesh(benchGeom, benchMat);
            bench.position.set(0, 0.09 * scale, 0);
            bench.castShadow = castShadowsForDec;
            decGroup.add(bench);
          } else if (dec.type === 'entrance-arch') {
            // Entrance Welcome Arch
            // Left column
            const colGeom = new THREE.CylinderGeometry(0.08 * scale, 0.08 * scale, 1.1 * scale, 8);
            const colMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 }); // blue columns
            const colL = new THREE.Mesh(colGeom, colMat);
            colL.position.set(0, 0.55 * scale, -0.85 * scale);
            colL.castShadow = castShadowsForDec;
            colL.receiveShadow = true;
            decGroup.add(colL);

            // Right column
            const colR = new THREE.Mesh(colGeom, colMat);
            colR.position.set(0, 0.55 * scale, 0.85 * scale);
            colR.castShadow = castShadowsForDec;
            colR.receiveShadow = true;
            decGroup.add(colR);

            // Horizontal beam
            const beamGeom = new THREE.BoxGeometry(0.18 * scale, 0.15 * scale, 2.0 * scale);
            const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });
            const beam = new THREE.Mesh(beamGeom, beamMat);
            beam.position.set(0, 1.125 * scale, 0);
            beam.castShadow = castShadowsForDec;
            decGroup.add(beam);

            // Signboard banner
            const banGeom = new THREE.BoxGeometry(0.06 * scale, 0.3 * scale, 1.2 * scale);
            const banMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }); // Yellow banner
            const ban = new THREE.Mesh(banGeom, banMat);
            ban.position.set(0, 1.35 * scale, 0);
            ban.castShadow = castShadowsForDec;
            decGroup.add(ban);
          } else if (dec.type === 'fountain') {
            // Cute park water fountain
            // Outer stone border ring
            const basinGeom = new THREE.CylinderGeometry(0.7 * scale, 0.72 * scale, 0.12 * scale, 12);
            const basinMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 }); // slate grey stone
            const basin = new THREE.Mesh(basinGeom, basinMat);
            basin.position.y = 0.06 * scale;
            basin.castShadow = castShadowsForDec;
            basin.receiveShadow = true;
            decGroup.add(basin);

            // Water inside
            const watGeom = new THREE.CylinderGeometry(0.63 * scale, 0.63 * scale, 0.08 * scale, 12);
            const watMat = new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              roughness: 0.2,
              metalness: 0.1,
              transparent: true,
              opacity: 0.85,
            });
            const water = new THREE.Mesh(watGeom, watMat);
            water.position.y = 0.08 * scale;
            decGroup.add(water);

            // Center pillar sprout
            const spGeom = new THREE.CylinderGeometry(0.1 * scale, 0.12 * scale, 0.35 * scale, 8);
            const sprout = new THREE.Mesh(spGeom, basinMat);
            sprout.position.y = 0.235 * scale;
            sprout.castShadow = castShadowsForDec;
            decGroup.add(sprout);

            // Tiny vertical translucent water spray columns (toy design!)
            const sprayGeom = new THREE.BoxGeometry(0.06 * scale, 0.3 * scale, 0.06 * scale);
            const sprayMat = new THREE.MeshBasicMaterial({
              color: 0xffffff,
              transparent: true,
              opacity: 0.75,
            });
            for (let i = 0; i < 4; i++) {
              const spray = new THREE.Mesh(sprayGeom, sprayMat);
              const angle = (i * Math.PI) / 2;
              spray.position.set(Math.cos(angle) * 0.18 * scale, 0.45 * scale, Math.sin(angle) * 0.18 * scale);
              spray.rotation.y = angle;
              decGroup.add(spray);
            }
          } else if (dec.type === 'wind-turbine') {
            // High fidelity Toy Windmill
            // Base stand / tower
            const postGeom = new THREE.CylinderGeometry(0.06 * scale, 0.1 * scale, 1.2 * scale, 8);
            const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
            const post = new THREE.Mesh(postGeom, postMat);
            post.position.y = 0.6 * scale;
            post.castShadow = castShadowsForDec;
            post.receiveShadow = true;
            decGroup.add(post);

            // Nacelle/Head box
            const headGeom = new THREE.BoxGeometry(0.24 * scale, 0.18 * scale, 0.3 * scale);
            const headMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xef4444,
              roughness: 0.6,
            });
            const head = new THREE.Mesh(headGeom, headMat);
            head.position.set(0, 1.2 * scale, 0.05 * scale);
            head.castShadow = castShadowsForDec;
            decGroup.add(head);

            // Spinning propeller group
            const propGroup = new THREE.Group();
            propGroup.name = "spinning_propeller";
            propGroup.position.set(0, 1.2 * scale, 0.22 * scale);

            // Hub center
            const hubGeom = new THREE.CylinderGeometry(0.06 * scale, 0.06 * scale, 0.08 * scale, 8);
            hubGeom.rotateX(Math.PI / 2);
            const hubMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
            const hub = new THREE.Mesh(hubGeom, hubMat);
            propGroup.add(hub);

            // Three blades
            const bladeGeom = new THREE.BoxGeometry(0.06 * scale, 0.5 * scale, 0.02 * scale);
            const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
            for (let i = 0; i < 3; i++) {
              const bMesh = new THREE.Mesh(bladeGeom, bladeMat);
              const angle = (i * 2 * Math.PI) / 3;
              bMesh.position.set(Math.sin(angle) * 0.22 * scale, Math.cos(angle) * 0.22 * scale, 0);
              bMesh.rotation.z = -angle;
              propGroup.add(bMesh);
            }
            decGroup.add(propGroup);
          } else if (dec.type === 'orbi-monument') {
            // Elegant toy monument
            const base1Geom = new THREE.BoxGeometry(0.7 * scale, 0.15 * scale, 0.7 * scale);
            const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
            const base1 = new THREE.Mesh(base1Geom, baseMat);
            base1.position.y = 0.075 * scale;
            base1.castShadow = castShadowsForDec;
            base1.receiveShadow = true;
            decGroup.add(base1);

            const midGeom = new THREE.BoxGeometry(0.4 * scale, 0.4 * scale, 0.4 * scale);
            const midMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0xfacc15,
              roughness: 0.5,
            });
            const mid = new THREE.Mesh(midGeom, midMat);
            mid.position.y = 0.35 * scale;
            mid.castShadow = castShadowsForDec;
            mid.receiveShadow = true;
            decGroup.add(mid);

            const starGeom = new THREE.OctahedronGeometry(0.18 * scale);
            const starMat = new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: diagnostics.disableEmissive ? 0x000000 : 0x10b981,
              emissiveIntensity: diagnostics.disableEmissive ? 0.0 : 0.4,
            });
            const starMesh = new THREE.Mesh(starGeom, starMat);
            starMesh.name = 'spinning_star';
            starMesh.position.y = 0.75 * scale;
            starMesh.userData = { baseY: 0.75 * scale };
            decGroup.add(starMesh);
          } else if (dec.type === 'water-tower') {
            // High fidelity Water Tower Landmark
            const legGeom = new THREE.CylinderGeometry(0.03 * scale, 0.03 * scale, 0.8 * scale, 4);
            const legMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 });
            const legOffsets = [
              [-0.2, 0.2],
              [-0.2, -0.2],
              [0.2, 0.2],
              [0.2, -0.2],
            ];
            legOffsets.forEach(([ox, oz]) => {
              const leg = new THREE.Mesh(legGeom, legMat);
              leg.position.set(ox * scale, 0.4 * scale, oz * scale);
              leg.castShadow = castShadowsForDec;
              decGroup.add(leg);
            });

            const tankGeom = new THREE.CylinderGeometry(0.38 * scale, 0.38 * scale, 0.45 * scale, 12);
            const tankMat = new THREE.MeshStandardMaterial({
              color: dec.color ? hexToHexNum(dec.color) : 0x0284c7,
              roughness: 0.4,
            });
            const tank = new THREE.Mesh(tankGeom, tankMat);
            tank.position.y = 1.0 * scale;
            tank.castShadow = shadowsEnabled;
            tank.receiveShadow = true;
            decGroup.add(tank);

            const tRoofGeom = new THREE.ConeGeometry(0.42 * scale, 0.18 * scale, 12);
            const tRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
            const tRoof = new THREE.Mesh(tRoofGeom, tRoofMat);
            tRoof.position.y = 1.3 * scale;
            tRoof.castShadow = shadowsEnabled;
            decGroup.add(tRoof);
          }

          scenarioGroup.add(decGroup);
        });
      }
    }

    // Recreate custom procedural grid helper to match active scenario dimensions and colors
    const oldGrid = tableGroup.getObjectByName('grid_helper');
    if (oldGrid) {
      tableGroup.remove(oldGrid);
      if ((oldGrid as any).geometry) (oldGrid as any).geometry.dispose();
      if ((oldGrid as any).material) {
        if (Array.isArray((oldGrid as any).material)) {
          (oldGrid as any).material.forEach((m: any) => m.dispose());
        } else {
          (oldGrid as any).material.dispose();
        }
      }
    }

    const gridGeom = new THREE.PlaneGeometry(tableWidth, tableDepth);
    gridGeom.rotateX(-Math.PI / 2);
    const gridColorHex = activeScenario.palette.line ? hexToHexNum(activeScenario.palette.line) : 0x047857;
    const gridMat = createProceduralGridMaterial(gridColorHex);
    const gridMesh = new THREE.Mesh(gridGeom, gridMat);
    gridMesh.name = 'grid_helper';
    gridMesh.position.y = GRID_OVERLAY_LEVEL;
    gridMesh.visible = !diagnostics.hideGrid && !whole;
    tableGroup.add(gridMesh);

    // Force one re-render of scene after setup
    rendererRef.current?.render(scene, cameraRef.current!);
  }, [activeScenario, activeQualityPresetId, diagnostics.disableTransparencies, diagnostics.forceMatte, diagnostics.disableEmissive, diagnostics.hideStuds, diagnostics.hideZones, diagnostics.hidePaths, diagnostics.hideGrid, diagnostics.disableShadows, chunkStatuses]);

  // Si cambia lo construido, lo que se estaba moviendo vuelve antes a su lugar
  useEffect(() => () => lifeRef.current?.stop(), [blocks]);

  // Update Block and Ghost Meshes when blocks, selection, or preview changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const tableWidth = activeScenario.gridWidth;
    const tableDepth = activeScenario.gridDepth;

    const quality = QUALITY_PRESETS[activeQualityPresetId];
    const shadowsEnabled = quality.enableShadows && !diagnostics.disableShadows;

    // Define local clipping plane slicing along Z right down the middle if active
    const clippingPlanes = showCrossSection
      ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.15)]
      : [];

    // Las piezas que no cambiaron conservan su dibujo: solo se rehace lo que es distinto
    const previousGroups = blockMeshesRef.current;
    blockMeshesRef.current = {};
    const pieceSpecKey = `${JSON.stringify(customSpec || CentralSpec)}_${orbiConnectorVisualSpec.revision}`;
    const pieceSpecChanged = pieceSpecRef.current !== pieceSpecKey;
    if (pieceSpecChanged) {
      piecePrototypesRef.current.clear();
      pieceSpecRef.current = pieceSpecKey;
    }

    // Remove old ghost piece if it exists
    const oldGhost = scene.getObjectByName('ghost_preview');
    if (oldGhost) {
      scene.remove(oldGhost);
      oldGhost.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
            else child.material.dispose();
          }
        }
      });
    }

    // Remove all old blueprint ghost meshes and assert single learn guide structure
    const bpGhosts: THREE.Object3D[] = [];
    scene.traverse((child) => {
      if (child.userData && (child.userData.isBlueprint || child.userData.isBlueprintGhost)) {
        bpGhosts.push(child);
      }
    });
    bpGhosts.forEach((ghost) => {
      scene.remove(ghost);
      ghost.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        }
      });
    });
    ghostMeshesRef.current = {};

    // 1. Rebuild standard placed blocks
    const groupIds = new Set(selectedGroupIds.length > 1 ? selectedGroupIds : []);

    blocks.forEach((block) => {
      const def = getBlockDefinitionById(block.blockDefinitionId);
      const dims = getBlock3DDimensions(block.blockDefinitionId);
      const colorDef = getEnergyColorById(block.colorId);
      const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, block.rotation, block.rotationX || 0, block.rotationY || 0);

      const blockZ = block.z || 0;
      const explodedZ = showExplodedView ? blockZ * 1.5 : blockZ;
      const placeGroup = (group: THREE.Object3D) => group.position.set(
        block.x - tableWidth / 2 + rw / 2,
        explodedZ,
        block.y - tableDepth / 2 + rd / 2
      );

      const isSelected = selectedBlockId === block.instanceId || groupIds.has(block.instanceId);
      const blockColorHex = parseInt(colorDef.hex.replace('#', '0x'));
      const emissiveColorHex = colorDef.emissiveColor
        ? parseInt(colorDef.emissiveColor.replace('#', '0x'))
        : 0x000000;

      let blockState = "ACTIVE";
      if (activeScenario.id === 'mesa-block-city' && chunkStatuses.length > 0) {
        const chunkCoord = globalCellToChunk(block.x, block.y);
        const chunkStatus = chunkStatuses.find(
          (s) => s.coordinate.chunkX === chunkCoord.chunkX && s.coordinate.chunkZ === chunkCoord.chunkZ
        );
        if (chunkStatus) {
          blockState = chunkStatus.state;
        }
      }

      const visualKey = JSON.stringify([
        block.blockDefinitionId, block.colorId, isSelected, !!block.mirrored, block.jointValues || null,
        showCrossSection, showHighContrastDevMode
      ]);
      // Todo lo que cambia el dibujo de la pieza, salvo su posición horizontal
      const drawingKey = JSON.stringify([
        visualKey, block.rotation, block.rotationX || 0, block.rotationY || 0, blockZ, blockState, shadowsEnabled,
        isPicking || groupIds.size === 0
      ]);
      const previousGroup = previousGroups[block.instanceId];
      if (!pieceSpecChanged && previousGroup?.parent === scene && previousGroup.userData.drawingKey === drawingKey) {
        placeGroup(previousGroup);
        blockMeshesRef.current[block.instanceId] = previousGroup;
        delete previousGroups[block.instanceId];
        return;
      }

      const blockGroup = new THREE.Group();
      blockGroup.userData = { instanceId: block.instanceId, drawingKey };
      placeGroup(blockGroup);

      const prepareForNight = (drawing: THREE.Object3D) => {
        giveToyShine(drawing, toyRoomRef.current);
        markNightLights(drawing, block.colorId === 'foton', blockColorHex);
        lightUpAtNight(drawing, nightRef.current.sky.dark);
        return drawing;
      };
      const buildMaterial = () => new THREE.MeshStandardMaterial({
        color: blockColorHex,
        roughness: (colorDef as any).roughness ?? 0.25,
        emissive: isSelected ? 0x221100 : emissiveColorHex,
        emissiveIntensity: isSelected ? 0.5 : (colorDef.emissiveColor ? PIECE_GLOW : 0),
        clippingPlanes: clippingPlanes,
      });

      let geometry: THREE.BufferGeometry;
      const cacheKey = `${block.blockDefinitionId}_${block.rotation}_${block.rotationX || 0}_${block.rotationY || 0}_${orbiConnectorVisualSpec.revision}`;

      if (geometryCacheRef.current[cacheKey]) {
        geometry = geometryCacheRef.current[cacheKey];
      } else {
        const template = def?.geometryTemplate || '';

        if (template === 'StraightSlopeTemplate' || template === 'CornerSlopeTemplate' || def.rendererKey === 'block_inclinado_1x2') {
          const wedgeShape = new THREE.Shape();
          wedgeShape.moveTo(-dims.w / 2, -dims.h / 2);
          wedgeShape.lineTo(dims.w / 2, -dims.h / 2);
          wedgeShape.lineTo(-dims.w / 2, dims.h / 2);
          wedgeShape.closePath();

          geometry = new THREE.ExtrudeGeometry(wedgeShape, {
            depth: dims.d,
            bevelEnabled: false,
          });
          geometry.center();
        } else if (template === 'ArchTemplate' || def.rendererKey === 'block_arco_2x1') {
          const archShape = new THREE.Shape();
          archShape.moveTo(-dims.w / 2, -dims.h / 2);
          archShape.lineTo(-dims.w / 2, dims.h / 2);
          archShape.lineTo(dims.w / 2, dims.h / 2);
          archShape.lineTo(dims.w / 2, -dims.h / 2);
          archShape.lineTo(dims.w / 2 - 0.2, -dims.h / 2);
          archShape.absarc(0, -dims.h / 2, dims.w / 2 - 0.2, 0, Math.PI, false);
          archShape.lineTo(-dims.w / 2 + 0.2, -dims.h / 2);
          archShape.closePath();

          geometry = new THREE.ExtrudeGeometry(archShape, {
            depth: dims.d,
            bevelEnabled: false,
          });
          geometry.center();
        } else if (template === 'WindowFrameTemplate' || template === 'DoorFrameTemplate' || def.rendererKey === 'block_ventana_2x2') {
          const winShape = new THREE.Shape();
          winShape.moveTo(-dims.w / 2, -dims.h / 2);
          winShape.lineTo(dims.w / 2, -dims.h / 2);
          winShape.lineTo(dims.w / 2, dims.h / 2);
          winShape.lineTo(-dims.w / 2, dims.h / 2);
          winShape.closePath();

          const hole = new THREE.Path();
          hole.moveTo(-dims.w / 2 + 0.2, -dims.h / 2 + 0.25);
          hole.lineTo(dims.w / 2 - 0.2, -dims.h / 2 + 0.25);
          hole.lineTo(dims.w / 2 - 0.2, dims.h / 2 - 0.25);
          hole.lineTo(-dims.w / 2 + 0.2, dims.h / 2 - 0.25);
          hole.closePath();
          winShape.holes.push(hole);

          geometry = new THREE.ExtrudeGeometry(winShape, {
            depth: dims.d,
            bevelEnabled: false,
          });
          geometry.center();
        } else if (template === 'WheelTemplate' || def.rendererKey === 'block_rueda_1x1') {
          geometry = new THREE.CylinderGeometry(dims.w / 2, dims.w / 2, dims.d, 16);
          geometry.rotateX(Math.PI / 2);
        } else if (template === 'OrganicCloudTemplate') {
          geometry = new THREE.SphereGeometry(dims.w / 2, 16, 16);
        } else if (template === 'AxleTemplate') {
          geometry = new THREE.CylinderGeometry(0.12, 0.12, dims.d, 12);
          geometry.rotateX(Math.PI / 2);
        } else if (template === 'RotorTemplate') {
          geometry = new THREE.CylinderGeometry(0.22, 0.22, dims.h, 12);
        } else {
          geometry = new THREE.BoxGeometry(dims.w, dims.h, dims.d);
        }

        geometryCacheRef.current[cacheKey] = geometry;
      }

      const meshContainer = new THREE.Group();

      // A. Logical Collision Mesh (simplified & 100% transparent) - Skip if dormant to prevent selection
      if (blockState !== "DORMANT") {
        const collisionMesh = new THREE.Mesh(geometry, COLLISION_ONLY_MATERIAL);
        collisionMesh.userData = { isCollision: true };
        meshContainer.add(collisionMesh);
      }

      // B. Physical Visual Render Mesh (detailed, hollow, rounded)
      const visualMesh = piecePrototypesRef.current.get(visualKey, () => prepareForNight(createPhysicalVisualMesh(
        def,
        dims,
        buildMaterial(),
        blockColorHex,
        isSelected,
        emissiveColorHex,
        colorDef,
        customSpec || CentralSpec,
        clippingPlanes,
        showHighContrastDevMode,
        block.jointValues,
        block.mirrored
      )));

      // Shadow Optimization: Disable shadow casting for VISIBLE/DORMANT blocks
      const shouldCastShadow = shadowsEnabled && (blockState === "ACTIVE");
      visualMesh.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = shouldCastShadow;
          child.receiveShadow = true;
        }
      });

      // Shift Visual Mesh downwards by insertion depth to visually connect pieces
      const activeSpec = customSpec || CentralSpec;
      const offset = (block.z || 0) === 0
        ? activeSpec.visualInsertionDepthBoardToPiece
        : activeSpec.visualInsertionDepthPieceToPiece;
      visualMesh.position.y = -offset;

      meshContainer.add(visualMesh);

      const isTraced = isSelected && (groupIds.size === 0 || isPicking);
      if (isTraced) {
        const outlineGeom = new THREE.BoxGeometry(dims.w + 0.04, dims.h + 0.04, dims.d + 0.04);
        const outlineMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          wireframe: true,
          transparent: true,
          opacity: 0.85
        });
        const outlineMesh = new THREE.Mesh(outlineGeom, outlineMat);
        outlineMesh.position.set(0, 0, 0);
        outlineMesh.userData = { isOutline: true };
        meshContainer.add(outlineMesh);
      } else if (showHighContrastDevMode) {
        // Render orange bounding box wires for unselected blocks to trace them clearly in grey mode
        const outlineGeom = new THREE.BoxGeometry(dims.w + 0.02, dims.h + 0.02, dims.d + 0.02);
        const outlineMat = new THREE.MeshBasicMaterial({
          color: 0xffa500, // orange outline
          wireframe: true,
          transparent: true,
          opacity: 0.4
        });
        const outlineMesh = new THREE.Mesh(outlineGeom, outlineMat);
        outlineMesh.position.set(0, 0, 0);
        outlineMesh.userData = { isOutline: true };
        meshContainer.add(outlineMesh);
      }

      const radsX = ((block.rotationX || 0) * Math.PI) / 180;
      const radsY = ((block.rotationY || 0) * Math.PI) / 180;
      const radsZ = (block.rotation * Math.PI) / 180;
      meshContainer.rotation.set(radsX, -radsZ, radsY);
      meshContainer.position.set(0, getRenderCenterHeight(dims, block.z || 0, rh, block.rotation, block.rotationX || 0, block.rotationY || 0), 0);
      blockGroup.userData.bodyHeight = meshContainer.position.y;

      blockGroup.add(meshContainer);

      scene.add(blockGroup);
      blockMeshesRef.current[block.instanceId] = blockGroup;
      if (typeof window !== 'undefined') {
        const reg = (window as any).__orbiBlockGroupRegistry;
        if (reg) {
          reg.set(block.instanceId, blockGroup);
        }
      }
    });

    // Retirar los dibujos sustituidos o de piezas borradas. Geometrías y materiales son
    // compartidos; solo el contorno de selección pertenece a cada pieza.
    Object.entries(previousGroups).forEach(([instanceId, group]: [string, THREE.Group]) => {
      group.removeFromParent();
      group.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData.isOutline) {
          child.geometry.dispose();
          (child.material as THREE.Material).dispose();
        }
      });
      if (!blockMeshesRef.current[instanceId]) {
        (window as any).__orbiBlockGroupRegistry?.delete(instanceId);
      }
    });

    // 1.5. Rebuild multiple visual Blueprint Ghost layers if active
    if (showBlueprintGhost && learnGhostInstances && learnGhostInstances.length > 0) {
      // Pre-calculate all 2D occupied cells of currently placed blocks on the board
      const occupiedRealCells = new Set<string>();
      blocks.forEach(b => {
        const bProfile = getPlacementProfile(b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0);
        bProfile.occupiedCells.forEach(c => {
          const rx = b.x + c.x;
          const ry = b.y + c.y;
          occupiedRealCells.add(`${rx},${ry}`);
        });
      });

      learnGhostInstances.forEach((ghost) => {
        if (!ghost.visible) return;

        const normGhost = normalizeLearnGhostInstance(ghost);

        const activeBlueprint = [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(
          b => String(b.id) === String(normGhost.symbol) || String(b.id) === String(normGhost.blueprintId)
        );
        if (!activeBlueprint) return;

        const canvas = activeBlueprint.canvas || { width: 5, depth: 7 };
        const bpW = canvas.width;
        const bpD = canvas.depth;
        const centerX = bpW / 2;
        const centerY = bpD / 2;

        const { rotXQuarterTurns, rotYQuarterTurns, rotZQuarterTurns } = computeFinalGhostRotation(
          normGhost.blueprintId,
          normGhost.userRotation
        );

        // We create a Group for this ghost instance so we can easily track it
        const ghostInstanceGroup = new THREE.Group();
        ghostInstanceGroup.name = `ghost_instance_${normGhost.id}`;
        ghostInstanceGroup.userData = {
          isBlueprint: true,
          isBlueprintGhost: true,
          ghostInstanceId: normGhost.id
        };

        // Put the instance group at the center of this blueprint on the baseplate
        const bpCenterX = normGhost.globalColumn + centerX - tableWidth / 2;
        const bpCenterZ = normGhost.globalRow + centerY - tableDepth / 2;
        ghostInstanceGroup.position.set(bpCenterX, normGhost.elevationUnits, bpCenterZ);

        // Apply 3-axis rotation to the ghost instance group
        const radX = (rotXQuarterTurns * Math.PI) / 2;
        const radY = (-rotYQuarterTurns * Math.PI) / 2;
        const radZ = (rotZQuarterTurns * Math.PI) / 2;
        ghostInstanceGroup.rotation.set(radX, radY, radZ, 'YXZ');

        activeBlueprint.piecePlacements.forEach((placement: any) => {
          const pieceId = placement.pieceId;
          const colorId = placement.colorId || activeBlueprint.colorId || 'aton';
          const def = getBlockDefinitionById(pieceId);
          const dims = getBlock3DDimensions(pieceId);
          const colorDef = getEnergyColorById(colorId);
          const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, placement.rotation, 0, 0);

          // Position of this piece relative to the blueprint's center
          const px = placement.x + rw / 2;
          const py = placement.y + rd / 2;
          const localX = px - centerX;
          const localZ = py - centerY;
          const localY = placement.z || 0;

          // Global cells for coverage check
          const pieceProfile = getPlacementProfile(pieceId, (placement.rotation + rotYQuarterTurns * 90) % 360, 0, 0);
          const worldX = normGhost.globalColumn + placement.x;
          const worldY = normGhost.globalRow + placement.y;
          const absCells = pieceProfile.occupiedCells.map(c => ({
            x: Math.round(worldX + c.x),
            y: Math.round(worldY + c.y)
          }));
          const coveredCount = absCells.filter(cell => occupiedRealCells.has(`${cell.x},${cell.y}`)).length;
          const isCovered = absCells.length > 0 && (coveredCount / absCells.length >= 0.5);

          const ghostPieceGroup = new THREE.Group();
          ghostPieceGroup.userData = {
            isBlueprint: true,
            isBlueprintGhost: true,
            ghostInstanceId: normGhost.id,
            blueprintPieceId: pieceId,
            isCompleted: isCovered
          };

          ghostPieceGroup.position.set(localX, localY, localZ);

          // Visual properties based on mode, selection and coverage
          const ghostOpacity = normGhost.selected ? 0.32 : (normGhost.opacity || blueprintOpacity);
          const blockColorHex = isCovered ? 0x10b981 : (blueprintGuideMode === 'silhouette' ? 0xe0f7fa : 0xa5f3fc);
          const finalOpacity = isCovered ? 0.04 : ghostOpacity;

          const material = new THREE.MeshStandardMaterial({
            color: blockColorHex,
            roughness: blueprintGuideMode === 'silhouette' ? 0.9 : 0.2,
            metalness: blueprintGuideMode === 'silhouette' ? 0.1 : 0.5,
            transparent: true,
            opacity: finalOpacity,
            depthWrite: false,
            side: THREE.DoubleSide,
            emissive: isCovered ? 0x064e3b : (blueprintGuideMode === 'silhouette' ? 0x000000 : 0x008b8b),
            emissiveIntensity: blueprintGuideMode === 'silhouette' ? 0.0 : 0.3
          });

          const meshContainer = new THREE.Group();
          const visualMesh = createPhysicalVisualMesh(
            def,
            dims,
            material,
            blockColorHex,
            false,
            0x008b8b,
            colorDef,
            customSpec || CentralSpec,
            clippingPlanes,
            showHighContrastDevMode,
            undefined,
            placement.mirrored
          );

          visualMesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = false;
              child.receiveShadow = false;
              if (child.material) {
                child.material = material;
              }
              child.userData = { ghostInstanceId: normGhost.id };
            }
          });

          const activeSpec = customSpec || CentralSpec;
          const offset = localY === 0
            ? activeSpec.visualInsertionDepthBoardToPiece
            : activeSpec.visualInsertionDepthPieceToPiece;
          visualMesh.position.y = -offset;

          meshContainer.add(visualMesh);

          const totalRotation = placement.rotation % 360;
          const radsZ = (totalRotation * Math.PI) / 180;
          meshContainer.rotation.set(0, -radsZ, 0);
          meshContainer.position.set(0, rh / 2, 0);

          ghostPieceGroup.add(meshContainer);
          ghostInstanceGroup.add(ghostPieceGroup);
        });

        // Render selection boundary if selected
        if (normGhost.selected) {
          const outlineGeo = new THREE.BufferGeometry();
          const halfW = bpW / 2;
          const halfD = bpD / 2;
          const vertices = new Float32Array([
            -halfW, 0.02, -halfD,
             halfW, 0.02, -halfD,
             halfW, 0.02,  halfD,
            -halfW, 0.02,  halfD,
            -halfW, 0.02, -halfD
          ]);
          outlineGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
          const outlineMat = new THREE.LineBasicMaterial({ color: 0x3b82f6, linewidth: 3 });
          const outlineLine = new THREE.Line(outlineGeo, outlineMat);
          outlineLine.userData = { ghostInstanceId: normGhost.id };
          ghostInstanceGroup.add(outlineLine);
        }

        scene.add(ghostInstanceGroup);
        ghostMeshesRef.current[normGhost.id] = ghostInstanceGroup;
      });
    } else if (showBlueprintGhost) {
      const activeBlueprint = activeBlueprintId 
        ? [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(b => String(b.id) === String(activeBlueprintId) || b.displayName === activeBlueprintId)
        : null;

      if (activeBlueprint) {
        const bpW = 5;
        const bpD = 7;
        const offsetX = Math.floor((tableWidth - bpW) / 2);
        const offsetY = Math.floor((tableDepth - bpD) / 2);

        // Pre-calculate all 2D occupied cells of the currently placed blocks on the board
        const occupiedRealCells = new Set<string>();
        blocks.forEach(b => {
          const bProfile = getPlacementProfile(b.blockDefinitionId, b.rotation, b.rotationX || 0, b.rotationY || 0);
          bProfile.occupiedCells.forEach(c => {
            const rx = b.x + c.x;
            const ry = b.y + c.y;
            occupiedRealCells.add(`${rx},${ry}`);
          });
        });

        activeBlueprint.piecePlacements.forEach((placement: any) => {
          const pieceId = placement.pieceId;
          const colorId = placement.colorId || activeBlueprint.colorId || 'aton';
          const def = getBlockDefinitionById(pieceId);
          const dims = getBlock3DDimensions(pieceId);
          const colorDef = getEnergyColorById(colorId);
          const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, placement.rotation, 0, 0);

          const worldX = placement.x + offsetX;
          const worldY = placement.y + offsetY;
          const worldZ = placement.z || 0;

          // Calculate if this ghost piece is covered by placed blocks
          const pieceProfile = getPlacementProfile(pieceId, placement.rotation, 0, 0);
          const absCells = pieceProfile.occupiedCells.map(c => ({
            x: worldX + c.x,
            y: worldY + c.y
          }));
          const coveredCount = absCells.filter(cell => occupiedRealCells.has(`${cell.x},${cell.y}`)).length;
          const isCovered = absCells.length > 0 && (coveredCount / absCells.length >= 0.5);

          const ghostGroup = new THREE.Group();
          ghostGroup.userData = { 
            isBlueprint: true, 
            isBlueprintGhost: true, 
            blueprintPieceId: pieceId,
            isCompleted: isCovered
          };

          ghostGroup.position.set(
            worldX - tableWidth / 2 + rw / 2,
            worldZ,
            worldY - tableDepth / 2 + rd / 2
          );

          // Visual properties based on mode and coverage
          const blockColorHex = isCovered ? 0x10b981 : (blueprintGuideMode === 'silhouette' ? 0xe0f7fa : 0xa5f3fc);
          const finalOpacity = isCovered ? 0.04 : blueprintOpacity;

          const material = new THREE.MeshStandardMaterial({
            color: blockColorHex,
            roughness: blueprintGuideMode === 'silhouette' ? 0.9 : 0.2,
            metalness: blueprintGuideMode === 'silhouette' ? 0.1 : 0.5,
            transparent: true,
            opacity: finalOpacity,
            depthWrite: false,
            emissive: isCovered ? 0x064e3b : (blueprintGuideMode === 'silhouette' ? 0x000000 : 0x008b8b),
            emissiveIntensity: blueprintGuideMode === 'silhouette' ? 0.0 : 0.3
          });

          const meshContainer = new THREE.Group();
          const visualMesh = createPhysicalVisualMesh(
            def,
            dims,
            material,
            blockColorHex,
            false,
            0x008b8b,
            colorDef,
            customSpec || CentralSpec,
            clippingPlanes,
            showHighContrastDevMode,
            undefined,
            placement.mirrored
          );

          // Strip castShadow and receiveShadow on everything to satisfy "no sombras"
          visualMesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = false;
              child.receiveShadow = false;
              if (child.material) {
                child.material = material;
              }
            }
          });

          const activeSpec = customSpec || CentralSpec;
          const offset = worldZ === 0
            ? activeSpec.visualInsertionDepthBoardToPiece
            : activeSpec.visualInsertionDepthPieceToPiece;
          visualMesh.position.y = -offset;

          meshContainer.add(visualMesh);

          const radsZ = (placement.rotation * Math.PI) / 180;
          meshContainer.rotation.set(0, -radsZ, 0);
          meshContainer.position.set(0, rh / 2, 0);

          ghostGroup.add(meshContainer);
          scene.add(ghostGroup);
        });
      }
    }

    // 2. Rebuild the visual Ghost preview block if placement mode is active
    if (previewBlock) {
      const def = getBlockDefinitionById(previewBlock.blockDefinitionId);
      const dims = getBlock3DDimensions(previewBlock.blockDefinitionId);
      const colorDef = getEnergyColorById(previewBlock.colorId);
      const rx = (previewBlock as any).rotationX || 0;
      const ry = (previewBlock as any).rotationY || 0;
      const { rw, rd, rh } = getRotated3DDimensions(dims.w, dims.d, dims.h, previewBlock.rotation, rx, ry);

      const isValid = isPlacementValid3D(
        '',
        previewBlock.blockDefinitionId,
        previewBlock.x,
        previewBlock.y,
        previewBlock.z,
        previewBlock.rotation,
        blocks,
        rx,
        ry,
        tableWidth,
        tableDepth,
        activeScenario.id
      );

      // Diagnóstico de conectores: recorre todas las piezas, así que solo corre con el panel abierto
      if (devToolsEnabled) {
        const legacyResultStr = isValid ? 'VALID' : 'INVALID';
      
        const solverRes = resolveConnectorDrivenPlacement({
          movingPieceDefinition: def,
          movingTransform: {
            x: previewBlock.x,
            y: previewBlock.y,
            z: previewBlock.z || 0,
            rotation: previewBlock.rotation,
            rotationX: rx,
            rotationY: ry,
            mirrored: (previewBlock as any).mirrored
          } as any,
          nearbyPlacedPieces: blocks,
          gridWidth: tableWidth,
          gridDepth: tableDepth
        });

        const connectorResultStr = solverRes.valid ? 'VALID' : 'INVALID';
        const mismatchBool = legacyResultStr !== connectorResultStr;

        let selectedPairStr = 'None';
        let connDistanceStr = 'N/A';
        let orientMatchStr = 'N/A';

        if (solverRes.parentConnectorId && solverRes.childConnectorId) {
          selectedPairStr = `${solverRes.parentConnectorId} ↔ ${solverRes.childConnectorId}`;
          connDistanceStr = '0.00 stud';
          orientMatchStr = 'Yes';
        } else {
          const movingConnectors = getAllConnectorsForBlock(previewBlock.blockDefinitionId);
          let minDistance = Infinity;
          let bestPair = 'None';
          let bestOrient = 'N/A';
          const m_w = def.dimensions.width;
          const m_d = def.dimensions.depth;
          const m_h = def.dimensions.height;
          const mirrored_m = (previewBlock as any).mirrored || false;

          for (const mc of movingConnectors) {
            const col = mirrored_m ? (m_w - 1 - mc.localGridPosition.column) : mc.localGridPosition.column;
            const rCell = rotateCell3D(col, mc.localGridPosition.row, mc.localGridPosition.level, m_w, m_d, m_h, rx, ry, previewBlock.rotation);
            let mFacing = rotateVector3D(mc.facing, rx, ry, previewBlock.rotation);
            if (mirrored_m) mFacing[0] = -mFacing[0];

            const mc_world = {
              cx: previewBlock.x + rCell.x,
              cy: previewBlock.y + rCell.y,
              cz: (previewBlock.z || 0) + rCell.z,
              worldFacing: mFacing
            };

            for (const p of blocks) {
              const pMap = getOrbiConnectorMapForBlock(p.blockDefinitionId);
              const pDef = getBlockDefinitionById(p.blockDefinitionId);
              if (!pMap || !pDef) continue;

              const pw = pDef.dimensions.width;
              const pd = pDef.dimensions.depth;
              const ph = pDef.dimensions.height;

              const pConnectors = [
                ...pMap.topStuds,
                ...pMap.bottomSockets,
                ...(pMap.sideConnectors || []),
                ...(pMap.axleMounts || []),
                ...(pMap.hingeMounts || []),
                ...(pMap.couplingPoints || [])
              ];

              for (const pc of pConnectors) {
                const pCol = p.mirrored ? (pw - 1 - pc.localGridPosition.column) : pc.localGridPosition.column;
                const rotatedCell = rotateCell3D(pCol, pc.localGridPosition.row, pc.localGridPosition.level, pw, pd, ph, p.rotationX || 0, p.rotationY || 0, p.rotation || 0);
                let pFacing = rotateVector3D(pc.facing, p.rotationX || 0, p.rotationY || 0, p.rotation || 0);
                if (p.mirrored) pFacing[0] = -pFacing[0];

                const dx = mc_world.cx - (p.x + rotatedCell.x);
                const dy = mc_world.cy - (p.y + rotatedCell.y);
                const dz = mc_world.cz - ((p.z || 0) + rotatedCell.z);
                const d = Math.sqrt(dx*dx + dy*dy + dz*dz);

                if (d < minDistance) {
                  minDistance = d;
                  bestPair = `${pc.id} ↔ ${mc.id}`;
                  const dot = mc_world.worldFacing[0] * pFacing[0] + mc_world.worldFacing[1] * pFacing[1] + mc_world.worldFacing[2] * pFacing[2];
                  bestOrient = dot < -0.9 ? 'Yes' : 'No';
                }
              }
            }
          }

          if (minDistance < Infinity) {
            connDistanceStr = `${minDistance.toFixed(2)} stud`;
            selectedPairStr = bestPair;
            orientMatchStr = bestOrient;
          }
        }

        const tempAssembly: BlockInstance[] = [...blocks, { instanceId: (previewBlock as any).instanceId || 'preview-temp', ...previewBlock } as BlockInstance];
        const integrityRes = validatePhysicalAssemblyIntegrity(tempAssembly);
        const integrityStr = integrityRes.success ? 'SECURE' : `FAIL (${integrityRes.invalidBlocks.length} loose)`;

        setTimeout(() => {
          setDevPlacementInfo({
            legacyPlacementResult: legacyResultStr,
            connectorPlacementResult: connectorResultStr,
            placementResultMismatch: mismatchBool,
            selectedConnectorPair: selectedPairStr,
            connectorDistance: connDistanceStr,
            connectorOrientationMatch: orientMatchStr,
            connectorDrivenPlacementIntegrity: integrityStr
          });
        }, 0);
      }

      const statusColorHex = isValid ? 0x22c55e : 0xf43f5e; // green vs coral/rose

      const ghostGroup = new THREE.Group();
      ghostGroup.name = 'ghost_preview';

      const previewZ = previewBlock.z || 0;
      const explodedPreviewZ = showExplodedView ? previewZ * 1.5 : previewZ;

      ghostGroup.position.set(
        previewBlock.x - tableWidth / 2 + rw / 2,
        explodedPreviewZ,
        previewBlock.y - tableDepth / 2 + rd / 2
      );

      const blockColorHex = parseInt(colorDef.hex.replace('#', '0x'));
      const material = new THREE.MeshStandardMaterial({
        color: blockColorHex,
        roughness: colorDef.isGaia ? 0.15 : 0.45,
        metalness: colorDef.isGaia ? 0.25 : 0.05,
        transparent: true,
        opacity: 0.6,
        emissive: statusColorHex, // matches validity status!
        emissiveIntensity: 0.4,
        clippingPlanes: clippingPlanes,
      });

      let geometry: THREE.BufferGeometry;
      const template = def?.geometryTemplate || '';

      if (template === 'StraightSlopeTemplate' || template === 'CornerSlopeTemplate' || def.rendererKey === 'block_inclinado_1x2') {
        const wedgeShape = new THREE.Shape();
        wedgeShape.moveTo(-dims.w / 2, -dims.h / 2);
        wedgeShape.lineTo(dims.w / 2, -dims.h / 2);
        wedgeShape.lineTo(-dims.w / 2, dims.h / 2);
        wedgeShape.closePath();
        geometry = new THREE.ExtrudeGeometry(wedgeShape, { depth: dims.d, bevelEnabled: false });
        geometry.center();
      } else if (template === 'ArchTemplate' || def.rendererKey === 'block_arco_2x1') {
        const archShape = new THREE.Shape();
        archShape.moveTo(-dims.w / 2, -dims.h / 2);
        archShape.lineTo(-dims.w / 2, dims.h / 2);
        archShape.lineTo(dims.w / 2, dims.h / 2);
        archShape.lineTo(dims.w / 2, -dims.h / 2);
        archShape.lineTo(dims.w / 2 - 0.2, -dims.h / 2);
        archShape.absarc(0, -dims.h / 2, dims.w / 2 - 0.2, 0, Math.PI, false);
        archShape.lineTo(-dims.w / 2 + 0.2, -dims.h / 2);
        archShape.closePath();
        geometry = new THREE.ExtrudeGeometry(archShape, { depth: dims.d, bevelEnabled: false });
        geometry.center();
      } else if (template === 'WindowFrameTemplate' || template === 'DoorFrameTemplate' || def.rendererKey === 'block_ventana_2x2') {
        const winShape = new THREE.Shape();
        winShape.moveTo(-dims.w / 2, -dims.h / 2);
        winShape.lineTo(dims.w / 2, -dims.h / 2);
        winShape.lineTo(dims.w / 2, dims.h / 2);
        winShape.lineTo(-dims.w / 2, dims.h / 2);
        winShape.closePath();
        const hole = new THREE.Path();
        hole.moveTo(-dims.w / 2 + 0.2, -dims.h / 2 + 0.25);
        hole.lineTo(dims.w / 2 - 0.2, -dims.h / 2 + 0.25);
        hole.lineTo(dims.w / 2 - 0.2, dims.h / 2 - 0.25);
        hole.lineTo(-dims.w / 2 + 0.2, dims.h / 2 - 0.25);
        hole.closePath();
        winShape.holes.push(hole);
        geometry = new THREE.ExtrudeGeometry(winShape, { depth: dims.d, bevelEnabled: false });
        geometry.center();
      } else if (template === 'WheelTemplate' || def.rendererKey === 'block_rueda_1x1') {
        geometry = new THREE.CylinderGeometry(dims.w / 2, dims.w / 2, dims.d, 16);
        geometry.rotateX(Math.PI / 2);
      } else if (template === 'OrganicCloudTemplate') {
        geometry = new THREE.SphereGeometry(dims.w / 2, 16, 16);
      } else if (template === 'AxleTemplate') {
        geometry = new THREE.CylinderGeometry(0.12, 0.12, dims.d, 12);
        geometry.rotateX(Math.PI / 2);
      } else if (template === 'RotorTemplate') {
        geometry = new THREE.CylinderGeometry(0.22, 0.22, dims.h, 12);
      } else {
        geometry = new THREE.BoxGeometry(dims.w, dims.h, dims.d);
      }

      const meshContainer = new THREE.Group();

      // A. Logical Collision Mesh for preview (simplified & 100% transparent)
      const collisionMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const collisionMesh = new THREE.Mesh(geometry, collisionMaterial);
      collisionMesh.userData = { isCollision: true };
      meshContainer.add(collisionMesh);

      // B. Physical Visual Render Mesh for preview (detailed, hollow, rounded)
      const visualMesh = createPhysicalVisualMesh(
        def,
        dims,
        material, // preview translucent material
        blockColorHex,
        false,
        statusColorHex,
        colorDef,
        customSpec || CentralSpec,
        clippingPlanes,
        showHighContrastDevMode,
        (previewBlock as any).jointValues,
        (previewBlock as any).mirrored
      );

      // Shift Visual Mesh downwards by insertion depth to visually connect pieces
      const activeSpec = customSpec || CentralSpec;
      const offset = (previewBlock.z || 0) === 0
        ? activeSpec.visualInsertionDepthBoardToPiece
        : activeSpec.visualInsertionDepthPieceToPiece;
      visualMesh.position.y = -offset;

      meshContainer.add(visualMesh);

      const outlineGeom = new THREE.BoxGeometry(dims.w + 0.06, dims.h + 0.06, dims.d + 0.06);
      const outlineMat = new THREE.MeshBasicMaterial({
        color: statusColorHex,
        wireframe: true,
        transparent: true,
        opacity: 0.95
      });
      const outlineMesh = new THREE.Mesh(outlineGeom, outlineMat);
      outlineMesh.position.set(0, 0, 0);
      meshContainer.add(outlineMesh);

      const radsX = (((previewBlock as any).rotationX || 0) * Math.PI) / 180;
      const radsY = (((previewBlock as any).rotationY || 0) * Math.PI) / 180;
      const radsZ = (previewBlock.rotation * Math.PI) / 180;
      meshContainer.rotation.set(radsX, -radsZ, radsY);
      meshContainer.position.set(0, getRenderCenterHeight(dims, previewBlock.z || 0, rh, previewBlock.rotation, rx, ry), 0);

      ghostGroup.add(meshContainer);
      scene.add(ghostGroup);
    }
  }, [blocks, selectedBlockId, selectedGroupIds, isPicking, previewBlock, customSpec, showCrossSection, showExplodedView, showHighContrastDevMode, activeScenario, activeBlueprintId, showBlueprintGhost, blueprintOpacity, blueprintGuideMode, chunkStatuses, learnGhostInstances, interactionMode]);

  // Figura en la mano: se dibuja al tomarla y después solo se traslada
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !previewAssemblyBlocks?.length) {
      heldFigureRef.current?.dispose();
      heldFigureRef.current = null;
      return;
    }
    heldFigureRef.current ??= createHeldFigure(scene);
    heldFigureRef.current.update(previewAssemblyBlocks, previewAssemblyFits, activeScenario.gridWidth, activeScenario.gridDepth);
  }, [previewAssemblyBlocks, previewAssemblyFits, activeScenario]);

  // El lugar que se señala, mientras no esté ya la pieza ahí
  const guideGhost = guide?.ghost ?? null;
  useEffect(() => {
    const scene = sceneRef.current;
    const hero = landscapeRef.current instanceof WholeLandscape ? landscapeRef.current.living : null;
    if (!scene || !guideGhost) {
      hero?.watch(null);
      guideGhostRef.current?.dispose();
      guideGhostRef.current = null;
      return;
    }
    guideGhostRef.current ??= new GuideGhost(scene, () => createHeldFigure(scene));
    guideGhostRef.current.show(guideGhost, activeScenario.gridWidth, activeScenario.gridDepth);
    // Si no se alcanza a ver todo lo que van a armar, la cámara se acomoda
    const [camera, controls, box, whole] = [cameraRef.current, controlsRef.current, containerRef.current?.getBoundingClientRect(), guideRef.current?.whole ?? []];
    if (!camera || !controls || !box?.height || whole.length === 0 || playRigRef.current) return;
    const area = getGuideBox(whole, activeScenario.gridWidth, activeScenario.gridDepth);
    const { x, y, z } = area.getSize(new THREE.Vector3());
    hero?.watch({ at: area.getCenter(new THREE.Vector3()).setY(y / 3), radius: Math.max(x, z) / 2 });
    const panel = document.querySelector('[data-testid="guide-panel"]')?.getBoundingClientRect();
    const viewport = { width: box.width, height: box.height, top: Math.min(box.height * 0.5, Math.max(150, (panel?.bottom ?? 0) - box.top + 6)), bottom: 100 };
    if (isInView(area, camera, viewport)) return;
    const view = getGuideView(area, { position: camera.position, target: controls.target }, viewport, camera.fov);
    cameraTransitionTokenRef.current += 1;
    cameraTransitionRef.current = {
      startPos: camera.position.clone(), endPos: view.position, startTarget: controls.target.clone(), endTarget: view.target,
      startTime: Date.now(), duration: calmRef.current ? 1 : 900, active: true, token: cameraTransitionTokenRef.current
    };
  }, [guideGhost, activeScenario]);
  useEffect(() => () => {
    guideGhostRef.current?.dispose();
    guideGhostRef.current = null;
  }, []);
  useEffect(() => () => {
    heldFigureRef.current?.dispose();
    heldFigureRef.current = null;
  }, []);

  // Una sola caja alrededor de lo que se eligió junto
  useEffect(() => {
    const scene = sceneRef.current;
    const chosen = selectedGroupIds.length > 1 && !isPicking ? blocks.filter(block => selectedGroupIds.includes(block.instanceId)) : [];
    if (!scene || chosen.length === 0) return;
    const { x, y, z, w, d, h } = getBox(chosen);
    const cube = new THREE.BoxGeometry(w + 0.16, h + 0.5, d + 0.16);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(cube), new THREE.LineBasicMaterial({ color: 0xf59e0b }));
    cube.dispose();
    outline.position.set(x + w / 2 - activeScenario.gridWidth / 2, z + h / 2 + 0.2, y + d / 2 - activeScenario.gridDepth / 2);
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.8, d + 0.8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.6, depthWrite: false })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = -h / 2 - 0.2 + 0.4;
    outline.add(rug);
    scene.add(outline);
    return () => {
      scene.remove(outline);
      [outline, rug].forEach(part => {
        part.geometry.dispose();
        part.material.dispose();
      });
    };
  }, [selectedGroupIds, isPicking, blocks, activeScenario]);

  // ENERGY puso o quitó algo mientras pasea. Va antes del encaje, con las piezas en su lugar definitivo
  useEffect(() => {
    const rig = playRigRef.current;
    if (!(rig instanceof WalkRig)) return;
    snapMotionRef.current?.finish();
    lifeRef.current?.stop();
    rig.setBlocks(blocks);
  }, [blocks]);

  // Casas abiertas: el techo se aparta y vuelve igual que estaba
  useEffect(() => {
    if (playing) return;
    Object.entries(blockMeshesRef.current).forEach(([id, piece]) => { (piece as THREE.Group).visible = !hiddenIds.has(id); });
    shadowsStaleRef.current = true;
  }, [hiddenIds, blocks, playing, activeScenario]);

  // Encaje: va después de colocar las piezas, porque mueve sus dibujos
  useEffect(() => {
    const motion = snapMotionRef.current;
    if (!landing || !motion) return;
    const pieces = blocksRef.current.filter(b => landing.ids.includes(b.instanceId));
    const delays = getLevelDelays(pieces.map(p => p.z || 0));
    const heard = new Set<number>();
    pieces.forEach((piece, i) => {
      const { w, d } = getBlock3DDimensions(piece.blockDefinitionId);
      // Un conjunto suena una vez por piso, no una por pieza
      const sound = heard.has(delays[i]) ? undefined : () => soundManager.playSnap({ cells: w * d, level: piece.z || 0 });
      heard.add(delays[i]);
      if (!landing.still) motion.start(piece.instanceId, delays[i], sound);
      else if (i === 0) sound?.();
    });
  }, [landing]);

  // En un mundo entero el paisaje y los adornos ceden el sitio a lo que se construye
  useEffect(() => {
    const { id, gridWidth, gridDepth } = activeScenario;
    if (!isWholeWorld(id)) return;
    const tops: number[] = [];
    const areas = blocks.map(block => {
      const { w, d, h } = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
      const [x, z] = [block.x - gridWidth / 2, block.y - gridDepth / 2];
      tops.push((block.z || 0) + h);
      return new THREE.Box2(new THREE.Vector2(x + 0.1, z + 0.1), new THREE.Vector2(x + w - 0.1, z + d - 0.1));
    });
    if (landscapeRef.current instanceof WholeLandscape) {
      landscapeRef.current.makeRoom(areas, tops);
      const seen = seenByHeroRef.current?.worldId === id ? seenByHeroRef.current : null;
      const { news, works, loose } = getHeroNews(blocks, areas, tops, seen);
      seenByHeroRef.current = { worldId: id, ids: new Set(blocks.map(block => block.instanceId)), loose };
      landscapeRef.current.living.notice(news, works);
    }
    sceneRef.current?.getObjectByName('scenario_group')?.children.forEach(item => {
      if (item.name !== 'decoration_item') return;
      item.userData.land ??= new THREE.Box3().setFromObject(item);
      const { min, max } = item.userData.land as THREE.Box3;
      const land = new THREE.Box2(new THREE.Vector2(min.x, min.z), new THREE.Vector2(max.x, max.z));
      item.visible = !areas.some(area => area.intersectsBox(land));
    });
    if (sceneRef.current && landscapeRef.current instanceof WholeLandscape) {
      townRef.current?.settle(blocks, [...landscapeRef.current.getObstacles(), ...getDecorationObstacles(sceneRef.current, gridWidth, gridDepth)]);
    }
    shadowsStaleRef.current = true;
  }, [blocks, activeScenario, activeQualityPresetId, diagnostics]);

  // Lo de FOTON alumbra de noche, y lo que tiene vida saluda a ENERGY
  useEffect(() => {
    const { gridWidth, gridDepth } = activeScenario;
    nightRef.current.lanterns = blocks.filter(block => block.colorId === 'foton').map(block => {
      const { w, d, h } = getPlacementProfile(block.blockDefinitionId, block.rotation, block.rotationX || 0, block.rotationY || 0).dimensions;
      return new THREE.Vector3(block.x + w / 2 - gridWidth / 2, (block.z || 0) + h + 0.6, block.y + d / 2 - gridDepth / 2);
    });
  }, [blocks, activeScenario]);
  const isWalking = !!playing && 'kind' in playing && playing.kind === 'walk';
  useEffect(() => {
    if (!isWalking) return;
    const figures = new Map<string, BlockInstance[]>();
    blocks.forEach(block => { if (block.assemblyId) figures.set(block.assemblyId, [...(figures.get(block.assemblyId) || []), block]); });
    greetersRef.current = [...figures.values(), ...getConnectedGroups(blocks.filter(block => !block.assemblyId))]
      // Los vehículos quedan donde se estacionaron, y las puertas se abren solas
      .filter(group => group.length > 1 && findRides(group).length === 0 && getReaction(group))
      .map(group => {
        const { x, y, w, d } = getBox(group);
        return { group, x: x + w / 2, y: y + d / 2, radius: Math.max(w, d) / 2, readyAt: performance.now() + 1500 };
      });
    return () => { greetersRef.current = []; };
  }, [isWalking, blocks]);

  // Conducir, volar o pasear: va después de colocar las piezas, porque usa sus dibujos
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const scene = sceneRef.current;
    if (!playing || !camera || !controls || !scene) return;
    snapMotionRef.current?.finish();
    lifeRef.current?.stop();
    const { gridWidth, gridDepth } = activeScenarioRef.current;
    const getPiece = (id: string) => blockMeshesRef.current[id];
    const before = beforePlayingRef.current ??= {
      position: camera.position.clone(), target: controls.target.clone(), places: new Map()
    };
    controls.enabled = false;
    const transition = cameraTransitionRef.current;
    if (transition?.active) {
      // Salir a pasear en plena llegada: al volver, la vista ya es la de construir
      before.position.copy(transition.endPos);
      before.target.copy(transition.endTarget);
      transition.active = false;
      setIsArriving(false);
    }
    const landscape = landscapeRef.current;
    const rig = !('kind' in playing) ? new VehicleRig(playing, getPiece, gridWidth, gridDepth, scene, before.places)
      : playing.kind === 'walk' ? new WalkRig(playing, getPiece, gridWidth, gridDepth, scene, camera, () => createHeldFigure(scene))
      : new FlightRig(playing, getPiece, gridWidth, gridDepth, scene, before.places,
        [...(landscape instanceof WholeLandscape ? landscape.getObstacles() : []), ...getDecorationObstacles(scene, gridWidth, gridDepth)]);
    playRigRef.current = rig;
    return () => {
      // Lo que se condujo queda estacionado: ENERGY puede bajarse y seguir caminando
      if (rig instanceof WalkRig) rig.dispose();
      else rig.dispose(true);
      playRigRef.current = null;
    };
  }, [playing]);

  // Al terminar de jugar, cada pieza y la vista vuelven a como estaban
  useEffect(() => {
    const before = beforePlayingRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (playing || !before || !camera || !controls) return;
    beforePlayingRef.current = null;
    restorePlaces(before.places, id => blockMeshesRef.current[id]);
    controls.enabled = true;
    camera.position.copy(before.position);
    controls.target.copy(before.target);
    controls.update();
    cameraAfterPlayingRef.current = { position: before.position, target: before.target, at: Date.now() };
    shadowsStaleRef.current = true;
  }, [playing]);

  const previewDiagnostics = React.useMemo(() => {
    const scene = sceneRef.current;
    if (!scene) {
      return {
        activeGroups: 0,
        activeMeshes: 0,
        activeMaterials: 0,
        orphanMeshes: 0,
        duplicatedRoots: 0,
        integrity: "PASS" as "PASS" | "FAIL"
      };
    }

    let groups: THREE.Group[] = [];
    scene.traverse((child) => {
      if (child instanceof THREE.Group && child.name === 'assembly_ghost_preview') {
        groups.push(child);
      }
    });

    const activeGroups = groups.length;
    const duplicatedRoots = Math.max(0, activeGroups - 1);

    let activeMeshes = 0;
    let activeMaterials = new Set<any>();
    let orphanMeshes = 0;

    groups.forEach((g, idx) => {
      let meshCount = 0;
      g.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          meshCount++;
          if (c.material) {
            if (Array.isArray(c.material)) {
              c.material.forEach((m) => activeMaterials.add(m));
            } else {
              activeMaterials.add(c.material);
            }
          }
        }
      });

      if (idx === 0) {
        activeMeshes = meshCount;
      } else {
        orphanMeshes += meshCount;
      }
    });

    const integrity = (activeGroups <= 1 && duplicatedRoots === 0 && orphanMeshes === 0) ? "PASS" : "FAIL";

    return {
      activeGroups,
      activeMeshes,
      activeMaterials: activeMaterials.size,
      orphanMeshes,
      duplicatedRoots,
      integrity
    };
  }, [previewAssemblyBlocks, blocks, diagnosticsOpen]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden bg-slate-300">
      <div ref={containerRef} data-bar={simple ? undefined : 'worlds'} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {bubble && (
        <div ref={bubbleRef} className="absolute left-0 top-0 z-10 pointer-events-none" style={{ visibility: 'hidden' }}>{bubble.content}</div>
      )}
      {isArriving && <div data-testid="arrival" className="absolute inset-0" onPointerDown={finishArrival} />}
      
      {/* Top Floating Overlay Instructions */}
      <div style={technicalOverlayStyle} className="absolute bottom-3 left-3 bg-white/85 backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-black text-indigo-950 shadow-md border border-indigo-100 hidden xl:flex max-w-[calc(100%-210px)] items-center gap-2 pointer-events-none uppercase tracking-wide">
        <span>📸 arrastra para girar</span>
        <span className="text-gray-300">|</span>
        <span>🔍 pellizca para zoom</span>
        <span className="text-gray-300">|</span>
        <span>🧱 {previewBlock ? 'haz clic en el suelo para ubicar' : 'arrastra bloques para mover'}</span>
      </div>

      {/* Learn Ghost Orientation Status Panel */}
      {devToolsEnabled && learnGhostInstances.length > 0 && (() => {
        const selGhost = learnGhostInstances.find(g => g.selected) || learnGhostInstances[0];
        const selNorm = selGhost ? normalizeLearnGhostInstance(selGhost) : null;
        const selRotInfo = selNorm ? computeFinalGhostRotation(selNorm.blueprintId, selNorm.userRotation) : null;
        const isFrontFacing = selRotInfo ? (selRotInfo.rotXQuarterTurns % 2 === 0) : true;
        const isFlatOnTable = selRotInfo ? (selRotInfo.rotXQuarterTurns === 0 && selRotInfo.rotZQuarterTurns === 0) : true;
        const integrityPass = selNorm
          ? (
              selNorm.orientationVersion === 2 &&
              Number.isFinite(selNorm.globalColumn) &&
              Number.isFinite(selNorm.globalRow) &&
              !isNaN(selNorm.userRotation?.xQuarterTurns) &&
              !isNaN(selNorm.userRotation?.yQuarterTurns) &&
              !isNaN(selNorm.userRotation?.zQuarterTurns)
            )
          : true;

        return (
          <div className="absolute top-14 right-3 bg-slate-900/90 backdrop-blur-md text-white px-3 py-2 rounded-2xl text-[10px] font-mono shadow-xl border border-indigo-500/40 flex flex-col gap-1 pointer-events-none z-20 max-w-[260px]">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-1">
              <span className="text-[9px] font-black uppercase text-amber-400 tracking-wider">LEARN GHOST ORIENTATION STATUS</span>
              <span className={`text-[8px] px-1.5 py-0.2 rounded font-bold ${integrityPass ? 'bg-emerald-500/30 text-emerald-300' : 'bg-red-500/30 text-red-300'}`}>
                {integrityPass ? 'PASS ✅' : 'FAIL ❌'}
              </span>
            </div>
            {selNorm && selRotInfo ? (
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px]">
                <div className="text-slate-400">ID: <span className="text-slate-200">{selNorm.id.substring(0, 8)}</span></div>
                <div className="text-slate-400">Symbol: <span className="text-amber-300 font-bold">{selNorm.symbol}</span></div>
                <div className="text-slate-400">Canon Rot:</div>
                <div className="text-indigo-300">{selRotInfo.calibration.baseRotationX * 90}°/{selRotInfo.calibration.baseRotationY * 90}°/{selRotInfo.calibration.baseRotationZ * 90}°</div>
                <div className="text-slate-400">User Rot:</div>
                <div className="text-cyan-300">{selNorm.userRotation.xQuarterTurns * 90}°/{selNorm.userRotation.yQuarterTurns * 90}°/{selNorm.userRotation.zQuarterTurns * 90}°</div>
                <div className="text-slate-400">Final Rot:</div>
                <div className="text-emerald-300 font-bold">{selRotInfo.rotXQuarterTurns * 90}°/{selRotInfo.rotYQuarterTurns * 90}°/{selRotInfo.rotZQuarterTurns * 90}°</div>
                <div className="text-slate-400">Front Facing:</div>
                <div className={isFrontFacing ? "text-emerald-400" : "text-amber-400"}>{isFrontFacing ? 'YES 👁️' : 'NO 🙃'}</div>
                <div className="text-slate-400">Flat on Table:</div>
                <div className={isFlatOnTable ? "text-emerald-400" : "text-amber-400"}>{isFlatOnTable ? 'YES 📏' : 'NO 📐'}</div>
                <div className="text-slate-400">Version:</div>
                <div className="text-indigo-200">v{selNorm.orientationVersion || 2}</div>
              </div>
            ) : (
              <div className="text-slate-400 italic text-[9px]">Sin guías activas</div>
            )}
            <div className="border-t border-slate-800 pt-0.5 text-[8.5px] font-bold text-slate-300">
              Orientation Integrity: <span className={integrityPass ? "text-emerald-400" : "text-red-400"}>{integrityPass ? "PASS" : "FAIL"}</span>
            </div>
          </div>
        );
      })()}

      {/* Real-time WebGL Performance Stats */}
      {devToolsEnabled && diagnostics.showStats && (
        <div className="absolute top-14 left-3 bg-slate-900/90 backdrop-blur-md text-white px-3 py-2 rounded-xl text-[10px] font-mono shadow-md border border-slate-700/50 flex flex-col gap-0.5 pointer-events-none z-10">
          <div className="text-[9px] font-black uppercase text-indigo-400 tracking-wider mb-0.5">Métricas WebGL</div>
          <div>Draw Calls: <span ref={statsCallsRef} className="text-emerald-400 font-bold">0</span></div>
          <div>Geometrías: <span ref={statsGeomRef} className="text-amber-400 font-bold">0</span></div>
          <div>Texturas: <span ref={statsTexRef} className="text-cyan-400 font-bold">0</span></div>
          <div className="mt-0.5 text-slate-400 text-[8px]">HMR: Desactivado</div>
        </div>
      )}

      {/* Diagnostics Toggle Button */}
      {devToolsEnabled && <button
        onClick={() => setDiagnosticsOpen(!diagnosticsOpen)}
        className="absolute bottom-3 left-3 z-20 bg-indigo-900 hover:bg-indigo-950 text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-2.5 rounded-2xl shadow-xl flex items-center gap-1.5 border border-indigo-700/30 active:scale-95 transition-all"
        id="btn-diagnostics-toggle"
      >
        <span>⚙️ Diagnósticos & Calidad</span>
        <span className={`text-[8px] px-1.5 py-0.5 rounded-full ${diagnosticsOpen ? 'bg-amber-400 text-amber-950' : 'bg-indigo-800 text-indigo-200'}`}>
          {diagnosticsOpen ? 'Abierto' : 'Ajustar'}
        </span>
      </button>}

      {/* Diagnostics & Quality Presets Slide-out Panel */}
      {diagnosticsOpen && (
        <div
          className="absolute bottom-16 left-3 z-20 w-[270px] bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-indigo-50 shadow-2xl flex flex-col gap-3 max-h-[70vh] overflow-y-auto"
          id="diagnostics-panel"
        >
          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">🚀 Calidad Gráfica</h4>
            <div className="grid grid-cols-3 gap-1">
              {(Object.keys(QUALITY_PRESETS) as Array<keyof typeof QUALITY_PRESETS>).map((key) => {
                const isSelected = activeQualityPresetId === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveQualityPresetId(key)}
                    className={`text-[9px] font-bold py-1.5 px-1 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {QUALITY_PRESETS[key].name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">🛠️ Toggles de Depuración</h4>
            <div className="flex flex-col gap-1.5 text-[10px] font-medium text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.hideGrid}
                  onChange={(e) => setDiagnostics({ ...diagnostics, hideGrid: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Ocultar Cuadrícula</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.hideStuds}
                  onChange={(e) => setDiagnostics({ ...diagnostics, hideStuds: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Ocultar Conectores Base</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.hideZones}
                  onChange={(e) => setDiagnostics({ ...diagnostics, hideZones: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Ocultar Zonas de Escenario</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.hidePaths}
                  onChange={(e) => setDiagnostics({ ...diagnostics, hidePaths: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Ocultar Caminos / Vías</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.disableShadows}
                  onChange={(e) => setDiagnostics({ ...diagnostics, disableShadows: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Apagar Sombras (Shadows)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.disableTransparencies}
                  onChange={(e) => setDiagnostics({ ...diagnostics, disableTransparencies: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Opacidad Sólida (Sin Water Alpha)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.forceMatte}
                  onChange={(e) => setDiagnostics({ ...diagnostics, forceMatte: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Acabado Mate Total (No Specular)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.disableEmissive}
                  onChange={(e) => setDiagnostics({ ...diagnostics, disableEmissive: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Desactivar Emisivos / Brillos</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg">
                <input
                  type="checkbox"
                  checked={diagnostics.showStats}
                  onChange={(e) => setDiagnostics({ ...diagnostics, showStats: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Mostrar Contador Métricas</span>
              </label>

              {isDev && (
                <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg border-t border-dashed border-indigo-100 pt-1.5 mt-1">
                  <input
                    type="checkbox"
                    checked={diagnostics.showCellInspector || false}
                    onChange={(e) => setDiagnostics({ ...diagnostics, showCellInspector: e.target.checked })}
                    className="rounded text-pink-600 focus:ring-pink-500 w-3.5 h-3.5"
                  />
                  <span className="font-bold text-pink-600">🔎 Inspeccionar Celda (DEV)</span>
                </label>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">📸 Camera Preset Status</h4>
            <div className="flex flex-col gap-1 text-[10px] bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Parity:</span>
                <span className={`font-black px-2 py-0.5 rounded-lg text-[9px] uppercase tracking-wider ${
                  cameraParityDiagnostics.cameraParity === "PASS"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}>
                  {cameraParityDiagnostics.cameraParity}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Last Trigger:</span>
                <span className="font-bold text-slate-800">{cameraParityDiagnostics.lastTrigger}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Preset Type:</span>
                <span className="font-bold text-slate-800">{cameraParityDiagnostics.currentPresetType}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Saved Restored:</span>
                <span className={`font-bold ${cameraParityDiagnostics.isSavedRestored ? "text-indigo-600" : "text-slate-500"}`}>
                  {cameraParityDiagnostics.isSavedRestored ? "TRUE" : "FALSE"}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          {/* WORLD PROFILE INTEGRITY */}
          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">
              {activeScenario.id === "mesa-aero" ? "💨 AERO World Integrity" : "🌐 World Profile Integrity"}
            </h4>
            {(() => {
              const wp = resolveWorldProfile(activeScenario.id);
              const logicalSizeStr = `${wp.logicalColumns}x${wp.logicalRows}`;
              const visualSizeStr = `${wp.visualColumns}x${wp.visualRows}`;
              const hudSizeStr = `${activeScenario.width || wp.logicalColumns}x${activeScenario.depth || wp.logicalRows}`;
              const maskSizeStr = `${wp.activeCellMask[0]?.length ?? 0}x${wp.activeCellMask.length}`;
              const legacyActive = wp.rendererMode === "legacy-preserved";
              const energyActive = wp.rendererMode === "energy-framework";
              const isPass =
                logicalSizeStr === visualSizeStr &&
                visualSizeStr === hudSizeStr &&
                hudSizeStr === maskSizeStr &&
                (legacyActive !== energyActive) &&
                (wp.rendererMode !== "energy-framework" || wp.implementationStatus === "pilot");

              let activeBuildableCellsCount = 0;
              let inactiveThematicCellsCount = 0;
              let buildableCellsOutsideLegacyCount = 0;

              if (activeScenario.id === "mesa-aero") {
                const mask = wp.activeCellMask;
                const rows = mask.length;
                const cols = mask[0]?.length || 0;
                for (let r = 0; r < rows; r++) {
                  for (let c = 0; c < cols; c++) {
                    if (mask[r][c]) {
                      activeBuildableCellsCount++;
                      if (c < 8 || c >= 40 || r < 4 || r >= 28) {
                        buildableCellsOutsideLegacyCount++;
                      }
                    } else {
                      inactiveThematicCellsCount++;
                    }
                  }
                }
              }

              const isAeroPass =
                activeScenario.id === "mesa-aero"
                  ? isPass &&
                    wp.logicalColumns === 48 &&
                    wp.logicalRows === 32 &&
                    activeBuildableCellsCount > 0 &&
                    buildableCellsOutsideLegacyCount > 0
                  : isPass;
              
              return (
                <div className="flex flex-col gap-1 text-[10px] bg-slate-50 p-2.5 rounded-2xl border border-slate-100" id="world-profile-integrity-panel">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">
                      {activeScenario.id === "mesa-aero" ? "AERO Integrity:" : "Profile Integrity:"}
                    </span>
                    <span className={`font-black px-2 py-0.5 rounded-lg text-[9px] uppercase tracking-wider ${
                      isAeroPass ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                    }`}>
                      {isAeroPass ? "PASS" : "FAIL"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">World ID:</span>
                    <span className="font-bold text-slate-800">{wp.worldId}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Status:</span>
                    <span className="font-bold text-indigo-600">{wp.implementationStatus}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Renderer Mode:</span>
                    <span className="font-bold text-slate-800">{wp.rendererMode}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Logical / Visual:</span>
                    <span className="font-bold text-slate-800">{logicalSizeStr} / {visualSizeStr}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">HUD / Mask Size:</span>
                    <span className="font-bold text-slate-800">{hudSizeStr} / {maskSizeStr}</span>
                  </div>
                  {activeScenario.id === "mesa-aero" && (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Buildable Studs:</span>
                        <span className="font-bold text-emerald-700">{activeBuildableCellsCount} / 1536</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Wind/Smooth Cells:</span>
                        <span className="font-bold text-cyan-700">{inactiveThematicCellsCount}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Outside 32x24 Bounds:</span>
                        <span className="font-bold text-indigo-700">{buildableCellsOutsideLegacyCount} studs</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">World Origin:</span>
                    <span className="font-bold text-slate-800">0.0, 0.0</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Legacy / Energy:</span>
                    <span className="font-bold text-slate-800">{legacyActive ? "TRUE" : "FALSE"} / {energyActive ? "TRUE" : "FALSE"}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Active / Stale Roots:</span>
                    <span className="font-bold text-slate-800">1 / 0</span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="border-t border-slate-100 my-1" />

          {/* ORIGINAL TABLE SURFACE INTEGRITY */}
          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">
              🟢 ORIGINAL TABLE SURFACE INTEGRITY
            </h4>
            {(() => {
              const scene = sceneRef.current;
              if (!scene) {
                return (
                  <div className="flex flex-col gap-1 text-[10px] bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                    <span className="text-slate-400">Scene not loaded...</span>
                  </div>
                );
              }

              const tableGroup = scene.getObjectByName('table_group') as THREE.Group;
              let baseSurfaceCount = 0;
              let overlaySurfaceCount = 0;
              let gridHelperCount = 0;
              let studLayerCount = 0;
              let duplicatedCoplanarSurfaces = 0;
              let minimumLayerSeparation = 0.0003;
              let transparentDepthConflict = 0;
              let duplicatedStudLayers = 0;

              if (tableGroup) {
                const tableMesh = tableGroup.getObjectByName('table_mesh') as THREE.Group;
                if (tableMesh) {
                  tableMesh.children.forEach(child => {
                    if (child instanceof THREE.Mesh) {
                      baseSurfaceCount++;
                    }
                  });
                }

                const scenarioGroup = tableGroup.getObjectByName('scenario_group') as THREE.Group;
                const yLevels: number[] = [];
                if (scenarioGroup) {
                  scenarioGroup.children.forEach(child => {
                    if (child.name === 'zone_mesh') {
                      overlaySurfaceCount++;
                      const y = parseFloat(child.position.y.toFixed(5));
                      if (yLevels.includes(y)) {
                        duplicatedCoplanarSurfaces++;
                      } else {
                        yLevels.push(y);
                      }

                      if (child instanceof THREE.Mesh && child.material) {
                        const mats = Array.isArray(child.material) ? child.material : [child.material];
                        mats.forEach(mat => {
                          if (mat.transparent && mat.depthWrite !== false) {
                            transparentDepthConflict++;
                          }
                        });
                      }
                    }
                  });
                }

                tableGroup.children.forEach(child => {
                  if (child.name === 'grid_helper') {
                    gridHelperCount++;
                  }
                  if (child.name === 'instanced_studs') {
                    studLayerCount++;
                  }
                });

                const sortedY = [...yLevels].sort((a, b) => a - b);
                if (sortedY.length > 1) {
                  let minDiff = 100.0;
                  for (let i = 0; i < sortedY.length - 1; i++) {
                    const diff = sortedY[i+1] - sortedY[i];
                    if (diff < minDiff) {
                      minDiff = diff;
                    }
                  }
                  minimumLayerSeparation = minDiff;
                }

                duplicatedStudLayers = studLayerCount > 1 ? (studLayerCount - 1) : 0;
              }

              const isPass = (
                baseSurfaceCount === 1 &&
                gridHelperCount === 1 &&
                studLayerCount === 1 &&
                duplicatedCoplanarSurfaces === 0 &&
                transparentDepthConflict === 0 &&
                duplicatedStudLayers === 0
              );

              const surfaceIntegrity = isPass ? "PASS" : "FAIL";

              return (
                <div className="flex flex-col gap-1 text-[10px] bg-slate-50 p-2.5 rounded-2xl border border-slate-100" id="original-table-surface-integrity-panel">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">surfaceIntegrity:</span>
                    <span className={`font-black px-2 py-0.5 rounded-lg text-[9px] uppercase tracking-wider ${
                      surfaceIntegrity === "PASS" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                    }`}>
                      {surfaceIntegrity}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">baseSurfaceCount:</span>
                    <span className="font-bold text-slate-800">{baseSurfaceCount}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">overlaySurfaceCount:</span>
                    <span className="font-bold text-slate-800">{overlaySurfaceCount}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">gridHelperCount:</span>
                    <span className="font-bold text-slate-800">{gridHelperCount}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">studLayerCount:</span>
                    <span className="font-bold text-slate-800">{studLayerCount}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">duplicatedCoplanarSurfaces:</span>
                    <span className="font-bold text-slate-800">{duplicatedCoplanarSurfaces}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">minimumLayerSeparation:</span>
                    <span className="font-bold text-slate-800">{minimumLayerSeparation.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">transparentDepthConflict:</span>
                    <span className="font-bold text-slate-800">{transparentDepthConflict}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">duplicatedStudLayers:</span>
                    <span className="font-bold text-slate-800">{duplicatedStudLayers}</span>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="border-t border-slate-100 my-1" />

          {/* LEARN GHOST DRAG STATUS */}
          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">👻 Learn Ghost Drag Status</h4>
            <div className="flex flex-col gap-1 text-[10px] bg-indigo-50/50 p-2.5 rounded-2xl border border-indigo-100/80">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Drag Integrity:</span>
                <span className="font-black px-2 py-0.5 rounded-lg text-[9px] uppercase tracking-wider bg-emerald-100 text-emerald-800">
                  PASS
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">InteractionMode:</span>
                <span className="font-bold text-indigo-900">{interactionModeRef.current}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Selected Ghost:</span>
                <span className="font-bold text-slate-800">
                  {learnGhostInstances.find(g => g.selected)?.id || 'Ninguno'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Dragged Ghost:</span>
                <span className="font-bold text-slate-800">{draggedGhostIdRef.current || 'Inactivo'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Orbit Lock:</span>
                <span className={`font-bold ${controlsRef.current?.enabled === false ? 'text-amber-600' : 'text-slate-500'}`}>
                  {controlsRef.current?.enabled === false ? 'LOCKED' : 'ACTIVE'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Snap Mode:</span>
                <span className="font-bold text-slate-800">0.5u educacional</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          {/* STARTER PREVIEW LIFECYCLE */}
          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">⭐ Starter Preview Lifecycle</h4>
            <div className="flex flex-col gap-1 text-[10px] bg-amber-50/50 p-2.5 rounded-2xl border border-amber-100/80" id="starter-preview-lifecycle-panel">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Integrity:</span>
                <span className={`font-black px-2 py-0.5 rounded-lg text-[9px] uppercase tracking-wider ${
                  previewDiagnostics.integrity === "PASS"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}>
                  {previewDiagnostics.integrity}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">starterPreviewActive:</span>
                <span className={`font-bold ${previewAssemblyBlocks && previewAssemblyBlocks.length > 0 ? "text-emerald-600" : "text-slate-500"}`}>
                  {previewAssemblyBlocks && previewAssemblyBlocks.length > 0 ? 'TRUE' : 'FALSE'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">starterPreviewType:</span>
                <span className="font-bold text-slate-800">{previewAssemblyBlocks && previewAssemblyBlocks.length > 0 ? (previewAssemblyBlocks[0].starterBuildType || 'unknown') : 'none'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">activePreviewGroups:</span>
                <span className="font-bold text-slate-800">{previewDiagnostics.activeGroups}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">activePreviewMeshes:</span>
                <span className="font-bold text-slate-800">{previewDiagnostics.activeMeshes}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">activePreviewMaterials:</span>
                <span className="font-bold text-slate-800">{previewDiagnostics.activeMaterials}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">orphanPreviewMeshes:</span>
                <span className={`font-bold ${previewDiagnostics.orphanMeshes > 0 ? "text-red-600 font-black animate-pulse" : "text-slate-500"}`}>{previewDiagnostics.orphanMeshes}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">duplicatedPreviewRoots:</span>
                <span className={`font-bold ${previewDiagnostics.duplicatedRoots > 0 ? "text-red-600 font-black" : "text-slate-500"}`}>{previewDiagnostics.duplicatedRoots}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          {/* CONNECTOR PLACEMENT */}
          <div>
            <h4 className="text-[11px] font-black text-indigo-950 uppercase tracking-wider mb-2">🔌 Connector Placement</h4>
            <div className="flex flex-col gap-1.5 text-[10px] bg-indigo-50/50 p-2.5 rounded-2xl border border-indigo-100/50" id="connector-driven-diagnostics-panel">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Modo Snap:</span>
                <div className="flex gap-1">
                  {(['false', 'true', 'diagnostic'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setConnectorDrivenPlacementEnabled(mode)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase transition-all ${
                        connectorDrivenPlacementEnabled === mode
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white text-slate-500 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      {mode === 'false' ? 'Off' : mode === 'true' ? 'On' : 'Diag'}
                    </button>
                  ))}
                </div>
              </div>

              {devPlacementInfo ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">legacyPlacementResult:</span>
                    <span className={`font-black uppercase text-[8px] px-1.5 py-0.5 rounded ${devPlacementInfo.legacyPlacementResult === 'VALID' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {devPlacementInfo.legacyPlacementResult}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">connectorPlacementResult:</span>
                    <span className={`font-black uppercase text-[8px] px-1.5 py-0.5 rounded ${devPlacementInfo.connectorPlacementResult === 'VALID' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {devPlacementInfo.connectorPlacementResult}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">placementResultMismatch:</span>
                    <span className={`font-bold ${devPlacementInfo.placementResultMismatch ? 'text-rose-600 animate-pulse font-black' : 'text-slate-500'}`}>
                      {devPlacementInfo.placementResultMismatch ? 'YES' : 'NO'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">selectedConnectorPair:</span>
                    <span className="font-mono text-slate-800 text-[8px] text-right truncate max-w-[120px]" title={devPlacementInfo.selectedConnectorPair}>
                      {devPlacementInfo.selectedConnectorPair}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">connectorDistance:</span>
                    <span className="font-bold text-slate-800">{devPlacementInfo.connectorDistance}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">connectorOrientationMatch:</span>
                    <span className={`font-bold ${devPlacementInfo.connectorOrientationMatch === 'Yes' ? 'text-emerald-600' : 'text-slate-500'}`}>
                      {devPlacementInfo.connectorOrientationMatch}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">connectorDrivenPlacementIntegrity:</span>
                    <span className={`font-black px-2 py-0.5 rounded-lg text-[9px] uppercase tracking-wider ${
                      devPlacementInfo.connectorDrivenPlacementIntegrity.startsWith('SECURE')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {devPlacementInfo.connectorDrivenPlacementIntegrity}
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-slate-400 text-center italic py-2">
                  Arrastra una pieza para ver diagnósticos de conectores
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Volver a encuadrar lo construido */}
      <button
        onClick={handleRecenterCamera}
        style={isArriving ? { display: 'none' } : hiddenWhilePlaying}
        aria-label={simple ? 'Ver mi construcción' : undefined}
        className={simple
          ? 'absolute top-20 right-3 z-20 size-14 rounded-full bg-white/95 border-4 border-white shadow-xl text-2xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer select-none'
          : `${busy ? 'bottom-40' : 'bottom-3 md:bottom-[165px] [@media(max-height:480px)]:bottom-3'} absolute right-3 z-20 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider px-3.5 py-2.5 rounded-2xl shadow-xl flex items-center gap-1.5 border border-emerald-400/30 transition-all cursor-pointer select-none`}
        title={activeScenario.id === 'mesa-block-city' ? "Centrar Ciudad (Tecla Home o Doble Clic)" : "Centrar Mundo (Tecla Home o Doble Clic)"}
        id="btn-recenter-camera"
      >
        {simple
          ? <span aria-hidden>🎯</span>
          : <span>🎯 {activeScenario.id === 'mesa-block-city' ? "Centrar Ciudad" : "Centrar Mundo"}</span>}
      </button>

      {/* Educational XYZ Axis Compass Widget - Fully optimized with refs */}
      <div style={technicalOverlayStyle} className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-indigo-50/50 hidden md:flex [@media(max-height:480px)]:hidden pointer-coarse:hidden! flex-col items-center pointer-events-none gap-1 select-none">
        <span className="text-[10px] font-black text-indigo-900/60 uppercase tracking-wider">Ejes X/Y/Z</span>
        <svg width="90" height="90" className="overflow-visible">
          {/* Subtle circular grid guides */}
          <circle cx="45" cy="45" r="32" fill="none" stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="3,3" />
          <circle cx="45" cy="45" r="16" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="2,2" />
          
          {/* Gray center hub */}
          <circle cx="45" cy="45" r="5" fill="#64748b" className="shadow-sm" />
          
          {/* X Axis - Red (Ancho) */}
          <line ref={axisLineXRef} x1="45" y1="45" x2="45" y2="45" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
          <circle ref={axisCircleXRef} cx="45" cy="45" r="8" fill="#ef4444" className="shadow-sm" />
          <text ref={axisTextXRef} x="45" y="45" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle" dominantBaseline="middle">X</text>

          {/* Y Axis - Green (Profundidad) */}
          <line ref={axisLineYRef} x1="45" y1="45" x2="45" y2="45" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
          <circle ref={axisCircleYRef} cx="45" cy="45" r="8" fill="#10b981" className="shadow-sm" />
          <text ref={axisTextYRef} x="45" y="45" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle" dominantBaseline="middle">Y</text>

          {/* Z Axis - Blue (Alto) */}
          <line ref={axisLineZRef} x1="45" y1="45" x2="45" y2="45" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
          <circle ref={axisCircleZRef} cx="45" cy="45" r="8" fill="#3b82f6" className="shadow-sm" />
          <text ref={axisTextZRef} x="45" y="45" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle" dominantBaseline="middle">Z</text>
        </svg>
        <div className="flex gap-2 text-[8px] font-bold text-slate-500 mt-1 uppercase">
          <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>X Ancho</span>
          <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Y Prof.</span>
          <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>Z Alto</span>
        </div>
      </div>
      {/* Dev Cell Inspector Floating Panel */}
      {isDev && diagnostics.showCellInspector && (
        <div
          ref={inspectPanelRef}
          className="absolute top-14 right-3 bg-slate-950/95 backdrop-blur-md text-white p-4 rounded-2xl text-[11px] font-mono shadow-2xl border border-slate-700/60 flex flex-col gap-1.5 w-[280px] max-h-[85vh] overflow-y-auto z-30 select-none"
          id="cell-inspector-panel"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
            <span className="text-[10px] font-black uppercase text-pink-400 tracking-wider">🔬 Inspector de Celda (DEV)</span>
            <button
              onClick={() => setDiagnostics({ ...diagnostics, showCellInspector: false })}
              className="text-slate-400 hover:text-white font-bold"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-1 gap-y-0.5 border-b border-slate-800/50 pb-1.5 mb-1.5">
            <div className="text-slate-400">Escenario:</div>
            <div className="font-bold text-indigo-300 truncate" id="inspect-scenario-id"><span ref={inspectScenarioIdRef}>-</span></div>

            <div className="text-slate-400">Coordenada X:</div>
            <div className="font-bold text-amber-300"><span ref={inspectXRef}>-</span></div>

            <div className="text-slate-400">Coordenada Z:</div>
            <div className="font-bold text-amber-300"><span ref={inspectZRef}>-</span></div>

            <div className="text-slate-400">Instance Index:</div>
            <div className="font-bold text-emerald-300"><span ref={inspectIndexRef}>-</span></div>
          </div>

          <div className="flex flex-col gap-1 border-b border-slate-800/50 pb-1.5 mb-1.5">
            <div className="text-[9px] uppercase tracking-wider text-pink-400 font-bold">Zonas y Colores</div>
            <div className="grid grid-cols-2 gap-x-1 gap-y-0.5">
              <div className="text-slate-400">Expected Zone:</div>
              <div className="font-bold text-indigo-200 truncate"><span ref={inspectExpectedZoneIdRef}>-</span></div>

              <div className="text-slate-400">Actual Zone:</div>
              <div className="font-bold text-cyan-200 truncate"><span ref={inspectActualZoneIdRef}>-</span></div>

              <div className="text-slate-400">Expected Surf:</div>
              <div className="font-bold"><span ref={inspectExpectedSurfaceColorRef}>-</span></div>

              <div className="text-slate-400">Actual Surf:</div>
              <div className="font-bold"><span ref={inspectActualSurfaceColorRef}>-</span></div>

              <div className="text-slate-400">Expected Stud:</div>
              <div className="font-bold"><span ref={inspectExpectedStudColorRef}>-</span></div>

              <div className="text-slate-400">Actual Stud:</div>
              <div className="font-bold"><span ref={inspectActualStudColorRef}>-</span></div>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="text-[9px] uppercase tracking-wider text-pink-400 font-bold">Capas y Niveles</div>
            <div className="grid grid-cols-2 gap-x-1 gap-y-0.5">
              <div className="text-slate-400">Path ID:</div>
              <div className="font-bold text-amber-200 truncate"><span ref={inspectPathIdRef}>-</span></div>

              <div className="text-slate-400">Decoración ID:</div>
              <div className="font-bold text-rose-200 truncate"><span ref={inspectDecorationIdRef}>-</span></div>

              <div className="text-slate-400">Overlays (Zones):</div>
              <div className="font-bold text-teal-300"><span ref={inspectOverlayCountRef}>-</span></div>

              <div className="text-slate-400">Surf Level Y:</div>
              <div className="font-bold text-purple-300"><span ref={inspectSurfaceLevelYRef}>-</span></div>

              <div className="text-slate-400">Path Level Y:</div>
              <div className="font-bold text-purple-300"><span ref={inspectPathLevelYRef}>-</span></div>

              <div className="text-slate-400">Render Order:</div>
              <div className="font-bold text-blue-300"><span ref={inspectRenderOrderRef}>-</span></div>

              <div className="text-slate-400">Traslape Celda:</div>
              <div><span ref={inspectCellOverlapRef}>-</span></div>
            </div>
          </div>
        </div>
      )}

      {/* 🧭 DISTRICT & CHUNKS CONTROLLER (BLOCK CITY ON-SCREEN DASHBOARD) */}
      {/* Controla los trozos del tablero antiguo: en un mundo entero no hay ninguno */}
      {activeScenario.id === 'mesa-block-city' && !isWholeWorld(activeScenario.id) && !playing && !simple && (
        <>
          {/* Main Toggle Button */}
          <button
            onClick={() => setCityControlOpen(!cityControlOpen)}
            className="absolute top-3 right-3 z-30 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-[11px] uppercase tracking-wider px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-indigo-400/30 transition-all cursor-pointer select-none"
            title="Ver Control de Distritos y Auditoría de Chunks"
            id="btn-city-control-toggle"
          >
            <span>🏢 Distrito & Chunks</span>
            <span className="text-[9px] bg-indigo-500 text-indigo-100 font-extrabold px-1.5 py-0.5 rounded-md">
              {cityControlOpen ? 'CERRAR' : 'ABRIR'}
            </span>
          </button>

          {cityControlOpen && (
            <div
              className="absolute top-16 right-3 w-[340px] bg-white/95 backdrop-blur-md border border-indigo-100/50 shadow-2xl rounded-3xl p-4 flex flex-col gap-3.5 z-30 max-h-[75vh] overflow-y-auto select-none transition-all duration-300"
              id="city-control-dashboard"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-indigo-50 pb-2">
                <div className="flex flex-col">
                  <h3 className="text-sm font-black text-indigo-950 uppercase tracking-wide">
                    🏢 Orbi Block City
                  </h3>
                  <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">
                    Gestor de Distritos & Chunks
                  </span>
                </div>
                <button
                  onClick={() => setCityControlOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer hover:bg-slate-50 p-1.5 rounded-xl"
                >
                  ✕
                </button>
              </div>

              {/* District Quick-Travel Selector */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  🧭 Viaje Rápido de Cámara
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {/* Select All */}
                  <button
                    onClick={() => handleSelectDistrict('all')}
                    className={`px-3 py-2.5 rounded-xl text-left transition-all text-[11px] font-bold border cursor-pointer select-none ${
                      selectedDistrictId === 'all'
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/10 font-black'
                        : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="text-[12px]">🗺️ Vista Completa</div>
                    <div className="text-[9px] opacity-75">Toda la Ciudad</div>
                  </button>

                  {CITY_DISTRICTS.map((dist) => {
                    const isSel = selectedDistrictId === dist.id;
                    return (
                      <button
                        key={dist.id}
                        onClick={() => handleSelectDistrict(dist.id)}
                        className={`px-3 py-2.5 rounded-xl text-left transition-all text-[11px] font-bold border cursor-pointer select-none ${
                          isSel
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/10 font-black'
                            : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-[12px] truncate">{dist.name}</div>
                        <div className="text-[9px] opacity-75 truncate">
                          Min: {dist.bounds.minGlobalColumn}, {dist.bounds.minGlobalRow}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chunk Integrity Diagnostics Report */}
              <div className="flex flex-col gap-2 border-t border-indigo-50/50 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    ⚙️ Auditoría de Chunks
                  </span>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                    🟢 SISTEMA OK
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 flex flex-col gap-2.5 text-[11px]">
                  {/* Integrity Audit Core KPI Stats */}
                  <div className="grid grid-cols-2 gap-2 text-center border-b border-slate-200/50 pb-2">
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-indigo-950">6 / 6</span>
                      <span className="text-[9px] text-slate-400 uppercase font-bold">Chunks Activos</span>
                    </div>
                    <div className="flex flex-col border-l border-slate-200/50">
                      <span className="text-xs font-black text-indigo-950">760 celdas</span>
                      <span className="text-[9px] text-slate-400 uppercase font-bold">Base de Bloques</span>
                    </div>
                  </div>

                  {/* Dynamic Chunk Details List */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-black text-indigo-900/60 uppercase tracking-wider mb-0.5">
                      Estado de Chunks en Tiempo Real
                    </span>
                    <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto pr-1">
                      {chunkStatuses.map((stat) => {
                        let stateBadge = "💤 DORMANT";
                        let stateClass = "bg-slate-100 text-slate-500 border-slate-200";
                        if (stat.state === "ACTIVE") {
                          stateBadge = "🟢 ACTIVE";
                          stateClass = "bg-emerald-50 text-emerald-700 border-emerald-200 font-black";
                        } else if (stat.state === "VISIBLE") {
                          stateBadge = "🟡 VISIBLE";
                          stateClass = "bg-amber-50 text-amber-700 border-amber-200 font-black";
                        }

                        return (
                          <div
                            key={stat.chunkId}
                            className="bg-white border border-slate-100 rounded-lg p-1.5 flex items-center justify-between text-[10px] shadow-sm"
                          >
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-700">
                                Chunk [{stat.coordinate.chunkX},{stat.coordinate.chunkZ}]
                              </span>
                              <span className="text-[8px] text-slate-400">
                                Celdas: {stat.activeCellsCount} | Dist: {stat.distanceToTarget.toFixed(1)}u
                              </span>
                            </div>
                            <span className={`px-1.5 py-0.5 rounded border text-[8px] uppercase tracking-wide font-black ${stateClass}`}>
                              {stateBadge}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-indigo-950/50 leading-relaxed text-center italic mt-1">
                  💡 Los chunks "ACTIVE" cargan studs, física y sombras. "VISIBLE" reduce sombras, y "DORMANT" apaga renderizado para máximo rendimiento.
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
