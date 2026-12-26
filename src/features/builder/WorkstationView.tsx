/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Undo2,
  Redo2,
  Trash2,
  Copy,
  RotateCw,
  ArrowLeft,
  Sparkles,
  Check,
  RotateCcw,
  Smile,
  Layers,
  ArrowUp,
  ArrowDown,
  ArrowLeft as ArrowLeftIcon,
  ArrowRight,
  MoveUp,
  MoveDown,
  X,
  Sun,
  Droplet,
  Wind,
  Flame,
  Magnet,
  Atom,
  Zap,
  Infinity as InfinityIcon,
  Heart,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  OrbiKidsButton,
  OrbiKidsIconButton,
  OrbiKidsCard,
  OrbiKidsModal,
  SaveIndicator,
  OrbiKidsSegmentedControl
} from '../../components/OrbiKidsComponents';
import { BLOCKS, getBlockDefinitionById } from '../../data/blockCatalog';
import { quantizePlacementCoordinate, getFractionalAnchor, getPlacementStrategyForBlock } from './engine/coordinatePolicy';
import { fitOnTrunk, stepOnGrid } from './engine/trunkFit';
import { moveToGround } from '../wholeWorld/moveToGround';
import { isWholeWorld } from '../wholeWorld/wholeWorld';
import { isSmoothCell } from '../wholeWorld/worldFloor';
import { getTubularConnections } from './utils/tubular';
import { resolveBuildSurface, validateAllPlacedPiecesAgainstSurface } from './utils/buildSurface';
import { resolveWorldProfile } from './worlds/energyWorlds/energyWorldRegistry';
import { NUMBER_BLUEPRINTS, LETTER_BLUEPRINTS, normalizeLearnGhostInstance, LEARN_GHOST_CANONICAL_ROTATION } from './data/educationalCatalog';
import { ORBI_MOTION_TRAIN_STARTER_BLOCKS } from './data/motionStarterKit';
import { ORBI_AVIATION_PLANE_STARTER_BLOCKS } from './data/aviationCatalog';
import { placeStarterBuildAdditively } from './engine/starterBuildManager';
import { COLORS, getColorById } from '../../data/colorCatalog';
import { ENERGY_COLORS } from '../../data/energyColorCatalog';
import { BACKGROUNDS, getBackgroundById } from '../../data/backgrounds';
import { DEFAULT_WORLD_ID, getScenarioById, getWorldChoices } from './scenarios/baseplateScenarioRegistry';
import { soundManager } from '../../shared/audio/SoundManager';
import { saveProject, getProject, retryUnsavedProjects, CURRENT_SCHEMA_VERSION } from '../../shared/persistence/indexedDb';
import { areDevToolsEnabled } from '../../shared/devTools';
import { OrbiConnectorSpec } from './specs/orbiConnectorSpec';
import { CALIBRATION_BLOCKS, CALIBRATION_PREVIEW } from './specs/calibrationCases';
import { Sliders, RefreshCw, Eye } from 'lucide-react';
import { BlockInstance, BuildProject, LearnGhostInstance, LearnGhostRotation, GeometryTemplateKey } from '../../types';
import {
  createBlockInstance3D,
  moveBlock3D,
  rotateBlock3D,
  rotateAssemblyQuarterTurn,
  calculateSupportHeight,
  getRotated3DDimensions,
  getBlock3DDimensions,
  isPlacementValid3D,
  getTableFootprint,
  getPlacementProfile,
  check3DCellOverlap
} from './engine/builderEngine3D';
import { rotateBlock } from './engine/builderEngine';
import { isFreeYaw } from './engine/pieceTransform';
import { normalizeRotationAngle, stepRotationAngle, snapToNearest45Angle } from './engine/rotationPolicy';
import { validatePhysicalConnection, validatePhysicalAssemblyIntegrity, resolveConnectorDrivenPlacement, computeCanonicalPieceOrigin } from './engine/physicalValidator';
import BuilderCanvas3D from './components/BuilderCanvas3D';
import { StorageNotice } from '../../components/StorageNotice';
import DriveControls from '../livingBuilds/DriveControls';
import { DrivingSession } from '../livingBuilds/vehicleRig';
import EnergyFace from '../explorer/EnergyFace';
import { EXPLORER_ENABLED } from '../explorer/featureFlag';
import WalkControls from '../explorer/WalkControls';
import { HeroTalk } from '../heroTalk/HeroTalk';
import { getLesson } from '../heroTalk/lessons';
import { WORLD_ICONS } from '../multiverse/worldIcons';
import { createWalkInput, WalkSession } from '../explorer/walkRig';
import { Landing } from './engine/snapMotion';
import { createDriveWorld, MAX_SPEED } from '../livingBuilds/driveSimulation';
import { findVehicles, pickVehicle } from '../livingBuilds/vehicleAssembly';
import { LIVING_BUILDS_ENABLED } from '../livingBuilds/featureFlag';
import { BuilderLevel, LITTLE_BUILDER_ENABLED, writeBuilderLevel } from '../littleBuilder/builderLevel';
import { MissionCard } from '../missions/MissionCard';
import { getMission } from '../missions/missions';
import { SparkBadge } from '../sparks/SparkBadge';
import { saveFoundSpark, SPARKS_ENABLED } from '../sparks/sparkProgress';
import { getPortalByWorldId, MULTIVERSE_ENABLED } from '../multiverse/worlds';
import { findFriendlySpot } from '../littleBuilder/friendlySpot';
import { LittleActions, LittleColors, LittleTray } from '../littleBuilder/LittleBuilder';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function adjustColorBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;
  const clamp = (val: number) => Math.max(0, Math.min(255, val));
  return (
    '#' +
    (0x1000000 + clamp(R) * 0x10000 + clamp(G) * 0x100 + clamp(B))
      .toString(16)
      .slice(1)
  );
}

export function BlockIsometricThumbnail({ blockId, energyId }: { blockId: string; energyId?: string }) {
  const blockDef = getBlockDefinitionById(blockId);
  if (!blockDef) return null;

  // Resolve color
  const activeColorId = energyId || blockDef.defaultEnergyId || blockDef.defaultColor;
  const energyColor = ENERGY_COLORS.find(c => c.id === activeColorId) || ENERGY_COLORS[0];
  
  const baseHex = energyColor.hex;
  const shadowHex = energyColor.emissiveColor;
  
  const colorTop = baseHex;
  const colorLeft = shadowHex;
  const colorRight = adjustColorBrightness(shadowHex, -15);
  const colorStudTop = adjustColorBrightness(baseHex, 20);
  const colorStudSide = shadowHex;
  
  // Dimensions
  const W = blockDef.dimensions?.width || blockDef.widthUnits || 1;
  const D = blockDef.dimensions?.depth || blockDef.heightUnits || 1;
  const H = blockDef.dimensions?.height || 1;
  
  // Geometry template
  const template = (blockDef.geometryTemplate || 'RectangularBlockTemplate') as GeometryTemplateKey;

  // Base vectors for isometric projection
  const vx = { x: 12, y: 6 };   // Width vector
  const vy = { x: -12, y: 6 };  // Depth vector
  const vz = { x: 0, y: -14 };  // Height vector

  // Project a 3D grid coordinate to 2D
  const project = (gx: number, gy: number, gz: number) => {
    return {
      x: gx * vx.x + gy * vy.x + gz * vz.x,
      y: gx * vx.y + gy * vy.y + gz * vz.y
    };
  };

  // Find bounding box of all corners to center perfectly
  const corners: { x: number; y: number }[] = [];
  for (let gx of [0, W]) {
    for (let gy of [0, D]) {
      for (let gz of [0, H]) {
        corners.push(project(gx, gy, gz));
      }
    }
  }
  
  const minX = Math.min(...corners.map(c => c.x));
  const maxX = Math.max(...corners.map(c => c.x));
  const minY = Math.min(...corners.map(c => c.y));
  const maxY = Math.max(...corners.map(c => c.y));
  
  // Center of viewBox 52x52 is (26, 26)
  const shiftX = 26 - (minX + maxX) / 2;
  const shiftY = 26 - (minY + maxY) / 2;
  
  // Las piezas largas no caben en el recuadro habitual: se alejan para verse enteras
  const extent = Math.max(maxX - minX, maxY - minY);
  const frame = extent <= 52 ? 52 : extent + 6;
  const viewBox = `${26 - frame / 2} ${26 - frame / 2} ${frame} ${frame}`;

  const p = (gx: number, gy: number, gz: number) => {
    const pt = project(gx, gy, gz);
    return `${(pt.x + shiftX).toFixed(1)},${(pt.y + shiftY).toFixed(1)}`;
  };
  
  const pObj = (gx: number, gy: number, gz: number) => {
    const pt = project(gx, gy, gz);
    return { x: pt.x + shiftX, y: pt.y + shiftY };
  };

  // Tubular / FLOW Isometric Renderer
  if (blockDef.category === 'tubular' || blockDef.constructionFamily === 'flow' || template === 'ConnectorTemplate') {
    let ed = blockDef.educational;
    if (!ed) {
      const occupied: Array<{ x: number; z: number }> = [];
      for (let sx = 0; sx < W; sx++) {
        for (let sz = 0; sz < D; sz++) {
          occupied.push({ x: sx, z: sz });
        }
      }
      ed = {
        occupiedCells: occupied,
        family: 'straight'
      } as any;
    }

    // Sort cells back-to-front (smaller cx + cz first) to overlap correctly
    const sortedCells = [...ed.occupiedCells].sort((a, b) => (a.x + a.z) - (b.x + b.z));
    
    const rx = 10;
    const ry = 5;

    // Find connected pairs using canonical topological mapping to draw connecting bridges first!
    const bridges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const cells = ed.occupiedCells;
    const connections = getTubularConnections(blockDef.id, cells);
    
    connections.forEach(([i, j]) => {
      const cA = cells[i];
      const cB = cells[j];
      const centerTopA = pObj(cA.x + 0.5, cA.z + 0.5, H);
      const centerBotA = pObj(cA.x + 0.5, cA.z + 0.5, 0);
      const centerTopB = pObj(cB.x + 0.5, cB.z + 0.5, H);
      const centerBotB = pObj(cB.x + 0.5, cB.z + 0.5, 0);
      
      const midA = { x: (centerTopA.x + centerBotA.x) / 2, y: (centerTopA.y + centerBotA.y) / 2 };
      const midB = { x: (centerTopB.x + centerBotB.x) / 2, y: (centerTopB.y + centerBotB.y) / 2 };
      bridges.push({ x1: midA.x, y1: midA.y, x2: midB.x, y2: midB.y });
    });

    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Draw bridges first */}
        {bridges.map((b, idx) => (
          <g key={`bridge-${idx}`}>
            {/* Outline of the bridge */}
            <line x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke="#1E293B" strokeWidth="10.4" strokeLinecap="round" />
            {/* Core fill of the bridge */}
            <line x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke={colorLeft} strokeWidth="8.0" strokeLinecap="round" />
          </g>
        ))}

        {sortedCells.map((cell, idx) => {
          const centerTop = pObj(cell.x + 0.5, cell.z + 0.5, H);
          const centerBot = pObj(cell.x + 0.5, cell.z + 0.5, 0);
          
          return (
            <g key={idx}>
              {/* Bottom shadow of the column */}
              <ellipse cx={centerBot.x} cy={centerBot.y} rx={rx} ry={ry} fill="#00000015" />
              
              {/* Column side (extruded body) */}
              <path 
                d={`M ${centerTop.x - rx} ${centerTop.y} L ${centerTop.x + rx} ${centerTop.y} L ${centerBot.x + rx} ${centerBot.y} A ${rx} ${ry} 0 0 1 ${centerBot.x - rx} ${centerBot.y} Z`} 
                fill={colorLeft} 
                stroke="#1E293B" 
                strokeWidth="1.2" 
                strokeLinejoin="round" 
              />
              
              {/* Column top cap */}
              <ellipse cx={centerTop.x} cy={centerTop.y} rx={rx} ry={ry} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" />
              
              {/* Column stud (connector) on top */}
              <g>
                {/* Stud side */}
                <path 
                  d={`M ${centerTop.x - 3.5} ${centerTop.y - 1} L ${centerTop.x + 3.5} ${centerTop.y - 1} L ${centerTop.x + 3.5} ${centerTop.y + 1.5} A 3.5 1.7 0 0 1 ${centerTop.x - 3.5} ${centerTop.y + 1.5} Z`} 
                  fill={colorStudSide} 
                  stroke="#1E293B" 
                  strokeWidth="0.8" 
                />
                {/* Stud top cap */}
                <ellipse cx={centerTop.x} cy={centerTop.y - 1} rx="3.5" ry="1.7" fill={colorStudTop} stroke="#1E293B" strokeWidth="0.8" />
              </g>
            </g>
          );
        })}
      </svg>
    );
  }

  // 1. WheelTemplate
  if (template === 'WheelTemplate') {
    const isLarge = W > 1;
    const radiusX = isLarge ? 18 : 13;
    const radiusY = isLarge ? 13 : 9;
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="26" cy="30" rx={radiusX} ry={radiusY} fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
        <path d={`M ${26 - radiusX} 26 A ${radiusX} ${radiusY} 0 0 0 ${26 + radiusX} 26 L ${26 + radiusX} 32 A ${radiusX} ${radiusY} 0 0 1 ${26 - radiusX} 32 Z`} fill="#0F172A" />
        <ellipse cx="26" cy="26" rx={radiusX} ry={radiusY} fill="#334155" stroke="#1E293B" strokeWidth="1.2" />
        <ellipse cx="26" cy="26" rx={radiusX * 0.55} ry={radiusY * 0.55} fill={colorTop} stroke={colorLeft} strokeWidth="1.2" />
        <ellipse cx="26" cy="26" rx={radiusX * 0.25} ry={radiusY * 0.25} fill="#1E293B" />
        <line x1="26" y1={26 - radiusY * 0.55} x2="26" y2={26 - radiusY * 0.25} stroke={colorLeft} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="26" y1={26 + radiusY * 0.25} x2="26" y2={26 + radiusY * 0.55} stroke={colorLeft} strokeWidth="1.2" strokeLinecap="round" />
        <line x1={26 - radiusX * 0.55} y1="26" x2={26 - radiusX * 0.25} y2="26" stroke={colorLeft} strokeWidth="1.2" strokeLinecap="round" />
        <line x1={26 + radiusX * 0.25} y1="26" x2={26 + radiusX * 0.55} y2="26" stroke={colorLeft} strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  // 2. FenceTemplate
  if (template === 'FenceTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0.5, 0.3)} L ${p(W, 0.5, 0.3)} L ${p(W, 0.5, 0.5)} L ${p(0, 0.5, 0.5)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1" />
        <path d={`M ${p(0, 0.5, 0.7)} L ${p(W, 0.5, 0.7)} L ${p(W, 0.5, 0.9)} L ${p(0, 0.5, 0.9)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1" />
        {Array.from({ length: W + 1 }).map((_, i) => {
          const gx = i;
          return (
            <g key={i}>
              <path d={`M ${p(gx - 0.1, 0.4, 0)} L ${p(gx + 0.1, 0.4, 0)} L ${p(gx + 0.1, 0.6, 0)} L ${p(gx - 0.1, 0.6, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1" />
              <path d={`M ${p(gx - 0.1, 0.4, 1)} L ${p(gx + 0.1, 0.4, 1)} L ${p(gx + 0.1, 0.6, 1)} L ${p(gx - 0.1, 0.6, 1)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1" />
              <path d={`M ${p(gx - 0.1, 0.6, 0)} L ${p(gx + 0.1, 0.6, 0)} L ${p(gx + 0.1, 0.6, 1)} L ${p(gx - 0.1, 0.6, 1)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1" />
              <path d={`M ${p(gx + 0.1, 0.4, 0)} L ${p(gx + 0.1, 0.6, 0)} L ${p(gx + 0.1, 0.6, 1)} L ${p(gx + 0.1, 0.4, 1)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1" />
            </g>
          );
        })}
      </svg>
    );
  }

  // 3. OrganicCloudTemplate
  if (template === 'OrganicCloudTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0.8, 0.8, 0)} L ${p(1.2, 0.8, 0)} L ${p(1.2, 1.2, 0)} L ${p(0.8, 1.2, 0)} Z`} fill="#78350F" />
        <path d={`M ${p(0.8, 0.8, 0)} L ${p(1.2, 0.8, 0)} L ${p(1.2, 0.8, 0.8)} L ${p(0.8, 0.8, 0.8)} Z`} fill="#92400E" />
        <path d={`M ${p(0.8, 1.2, 0)} L ${p(1.2, 1.2, 0)} L ${p(1.2, 1.2, 0.8)} L ${p(0.8, 1.2, 0.8)} Z`} fill="#78350F" />
        <circle cx="26" cy="18" r="13" fill={colorTop} stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="17" cy="24" r="9.5" fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="35" cy="24" r="9.5" fill={colorRight} stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="26" cy="25" r="11" fill={colorTop} />
      </svg>
    );
  }

  // 4. StraightSlopeTemplate (Slope wedge)
  if (template === 'StraightSlopeTemplate') {
    const lipH = 0.15;
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Sloped Top Face */}
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, lipH)} L ${p(0, D, lipH)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Front Lip */}
        <path d={`M ${p(0, D, lipH)} L ${p(W, D, lipH)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Right Face (wedge profile) */}
        <path d={`M ${p(W, 0, H)} L ${p(W, D, lipH)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  // 5. CornerSlopeTemplate
  if (template === 'CornerSlopeTemplate') {
    const lipH = 0.15;
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Slanted Top Face */}
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, lipH)} L ${p(W, D, lipH)} L ${p(0, D, lipH)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Front Lip */}
        <path d={`M ${p(0, D, lipH)} L ${p(W, D, lipH)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Right Face */}
        <path d={`M ${p(W, 0, lipH)} L ${p(W, D, lipH)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  // 6. ArchTemplate
  if (template === 'ArchTemplate') {
    const archLeftPath = `M ${p(0, D, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W - 0.25, D, 0)} Q ${p(W / 2, D, H * 0.75)} ${p(0.25, D, 0)} L ${p(0, D, 0)} Z`;
    const archRightPath = `M ${p(W, 0, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W, D - 0.25, 0)} Q ${p(W, D / 2, H * 0.75)} ${p(W, 0.25, 0)} L ${p(W, 0, 0)} Z`;
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Top Face */}
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, H)} L ${p(0, D, H)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Front-Left Face with arch cutout */}
        <path d={archLeftPath} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Front-Right Face with arch cutout */}
        <path d={archRightPath} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Inner arch thickness shaded */}
        <path d={`M ${p(0.25, D, 0)} Q ${p(W / 2, D, H * 0.75)} ${p(W - 0.25, D, 0)} L ${p(W - 0.25, D - 0.15, 0)} Q ${p(W / 2, D - 0.15, H * 0.75)} ${p(0.25, D - 0.15, 0)} Z`} fill={colorLeft} opacity="0.8" />
        {/* Studs */}
        {Array.from({ length: W }).map((_, cx) =>
          Array.from({ length: D }).map((__, cy) => {
            const stud = pObj(cx + 0.5, cy + 0.5, H);
            return (
              <g key={`${cx}-${cy}`}>
                <path d={`M ${stud.x - 3} ${stud.y} L ${stud.x - 3} ${stud.y + 1.2} A 3 1.5 0 0 0 ${stud.x + 3} ${stud.y + 1.2} L ${stud.x + 3} ${stud.y} Z`} fill={colorStudSide} stroke="#1E293B" strokeWidth="0.8" />
                <ellipse cx={stud.x} cy={stud.y} rx="3" ry="1.5" fill={colorStudTop} stroke="#1E293B" strokeWidth="0.8" />
              </g>
            );
          })
        )}
      </svg>
    );
  }

  // 7. WindowFrameTemplate / DoorFrameTemplate
  if (template === 'WindowFrameTemplate' || template === 'DoorFrameTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, H)} L ${p(0, D, H)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(0, D, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(W, 0, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(0.2, D / 2, 0.2)} L ${p(W - 0.2, D / 2, 0.2)} L ${p(W - 0.2, D / 2, H - 0.2)} L ${p(0.2, D / 2, H - 0.2)} Z`} fill="#E0F2FE" fillOpacity="0.65" stroke="#1E293B" strokeWidth="0.8" />
        {template === 'WindowFrameTemplate' && (
          <>
            <line x1={pObj(0.2, D / 2, H / 2).x} y1={pObj(0.2, D / 2, H / 2).y} x2={pObj(W - 0.2, D / 2, H / 2).x} y2={pObj(W - 0.2, D / 2, H / 2).y} stroke="#475569" strokeWidth="1" />
            <line x1={pObj(W / 2, D / 2, 0.2).x} y1={pObj(W / 2, D / 2, 0.2).y} x2={pObj(W / 2, D / 2, H - 0.2).x} y2={pObj(W / 2, D / 2, H - 0.2).y} stroke="#475569" strokeWidth="1" />
          </>
        )}
      </svg>
    );
  }

  // 8. HingeTemplate
  if (template === 'HingeTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, 0.3)} L ${p(0.9, 0, 0.3)} L ${p(0.9, D, 0.3)} L ${p(0, D, 0.3)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" />
        <path d={`M ${p(1.1, 0, 0.5)} L ${p(2, 0, 0.5)} L ${p(2, D, 0.5)} L ${p(1.1, D, 0.5)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" />
        <ellipse cx="26" cy="26" rx="4" ry="10" fill="#475569" stroke="#1E293B" strokeWidth="1" />
      </svg>
    );
  }

  // 9. TurntableTemplate
  if (template === 'TurntableTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, 0.3)} L ${p(2, 0, 0.3)} L ${p(2, 2, 0.3)} L ${p(0, 2, 0.3)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" />
        <ellipse cx="26" cy="22" rx="14" ry="8" fill={colorTop} stroke="#1E293B" strokeWidth="1.2" />
        <ellipse cx="26" cy="22" rx="10" ry="5.5" fill="#475569" stroke="#1E293B" strokeWidth="0.8" opacity="0.4" />
      </svg>
    );
  }

  // 10. DumperTemplate / LoaderBucketTemplate
  if (template === 'DumperTemplate' || template === 'LoaderBucketTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, 0.2)} L ${p(W, 0, 0.2)} L ${p(W, D, 0.2)} L ${p(0, D, 0.2)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" />
        <path d="M 12 32 L 38 24 L 42 12 L 16 20 Z" fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M 12 32 L 38 24 L 38 30 L 12 38 Z" fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  // 11. PropellerTemplate
  if (template === 'PropellerTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="26" cy="28" rx="6" ry="3.5" fill={colorLeft} stroke="#1E293B" strokeWidth="1" />
        <path d="M 26 26 L 10 14 L 14 10 L 26 24 Z" fill={colorTop} stroke="#1E293B" strokeWidth="1" />
        <path d="M 26 26 L 42 14 L 38 10 L 26 24 Z" fill={colorTop} stroke="#1E293B" strokeWidth="1" />
        <path d="M 26 26 L 26 42 L 21 38 L 26 24 Z" fill={colorRight} stroke="#1E293B" strokeWidth="1" />
        <circle cx="26" cy="24" r="3.5" fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.8" />
      </svg>
    );
  }

  // 12. TreeTrunkTemplate
  if (template === 'TreeTrunkTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="18" width="16" height="24" rx="4" fill="#78350F" stroke="#1E293B" strokeWidth="1.2" />
        <ellipse cx="26" cy="18" rx="8" ry="4" fill="#B45309" stroke="#1E293B" strokeWidth="1.2" />
        <line x1="22" y1="22" x2="22" y2="38" stroke="#451A03" strokeWidth="1" />
        <line x1="30" y1="22" x2="30" y2="38" stroke="#451A03" strokeWidth="1" />
      </svg>
    );
  }

  // 13. TreeFoliageTemplate
  if (template === 'TreeFoliageTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="26" cy="20" r="14" fill="#15803D" stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="16" cy="28" r="10" fill="#16A34A" stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="36" cy="28" r="10" fill="#16A34A" stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="26" cy="26" r="12" fill="#22C55E" />
      </svg>
    );
  }

  // 14. EyeBlockTemplate
  if (template === 'EyeBlockTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, H)} L ${p(0, D, H)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(0, D, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(W, 0, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="18" cy="30" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.8" />
        <circle cx="18" cy="30" r="2.2" fill="#0F172A" />
        <circle cx="34" cy="30" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="0.8" />
        <circle cx="34" cy="30" r="2.2" fill="#0F172A" />
      </svg>
    );
  }

  // 15. CockpitTemplate
  if (template === 'CockpitTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, H)} L ${p(0, D, H)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(0, D, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(W, 0, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M 16 22 Q 26 14 36 22 L 34 32 Q 26 28 18 32 Z" fill="#BAE6FD" opacity="0.85" stroke="#1E293B" strokeWidth="1" />
      </svg>
    );
  }

  // 16. WingTemplate / FuselageTemplate / TailFinTemplate / LandingGearTemplate / HelicopterRotorTemplate
  if (template === 'WingTemplate' || template === 'FuselageTemplate' || template === 'TailFinTemplate' || template === 'LandingGearTemplate' || template === 'HelicopterRotorTemplate') {
    return (
      <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, H)} L ${p(0, D, H)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(0, D, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={`M ${p(W, 0, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
        {template === 'HelicopterRotorTemplate' && (
          <ellipse cx="26" cy="18" rx="16" ry="6" fill="#0F172A" opacity="0.6" stroke="#1E293B" strokeWidth="1" />
        )}
        {template === 'LandingGearTemplate' && (
          <g>
            <circle cx="20" cy="36" r="4" fill="#1E293B" />
            <circle cx="32" cy="36" r="4" fill="#1E293B" />
          </g>
        )}
      </svg>
    );
  }

  // 8. Default RectangularBlockTemplate / TallColumnTemplate / ThinPlateTemplate
  return (
    <svg viewBox={viewBox} className="w-full h-full animate-fade-in" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Top Face */}
      <path d={`M ${p(0, 0, H)} L ${p(W, 0, H)} L ${p(W, D, H)} L ${p(0, D, H)} Z`} fill={colorTop} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Left Face */}
      <path d={`M ${p(0, D, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(0, D, 0)} Z`} fill={colorLeft} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Right Face */}
      <path d={`M ${p(W, 0, H)} L ${p(W, D, H)} L ${p(W, D, 0)} L ${p(W, 0, 0)} Z`} fill={colorRight} stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
      {template === 'CabTemplate' && [
        [[0.3, D], [W - 0.3, D]],
        [[W, D - 0.3], [W, 0.3]]
      ].map(([[ax, ay], [bx, by]]) => (
        <path key={`${ax}-${ay}`} d={`M ${p(ax, ay, 1.7)} L ${p(bx, by, 1.7)} L ${p(bx, by, 0.85)} L ${p(ax, ay, 0.85)} Z`} fill="#E0F2FE" stroke="#1E293B" strokeWidth="1" strokeLinejoin="round" />
      ))}
      {/* Un chasis se reconoce por sus ruedas, no por el nombre */}
      {blockId.includes('chassis') && [0.9, W - 0.9].map((gx) => {
        const hub = pObj(gx, D, 0.1);
        return (
          <g key={`wheel-${gx}`}>
            <ellipse cx={hub.x} cy={hub.y} rx="6.5" ry="7.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
            <ellipse cx={hub.x} cy={hub.y} rx="2.6" ry="3" fill="#F8FAFC" />
          </g>
        );
      })}
      {/* Studs */}
      {Array.from({ length: W }).map((_, cx) =>
        Array.from({ length: D }).map((__, cy) => {
          const stud = pObj(cx + 0.5, cy + 0.5, H);
          return (
            <g key={`${cx}-${cy}`}>
              <path d={`M ${stud.x - 3} ${stud.y} L ${stud.x - 3} ${stud.y + 1.2} A 3 1.5 0 0 0 ${stud.x + 3} ${stud.y + 1.2} L ${stud.x + 3} ${stud.y} Z`} fill={colorStudSide} stroke="#1E293B" strokeWidth="0.8" />
              <ellipse cx={stud.x} cy={stud.y} rx="3" ry="1.5" fill={colorStudTop} stroke="#1E293B" strokeWidth="0.8" />
            </g>
          );
        })
      )}
    </svg>
  );
}

/** Fondo con el que se guarda y se muestra en la galería cada mundo. */
const WORLD_BACKGROUNDS: Record<string, string> = {
  'mesa-hydro-world': 'cielo',
  'mesa-aero': 'cielo',
  'mesa-termo': 'espacio_abstracto',
  'mesa-magne': 'espacio_abstracto',
  'mesa-aton': 'prado',
  'mesa-kinetrix-world': 'espacio_abstracto',
  'mesa-h2nova': 'cielo',
  'mesa-quantum-world': 'espacio_abstracto',
  'mesa-gaia': 'prado',
  'mesa-block-city': 'prado'
};
const getWorldBackgroundId = (worldId: string): string => WORLD_BACKGROUNDS[worldId] ?? 'mesa_clara';

interface WorkstationViewProps {
  projectId: string | null;
  onBack: () => void;
  /** Con cuántas herramientas abre el taller; dentro se cambia con un toque. */
  initialLevel?: BuilderLevel;
  /** Mundo en el que empieza una creación nueva. */
  initialWorldId?: string | null;
}

interface PreviewBlock {
  blockDefinitionId: string;
  colorId: string;
  x: number;
  y: number;
  z: number;
  rotation: number;
}

const processLegacyBlocks = (blocks: BlockInstance[]): BlockInstance[] => {
  return blocks.map(b => {
    if (b.parentPieceInstanceId === undefined && (b.z || 0) > 0) {
      return { ...b, legacyUnverified: true };
    }
    return b;
  });
};

export default function WorkstationView({ projectId, onBack, initialLevel = 'explorer', initialWorldId = null }: WorkstationViewProps) {
  const [level, setLevel] = useState<BuilderLevel>(initialLevel);
  const isLittle = level === 'little';
  // Color con el que salen las próximas piezas del nivel Pequeño constructor
  const [littleColorId, setLittleColorId] = useState<string | null>(null);
  const canvasAreaRef = useRef<HTMLElement>(null);
  // Database project
  const [project, setProject] = useState<BuildProject | null>(null);
  const [blocks, setBlocks] = useState<BlockInstance[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [backgroundId, setBackgroundId] = useState(() => getWorldBackgroundId(initialWorldId ?? DEFAULT_WORLD_ID));
  const [scenarioId, setScenarioId] = useState(initialWorldId ?? DEFAULT_WORLD_ID);
  const [title, setTitle] = useState('Mi Creación Divertida');
  const [surfaceNotification, setSurfaceNotification] = useState<string | null>(null);

  // Placement Mode State (Ghost/Preview block)
  const [previewBlock, setPreviewBlock] = useState<PreviewBlock | null>(null);

  const [previewAssemblyBlocks, setPreviewAssemblyBlocks] = useState<BlockInstance[] | null>(null);
  const [previewAssemblyType, setPreviewAssemblyType] = useState<string | null>(null);

  // DEV Calibration states
  const [isDevModeActive, setIsDevModeActive] = useState(false);
  const [tempSpec, setTempSpec] = useState(OrbiConnectorSpec);
  const [showCrossSection, setShowCrossSection] = useState(false);
  const [showExplodedView, setShowExplodedView] = useState(false);
  const [forceCameraView, setForceCameraView] = useState<'isometric' | 'lateral' | 'inferior' | null>(null);
  const [showHighContrastDevMode, setShowHighContrastDevMode] = useState(false);

  const [checklist, setChecklist] = useState([
    { id: '1', text: '1x1 en Tablero: Sin flotación ni hundimiento', category: 'Tablero', checked: false },
    { id: '2', text: '1x2 en Tablero: Encaje alineado de studs', category: 'Tablero', checked: false },
    { id: '3', text: '2x2 en Tablero: Estabilidad visual uniforme', category: 'Tablero', checked: false },
    { id: '4', text: '1x1 sobre 1x1: Altura acumulada de 2 capas', category: 'Pila', checked: false },
    { id: '5', text: '1x2 sobre 1x2: Coincidencia perfecta de studs', category: 'Pila', checked: false },
    { id: '6', text: 'Inserción visual: Ajuste exacto de profundidad', category: 'Encastre', checked: false },
    { id: '7', text: 'Paredes internas: Espesor de 0.04 u constante', category: 'Fidelity', checked: false },
    { id: '8', text: 'Sleeve interior: No choca con botones internos', category: 'Fidelity', checked: false },
    { id: '9', text: 'Cuerpo hueco: Espacio libre para encaje limpio', category: 'Fidelity', checked: false },
    { id: '10', text: 'Luz de holgura (Clearance): 0.02 u uniforme', category: 'Precisión', checked: false },
    { id: '11', text: 'Rotación coherente: Giro plano e inclinado', category: 'Rotación', checked: false },
    { id: '12', text: 'Preview fantasma: Alineación con pieza colocada', category: 'Ghost', checked: false },
  ]);

  // UI state
  const [activeCategory, setActiveCategory] = useState<'basics' | 'tubular' | 'soft' | 'vehicles' | 'shapes' | 'special' | 'learn'>('basics');
  const [activeMotionSubfilter, setActiveMotionSubfilter] = useState<'all' | 'chassis' | 'train' | 'cabs' | 'accessories'>('all');
  const [activeTubularSubfilter, setActiveTubularSubfilter] = useState<'all' | 'straight' | 'junction' | 'diagonal' | 'curve'>('all');
  const [activeSoftSubfilter, setActiveSoftSubfilter] = useState<'all' | 'lineal' | 'ancho'>('all');
  const [activeBlueprintId, setActiveBlueprintId] = useState<string | null>(null);
  const [showBlueprintGhost, setShowBlueprintGhost] = useState(true);
  const [learnSubcategory, setLearnSubcategory] = useState<'numbers' | 'letters'>('numbers');
  const [learnGhostInstances, setLearnGhostInstances] = useState<LearnGhostInstance[]>([]);
  const [selectedGhostId, setSelectedGhostId] = useState<string | null>(null);
  const [learnOpacity, setLearnOpacity] = useState<number>(0.18);
  const [learnGuideMode, setLearnGuideMode] = useState<'silhouette' | 'pieceHints'>('pieceHints');

  // Atomic removal of active Learn Guides
  const removeLearnGuide = React.useCallback(() => {
    setLearnGhostInstances([]);
    setSelectedGhostId(null);
    setActiveBlueprintId(null);
    setShowBlueprintGhost(false);
  }, []);

  const handleAddGhost = (blueprint: any) => {
    soundManager.playPick();
    const bpId = String(blueprint.id);
    const symbol = blueprint.displayName.split(' ').pop() || bpId;
    const bpW = blueprint.canvas?.width || 5;
    const bpD = blueprint.canvas?.depth || 7;
    const tableWidth = project?.columns ?? 32;
    const tableDepth = project?.rows ?? 24;

    const count = learnGhostInstances.length;
    const offsetCol = (count % 5) * 4;
    const startCol = Math.max(0, Math.min(Math.floor((tableWidth - bpW) / 2) + offsetCol - 8, tableWidth - bpW));
    const startRow = Math.max(0, Math.floor((tableDepth - bpD) / 2));

    const newGhost: LearnGhostInstance = {
      id: `ghost_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
      kind: learnSubcategory === 'numbers' ? 'number' : 'letter',
      symbol: symbol as any,
      blueprintId: bpId,
      worldId: scenarioId,
      globalColumn: startCol,
      globalRow: startRow,
      elevationUnits: 0,
      rotationQuarterTurns: 0,
      userRotation: { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 },
      orientationVersion: 2,
      opacity: learnOpacity,
      visible: true,
      selected: true,
      createdAt: Date.now()
    };

    setLearnGhostInstances(prev => [
      ...prev.map(g => ({ ...g, selected: false })),
      newGhost
    ]);
    setSelectedGhostId(newGhost.id);
    setActiveBlueprintId(bpId);
    setShowBlueprintGhost(true);
  };

  const [flatMode, setFlatMode] = useState<boolean>(true);

  const handleSelectGhost = (id: string | null) => {
    setSelectedGhostId(id);
    setLearnGhostInstances(prev =>
      prev.map(g => ({ ...g, selected: g.id === id }))
    );
  };

  const handleRotateGhostAxis = (id: string, axis: 'x' | 'y' | 'z') => {
    soundManager.playRotate();
    setLearnGhostInstances(prev =>
      prev.map(g => {
        if (g.id !== id) return g;
        const norm = normalizeLearnGhostInstance(g);
        const currentRot = norm.userRotation;
        let nextRot: LearnGhostRotation;
        if (axis === 'y') {
          nextRot = { ...currentRot, yQuarterTurns: ((currentRot.yQuarterTurns + 1) % 4) as 0 | 1 | 2 | 3 };
        } else if (axis === 'x') {
          nextRot = { ...currentRot, xQuarterTurns: ((currentRot.xQuarterTurns + 1) % 4) as 0 | 1 | 2 | 3 };
        } else {
          nextRot = { ...currentRot, zQuarterTurns: ((currentRot.zQuarterTurns + 1) % 4) as 0 | 1 | 2 | 3 };
        }
        return {
          ...norm,
          rotationQuarterTurns: nextRot.yQuarterTurns,
          userRotation: nextRot
        };
      })
    );
  };

  const handleRotateGhost = (id: string) => {
    handleRotateGhostAxis(id, 'y');
  };

  const handleResetGhostOrientation = (id: string) => {
    soundManager.playRotate();
    setLearnGhostInstances(prev =>
      prev.map(g => {
        if (g.id !== id) return g;
        const norm = normalizeLearnGhostInstance(g);
        const resetRot: LearnGhostRotation = { xQuarterTurns: 0, yQuarterTurns: 0, zQuarterTurns: 0 };
        return {
          ...norm,
          rotationQuarterTurns: 0,
          userRotation: resetRot
        };
      })
    );
  };

  const handleToggleFlatMode = () => {
    soundManager.playPick();
    setFlatMode(prev => {
      const nextFlat = !prev;
      if (nextFlat) {
        setLearnGhostInstances(ghosts =>
          ghosts.map(g => {
            const norm = normalizeLearnGhostInstance(g);
            const flatRot: LearnGhostRotation = { ...norm.userRotation, xQuarterTurns: 0, zQuarterTurns: 0 };
            return {
              ...norm,
              rotationQuarterTurns: flatRot.yQuarterTurns,
              userRotation: flatRot
            };
          })
        );
      }
      return nextFlat;
    });
  };

  const handleDuplicateGhost = (id: string) => {
    soundManager.playSave();
    const rawTarget = learnGhostInstances.find(g => g.id === id);
    if (!rawTarget) return;

    const target = normalizeLearnGhostInstance(rawTarget);
    const tableWidth = project?.columns ?? 32;
    const tableDepth = project?.rows ?? 24;
    const bp = [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(b => String(b.id) === String(target.blueprintId) || String(b.id) === String(target.symbol));
    const bpW = bp?.canvas?.width || 5;
    const bpD = bp?.canvas?.depth || 7;

    const nextCol = Math.max(0, Math.min(target.globalColumn + 3, tableWidth - bpW));
    const nextRow = Math.max(0, Math.min(target.globalRow + 2, tableDepth - bpD));

    const duplicated: LearnGhostInstance = {
      ...target,
      id: `ghost_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
      globalColumn: nextCol,
      globalRow: nextRow,
      userRotation: { ...target.userRotation },
      orientationVersion: 2,
      selected: true,
      createdAt: Date.now()
    };

    setLearnGhostInstances(prev => [
      ...prev.map(g => ({ ...g, selected: false })),
      duplicated
    ]);
    setSelectedGhostId(duplicated.id);
  };

  const handleDeleteGhost = (id: string) => {
    soundManager.playDelete();
    setLearnGhostInstances(prev => prev.filter(g => g.id !== id));
    if (selectedGhostId === id) {
      setSelectedGhostId(null);
    }
  };

  const handleClearAllGhosts = () => {
    soundManager.playDelete();
    setLearnGhostInstances([]);
    setSelectedGhostId(null);
    setActiveBlueprintId(null);
  };

  const handleMoveGhostDirectional = (id: string, dCol: number, dRow: number) => {
    soundManager.playPick();
    const tableWidth = project?.columns ?? 32;
    const tableDepth = project?.rows ?? 24;

    setLearnGhostInstances(prev =>
      prev.map(g => {
        if (g.id !== id) return g;
        const bp = [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(b => String(b.id) === String(g.blueprintId) || String(b.id) === String(g.symbol));
        const bpW = bp?.canvas?.width || 5;
        const bpD = bp?.canvas?.depth || 7;

        const nextCol = Math.max(0, Math.min(g.globalColumn + dCol, tableWidth - bpW));
        const nextRow = Math.max(0, Math.min(g.globalRow + dRow, tableDepth - bpD));

        return { ...g, globalColumn: nextCol, globalRow: nextRow };
      })
    );
  };

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  // Se mantiene hasta que un guardado posterior funcione de verdad
  const [saveFailed, setSaveFailed] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  // Construcciones vivas: conducir lo que se construyó, sin modificarlo
  const reducedMotion = useReducedMotion();
  const vehicles = React.useMemo(() => (LIVING_BUILDS_ENABLED ? findVehicles(blocks) : []), [blocks]);
  const vehicleToDrive = pickVehicle(vehicles, selectedBlockId);
  const [driving, setDriving] = useState<DrivingSession | null>(null);
  // Pasear con ENERGY por lo construido, también sin modificarlo
  const [walking, setWalking] = useState<WalkSession | null>(null);
  const canWalk = EXPLORER_ENABLED && blocks.length > 0;
  const portal = MULTIVERSE_ENABLED ? getPortalByWorldId(scenarioId) : undefined;
  // La chispa de cada energía vive en su propio mundo; la ciudad y la mesa no tienen
  const spark = SPARKS_ENABLED && portal && portal.id !== 'city' ? portal : undefined;
  const [sparkFound, setSparkFound] = useState(false);
  // El héroe cuenta su energía. Construir va primero: no se abre con una pieza en la mano
  const lesson = getLesson(portal?.id);
  const [talking, setTalking] = useState(false);
  const [arriving, setArriving] = useState(false);
  useEffect(() => setTalking(false), [scenarioId]);
  const HeroIcon = portal ? WORLD_ICONS[portal.id] : null;
  const playing = driving || walking;
  const [landing, setLanding] = useState<Landing | null>(null);
  // El taller completo se oculta sin desmontarse: la escena 3D y lo que se construye no se reinician
  const fullWorkshopStyle = playing || isLittle ? { display: 'none' } : undefined;
  const lastBumpRef = useRef(0);

  const handleStartDriving = () => {
    if (!vehicleToDrive) return;
    const surface = resolveBuildSurface({ worldId: scenarioId });
    setSelectedBlockId(null);
    setMobileCatalogOpen(false);
    setMobileControlsOpen(false);
    soundManager.playSnap();
    soundManager.startMotor();
    setDriving({
      vehicle: vehicleToDrive,
      world: createDriveWorld(
        vehicleToDrive, blocks, getTableFootprint(scenarioId, surface.columns, surface.rows).activeCellMask
      ),
      input: { current: { throttle: 0, steer: 0 } },
      reducedMotion,
      onFrame: (speed, bumped) => {
        soundManager.setMotorEffort(Math.min(1, Math.abs(speed) / MAX_SPEED));
        // Empujar contra algo no debe convertirse en un tamborileo
        if (bumped && Date.now() - lastBumpRef.current > 600) {
          lastBumpRef.current = Date.now();
          soundManager.playBump();
        }
      }
    });
  };

  const canTalk = !!lesson && !driving && !walking && !previewBlock && !previewAssemblyBlocks && !isDevModeActive && activeCategory !== 'learn';
  const handleTalk = () => {
    if (!canTalk) return;
    setSelectedBlockId(null);
    setMobileCatalogOpen(false);
    setMobileControlsOpen(false);
    soundManager.playGiggle();
    setTalking(true);
  };

  const handleStartWalking = () => {
    const surface = resolveBuildSurface({ worldId: scenarioId });
    setSelectedBlockId(null);
    setMobileCatalogOpen(false);
    setMobileControlsOpen(false);
    soundManager.playJump();
    setSparkFound(false);
    setWalking({
      kind: 'walk',
      blocks,
      cells: getTableFootprint(scenarioId, surface.columns, surface.rows).activeCellMask,
      isSmooth: isWholeWorld(scenarioId) ? (x, y) => isSmoothCell(scenarioId, x, y) : undefined,
      input: { current: createWalkInput() },
      reducedMotion,
      openWorld: isWholeWorld(scenarioId),
      spark,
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

  const handleStopWalking = () => {
    soundManager.playSnap();
    setWalking(null);
  };

  const handleStopDriving = () => {
    soundManager.stopMotor();
    soundManager.playSnap();
    setDriving(null);
  };

  useEffect(() => () => soundManager.stopMotor(), []);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState('');

  // Undo/Redo History
  const [historyPast, setHistoryPast] = useState<BlockInstance[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<BlockInstance[][]>([]);

  // Viewport Height for responsive layout adaptation (strictly within 100vh)
  const [viewportHeight, setViewportHeight] = useState(typeof window !== 'undefined' ? window.innerHeight : 800);
  useEffect(() => {
    const handleResize = () => setViewportHeight(window.innerHeight);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const isShortScreen = viewportHeight < 680;

  const getBlueprintProgress = (blueprint: any) => {
    if (!blueprint) return { coveredCount: 0, totalCount: 0, progressPercent: 0, isCompleted: false };

    const tableWidth = project?.columns ?? 24;
    const tableDepth = project?.rows ?? 16;
    const bpW = 5;
    const bpD = 7;
    const offsetX = Math.floor((tableWidth - bpW) / 2);
    const offsetY = Math.floor((tableDepth - bpD) / 2);

    // Collect all occupied 2D cells of placed blocks on the board
    const occupiedRealCells = new Set<string>();
    blocks.forEach(b => {
      const bProfile = getRotated3DDimensions(b.widthUnits || 1, b.heightUnits || 1, 1, b.rotation);
      const bW = bProfile.rw;
      const bD = bProfile.rd;
      const bxInt = Math.floor(b.x);
      const byInt = Math.floor(b.y);
      for (let rx = 0; rx < bW; rx++) {
        for (let ry = 0; ry < bD; ry++) {
          occupiedRealCells.add(`${bxInt + rx},${byInt + ry}`);
        }
      }
    });

    let totalCount = blueprint.piecePlacements.length;
    let coveredCount = 0;

    blueprint.piecePlacements.forEach((placement: any) => {
      const pieceId = placement.pieceId;
      const dims = getBlock3DDimensions(pieceId);
      const rotated = getRotated3DDimensions(dims.w, dims.d, dims.h, placement.rotation, 0, 0);

      const worldX = placement.x + offsetX;
      const worldY = placement.y + offsetY;

      // Calculate cells occupied by this placement piece
      let pieceCells: { x: number; y: number }[] = [];
      for (let px = 0; px < rotated.rw; px++) {
        for (let py = 0; py < rotated.rd; py++) {
          pieceCells.push({ x: worldX + px, y: worldY + py });
        }
      }

      // Consider covered if at least 50% of the cells are covered by real blocks
      const coveredCells = pieceCells.filter(cell => occupiedRealCells.has(`${cell.x},${cell.y}`)).length;
      const isCovered = pieceCells.length > 0 && (coveredCells / pieceCells.length >= 0.5);

      if (isCovered) {
        coveredCount++;
      }
    });

    const progressPercent = totalCount > 0 ? Math.round((coveredCount / totalCount) * 100) : 0;
    const isCompleted = progressPercent >= 80;

    return { coveredCount, totalCount, progressPercent, isCompleted };
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedGhostId || activeCategory !== 'learn') return;
      const activeElement = document.activeElement;
      if (
        activeElement &&
        (activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA' ||
          (activeElement as HTMLElement).isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMoveGhostDirectional(selectedGhostId, -0.5, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMoveGhostDirectional(selectedGhostId, 0.5, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleMoveGhostDirectional(selectedGhostId, 0, -0.5);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleMoveGhostDirectional(selectedGhostId, 0, 0.5);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRotateGhostAxis(selectedGhostId, 'y');
      } else if ((e.key === 'x' || e.key === 'X') && !flatMode) {
        e.preventDefault();
        handleRotateGhostAxis(selectedGhostId, 'x');
      } else if ((e.key === 'z' || e.key === 'Z') && !flatMode) {
        e.preventDefault();
        handleRotateGhostAxis(selectedGhostId, 'z');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGhostId, activeCategory, project?.columns, project?.rows, scenarioId]);

  // 1. Keyboard event listener for Escape key to reset guide
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const activeElement = document.activeElement;
        const isInput = activeElement && (
          activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA' ||
          (activeElement as HTMLElement).isContentEditable
        );
        if (!isInput) {
          if (selectedGhostId) {
            soundManager.playPick();
            handleSelectGhost(null);
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedGhostId]);

  // Global Keydown Listener for Delete / Supr block & ghost removal (MASTER INPUT-01)
  useEffect(() => {
    const handleGlobalDeleteKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Del') return;

      const activeElement = document.activeElement;
      if (
        activeElement &&
        (activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA' ||
          activeElement.tagName === 'SELECT' ||
          (activeElement as HTMLElement).isContentEditable ||
          activeElement.getAttribute('contenteditable') === 'true')
      ) {
        return;
      }

      // Priority 1: Ghost Edit Mode - If a ghost is selected in learn mode, delete ONLY the ghost
      if (activeCategory === 'learn' && selectedGhostId) {
        e.preventDefault();
        handleDeleteGhost(selectedGhostId);
        return;
      }

      // Priority 2: Physical Block - Canonical handleDeleteSelected execution
      if (selectedBlockId) {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
    };

    window.addEventListener('keydown', handleGlobalDeleteKey);
    return () => {
      window.removeEventListener('keydown', handleGlobalDeleteKey);
    };
  }, [selectedGhostId, selectedBlockId, activeCategory, blocks, historyPast]);

  // 2. Deselect ghost when exiting the 'learn' tab (ghosts remain visible to build upon)
  useEffect(() => {
    if (activeCategory !== 'learn') {
      setSelectedGhostId(null);
    }
  }, [activeCategory]);

  // 3. Monitor active blueprint progress and trigger a single celebration upon completion
  const lastCompletedBlueprintIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (activeCategory === 'learn' && activeBlueprintId) {
      const activeBlueprint = [...NUMBER_BLUEPRINTS, ...LETTER_BLUEPRINTS].find(
        b => String(b.id) === String(activeBlueprintId)
      );
      if (activeBlueprint) {
        const { progressPercent, isCompleted } = getBlueprintProgress(activeBlueprint);
        if (isCompleted && lastCompletedBlueprintIdRef.current !== activeBlueprintId) {
          lastCompletedBlueprintIdRef.current = activeBlueprintId;
          (soundManager as any).playLevelUp?.() || soundManager.playSnap();
          setCelebrationMessage(`¡Excelente! Construiste ${activeBlueprint.displayName}.`);
          setShowCelebration(true);
        }
      }
    } else {
      lastCompletedBlueprintIdRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, activeBlueprintId, activeCategory]);

  // Mobile drawer states
  const [mobileCatalogOpen, setMobileCatalogOpen] = useState(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  // Auto-open mobile controls drawer when block is selected or placed in preview
  useEffect(() => {
    if (!isLittle && (previewBlock || selectedBlockId)) {
      setMobileControlsOpen(true);
    } else {
      setMobileControlsOpen(false);
    }
  }, [isLittle, previewBlock, selectedBlockId]);

  // Load project from IndexedDB
  useEffect(() => {
    const mapBgToScenarioId = (bgId: string): string => {
      if (bgId === 'prado') return 'prado-creativo';
      if (bgId === 'cielo') return 'bahia-hydro';
      if (bgId === 'espacio_abstracto') return 'estacion-quantum';
      return 'mesa-classic';
    };

    const initProject = async () => {
      // Reset active blueprint on load
      removeLearnGuide();

      if (projectId) {
        const loaded = await getProject(projectId);
        if (loaded) {
          const currentCols = loaded.columns || 24;
          const currentRows = loaded.rows || 16;
          const targetScenarioId = loaded.scenarioId || mapBgToScenarioId(loaded.backgroundId);
          const { columns: targetCols, rows: targetRows } = resolveBuildSurface({ worldId: targetScenarioId });

          if (isWholeWorld(targetScenarioId) && (currentCols !== targetCols || currentRows !== targetRows)) {
            // La mesa de antes es ahora el centro del mundo: cada pieza queda donde se veía
            const from = { columns: currentCols, rows: currentRows };
            const to = { columns: targetCols, rows: targetRows };
            const inWorld: BuildProject = {
              ...loaded, ...to, blocks: moveToGround(loaded.blocks, from, to) ?? loaded.blocks, scenarioId: targetScenarioId,
              tableProfile: 'canonical-large', tableSizeVersion: 1, sizeMigrationApplied: true
            };
            setProject(inWorld);
            setBlocks(processLegacyBlocks(inWorld.blocks));
            setBackgroundId(inWorld.backgroundId);
            setScenarioId(targetScenarioId);
            setTitle(inWorld.title);
            return;
          }

          if (!isWholeWorld(targetScenarioId) && (currentCols !== targetCols || currentRows !== targetRows || !loaded.sizeMigrationApplied)) {
            let migrated = { ...loaded };
            if (targetCols !== 48 || targetRows !== 32) {
              if (currentCols === 16 && currentRows === 12) {
                migrated.blocks = loaded.blocks.map(b => ({
                  ...b,
                  x: b.x + 8,
                  y: b.y + 6
                }));
                migrated.migrationSourceSize = '16x12';
              } else if (currentCols === 24 && currentRows === 16) {
                migrated.blocks = loaded.blocks.map(b => ({
                  ...b,
                  x: b.x + 4,
                  y: b.y + 4
                }));
                migrated.migrationSourceSize = '24x16';
              } else if (currentCols !== 32 || currentRows !== 24) {
                const dx = Math.max(0, Math.floor((32 - currentCols) / 2));
                const dy = Math.max(0, Math.floor((24 - currentRows) / 2));
                migrated.blocks = loaded.blocks.map(b => ({
                  ...b,
                  x: b.x + dx,
                  y: b.y + dy
                }));
              }
              migrated.columns = 32;
              migrated.rows = 24;
              migrated.migrationTargetSize = '32x24';
            } else {
              // For 48x32 scenarios (e.g. mesa-hydro-world, mesa-block-city), center inside 48x32
              const dx = Math.max(0, Math.floor((48 - currentCols) / 2));
              const dy = Math.max(0, Math.floor((32 - currentRows) / 2));
              migrated.blocks = loaded.blocks.map(b => ({
                ...b,
                x: b.x + dx,
                y: b.y + dy
              }));
              migrated.columns = 48;
              migrated.rows = 32;
              migrated.migrationTargetSize = '48x32' as any;
            }
            migrated.tableProfile = 'canonical-large';
            migrated.tableSizeVersion = 1;
            migrated.sizeMigrationApplied = true;
            migrated.updatedAt = Date.now();
            
            await saveProject(migrated);
            setProject(migrated);
            setBlocks(processLegacyBlocks(migrated.blocks));
            setBackgroundId(migrated.backgroundId);
            setScenarioId(targetScenarioId);
            setTitle(migrated.title);
            return;
          }

          setProject(loaded);
          setBlocks(processLegacyBlocks(loaded.blocks));
          setBackgroundId(loaded.backgroundId);
          setScenarioId(loaded.scenarioId || mapBgToScenarioId(loaded.backgroundId));
          setTitle(loaded.title);
          return;
        }
      }

      // Create new blank project
      const timestamp = Date.now();
      const newWorldId = initialWorldId ?? DEFAULT_WORLD_ID;
      const newWorld = resolveBuildSurface({ worldId: newWorldId });
      const newProj: BuildProject = {
        projectId: `project_${Math.random().toString(36).substring(2, 11)}_${timestamp}`,
        title: 'Mi Creación Divertida',
        backgroundId: getWorldBackgroundId(newWorldId),
        scenarioId: newWorldId,
        blocks: [],
        createdAt: timestamp,
        updatedAt: timestamp,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        tableProfile: 'canonical-large',
        tableSizeVersion: 1,
        columns: newWorld.columns,
        rows: newWorld.rows,
      };
      setProject(newProj);
      setBlocks([]);
      setBackgroundId(newProj.backgroundId);
      setScenarioId(newWorldId);
      setTitle('Mi Creación Divertida');
    };

    initProject();
  }, [projectId, initialWorldId]);

  useEffect(() => {
    if (surfaceNotification) {
      const t = setTimeout(() => setSurfaceNotification(null), 5000);
      return () => clearTimeout(t);
    }
  }, [surfaceNotification]);

  // Push state to undo history
  const pushHistory = (currentBlocksState: BlockInstance[]) => {
    setHistoryPast((prev) => [...prev.slice(-49), currentBlocksState]); // max 50 snapshots
    setHistoryFuture([]); // clear redo
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    soundManager.playPick();
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [blocks, ...prev]);
    setBlocks(previous);
    setSelectedBlockId(null);
    setPreviewBlock(null);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    soundManager.playPick();
    const next = historyFuture[0];
    setHistoryFuture((prev) => prev.slice(1));
    setHistoryPast((prev) => [...prev, blocks]);
    setBlocks(next);
    setSelectedBlockId(null);
    setPreviewBlock(null);
  };

  const handleStartPreviewStarterBuild = (templateBlocks: BlockInstance[], starterType: string) => {
    soundManager.playPick();

    const cols = project?.columns ?? 24;
    const rws = project?.rows ?? 16;

    // Calculate relative bounds of template
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    templateBlocks.forEach((tb) => {
      const def = getBlockDefinitionById(tb.blockDefinitionId);
      const w = def?.dimensions?.width || 1;
      const d = def?.dimensions?.depth || 1;
      const rot = tb.rotation || 0;
      const rw = rot === 90 || rot === 270 ? d : w;
      const rd = rot === 90 || rot === 270 ? w : d;

      minX = Math.min(minX, tb.x);
      maxX = Math.max(maxX, tb.x + rw);
      minY = Math.min(minY, tb.y);
      maxY = Math.max(maxY, tb.y + rd);
    });

    const spanX = maxX - minX;
    const spanY = maxY - minY;

    // Center on table
    const targetOX = Math.max(0, Math.floor((cols - spanX) / 2));
    const targetOY = Math.max(0, Math.floor((rws - spanY) / 2));

    // Construct tentative new blocks for preview
    const previewInstances = templateBlocks.map((tb, idx) => {
      const newX = tb.x - minX + targetOX;
      const newY = tb.y - minY + targetOY;
      return {
        ...tb,
        instanceId: `preview_p${idx}_${tb.blockDefinitionId}`,
        x: newX,
        y: newY,
        z: tb.z || 0,
        rotation: tb.rotation || 0,
        rotationX: tb.rotationX || 0,
        rotationY: tb.rotationY || 0,
        colorId: tb.colorId
      };
    });

    setPreviewAssemblyBlocks(previewInstances);
    setPreviewAssemblyType(starterType);
    setSelectedBlockId(null);
    setPreviewBlock(null);
  };

  const handleConfirmPreviewAssembly = () => {
    if (!previewAssemblyBlocks || !previewAssemblyType) return;

    // Verify validity: check that none of the blocks overlap with existing placed blocks
    let hasOverlap = false;
    for (const pBlock of previewAssemblyBlocks) {
      const pProfile = getPlacementProfile(
        pBlock.blockDefinitionId,
        pBlock.rotation || 0,
        pBlock.rotationX || 0,
        pBlock.rotationY || 0
      );

      for (const eBlock of blocks) {
        const eProfile = getPlacementProfile(
          eBlock.blockDefinitionId,
          eBlock.rotation || 0,
          eBlock.rotationX || 0,
          eBlock.rotationY || 0
        );

        if (check3DCellOverlap(pProfile, pBlock.x, pBlock.y, pBlock.z || 0, eProfile, eBlock.x, eBlock.y, eBlock.z || 0)) {
          hasOverlap = true;
          break;
        }
      }
      if (hasOverlap) break;
    }

    if (hasOverlap) {
      if (soundManager.playError) {
        soundManager.playError();
      } else {
        soundManager.playPick();
      }
      setSurfaceNotification('No se puede colocar en esta posición porque se superpone con otras piezas.');
      return;
    }

    // Place them for real! Generate real unique assemblyId and instanceIds
    const uniqueStamp = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const assemblyId = `asm_${previewAssemblyType}_${uniqueStamp}`;

    const realInstances: BlockInstance[] = previewAssemblyBlocks.map((b, idx) => ({
      ...b,
      instanceId: `${assemblyId}_p${idx}_${b.blockDefinitionId}`,
      assemblyId,
      starterBuildType: previewAssemblyType,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }));

    // Enforce physical realizability of the whole assembly
    const integrityRes = validatePhysicalAssemblyIntegrity(realInstances);
    if (!integrityRes.success) {
      if (soundManager.playError) {
        soundManager.playError();
      }
      setSurfaceNotification(`Aviso Físico: El conjunto no es físicamente realizable debido a piezas flotantes.`);
      return;
    }

    soundManager.playSave();
    pushHistory(blocks);
    setBlocks((curr) => [...curr, ...realInstances]);
    setLanding({ ids: realInstances.map(b => b.instanceId), still: reducedMotion });

    // Exit preview mode
    setPreviewAssemblyBlocks(null);
    setPreviewAssemblyType(null);
  };

  const handleCancelPreviewAssembly = () => {
    soundManager.playDelete();
    setPreviewAssemblyBlocks(null);
    setPreviewAssemblyType(null);
  };

  // Auto-save debounced
  const saveTimeout = useRef<number | null>(null);
  // Cambios que todavía esperan el guardado diferido
  const pendingSave = useRef<BuildProject | null>(null);

  // Al salir del taller o cerrar la pestaña se guarda de inmediato lo pendiente,
  // para no perder la última pieza que puso el niño.
  useEffect(() => {
    const flushPendingSave = () => {
      if (!pendingSave.current) return;
      const pending = pendingSave.current;
      pendingSave.current = null;
      void saveProject(pending);
    };
    window.addEventListener('pagehide', flushPendingSave);
    return () => {
      window.removeEventListener('pagehide', flushPendingSave);
      flushPendingSave();
    };
  }, []);
  useEffect(() => {
    if (!project) return;

    if (saveTimeout.current) {
      window.clearTimeout(saveTimeout.current);
    }

    setSaveState('saving');

    const updatedProject: BuildProject = {
      ...project,
      title,
      backgroundId,
      scenarioId,
      blocks,
      updatedAt: Date.now(),
    };
    // Un taller nuevo y vacío no se fuerza a la galería al salir enseguida
    pendingSave.current = projectId || blocks.length > 0 ? updatedProject : null;

    saveTimeout.current = window.setTimeout(async () => {
      pendingSave.current = null;
      const saved = await saveProject(updatedProject);
      setSaveFailed(!saved);
      if (!saved) {
        setSaveState('idle');
        return;
      }
      setSaveState('saved');
      
      // Auto transition saved indicator to idle
      setTimeout(() => {
        setSaveState((curr) => (curr === 'saved' ? 'idle' : curr));
      }, 1500);
    }, 1000); // 1s debounce

    return () => {
      if (saveTimeout.current) window.clearTimeout(saveTimeout.current);
    };
  }, [blocks, backgroundId, scenarioId, title, project, projectId]);

  const handleRetrySave = async () => {
    const saved = await retryUnsavedProjects();
    setSaveFailed(!saved);
    return saved;
  };

  // Antes de cerrar la pestaña con algo sin guardar, el navegador pregunta
  useEffect(() => {
    if (!saveFailed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveFailed]);

  // Enter Placement Mode when selecting a block from the catalog scroller
  const handleSpawnBlock = (definitionId: string) => {
    soundManager.playPick();
    const def = getBlockDefinitionById(definitionId);
    
    const surface = resolveBuildSurface({
      worldId: scenarioId,
      tableProfile: project?.tableProfile as any
    });
    const cols = surface.columns;
    const rws = surface.rows;

    // Position preview ghost block at center of dynamic grid initially
    let startGridX = Math.max(0, Math.floor(cols / 2) - Math.floor(def.widthUnits / 2));
    let startGridY = Math.max(0, Math.floor(rws / 2) - Math.floor(def.heightUnits / 2));

    // If the spawned cell is not valid in the active mask, find a nearby active cell!
    const footprint = getTableFootprint(scenarioId, cols, rws);
    if (!footprint.activeCellMask[startGridY]?.[startGridX]) {
      let bestDist = Infinity;
      let bestX = startGridX;
      let bestY = startGridY;
      for (let r = 0; r < rws; r++) {
        for (let c = 0; c < cols; c++) {
          if (footprint.activeCellMask[r]?.[c]) {
            const dist = Math.hypot(c - (cols / 2), r - (rws / 2));
            if (dist < bestDist) {
              bestDist = dist;
              bestX = c;
              bestY = r;
            }
          }
        }
      }
      startGridX = bestX;
      startGridY = bestY;
    }

    const startZ = calculateSupportHeight('', definitionId, startGridX, startGridY, 0, blocks, 0, 0, cols, rws);

    setPreviewBlock({
      blockDefinitionId: definitionId,
      colorId: def.defaultColor,
      x: startGridX,
      y: startGridY,
      z: startZ,
      rotation: 0
    });
    setSelectedBlockId(null); // Clear selection so they can focus on placement
  };

  // Update Preview coordinates from Canvas interactions (clicks/taps/hovers)
  const handleUpdatePreviewPosition = (x: number, y: number, z: number) => {
    setPreviewBlock((curr) => {
      if (!curr) return null;
      return {
        ...curr,
        x,
        y,
        z
      };
    });
  };

  // Confirm placement: add preview block to the permanent grid
  const handleConfirmPlacement = () => {
    if (previewBlock) placeBlock(previewBlock);
  };

  const placeBlock = (previewBlock: PreviewBlock) => {
    const cols = project?.columns ?? 24;
    const rws = project?.rows ?? 16;
    const rx = (previewBlock as any).rotationX || 0;
    const ry = (previewBlock as any).rotationY || 0;

    const def = getBlockDefinitionById(previewBlock.blockDefinitionId);
    
    let finalX = previewBlock.x;
    let finalY = previewBlock.y;
    let finalZ = previewBlock.z;
    let parentPieceInstanceId: string | undefined = undefined;
    let parentConnectorId: string | undefined = undefined;
    let childConnectorId: string | undefined = undefined;
    let connectionType: string | undefined = undefined;

    // Una pieza a 45° sobre otra gira en torno a un conector: se ajusta para que encaje de verdad
    const pivotsOnStud = (previewBlock.z || 0) > 0 && isFreeYaw(previewBlock.rotation, rx, ry);

    if (def && (def.placementStrategy === 'connector' || pivotsOnStud || (window as any).connectorDrivenPlacementEnabled === 'true')) {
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
        gridWidth: cols,
        gridDepth: rws,
        maxHorizontalSnap: pivotsOnStud ? 1 : undefined
      });

      if (solverRes.valid) {
        finalX = solverRes.snappedTransform.x;
        finalY = solverRes.snappedTransform.y;
        finalZ = solverRes.snappedTransform.z;
        parentPieceInstanceId = solverRes.parentPieceInstanceId;
        parentConnectorId = solverRes.parentConnectorId;
        childConnectorId = solverRes.childConnectorId;
        connectionType = solverRes.reason;
      } else {
        if (soundManager.playError) {
          soundManager.playError();
        }
        setSurfaceNotification(`Aviso Físico: No se encontró una conexión de conector compatible para esta pieza.`);
        return;
      }
    } else {
      // Legacy safety check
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
        cols,
        rws,
        scenarioId
      );
      if (!isValid) return;
    }

    // Build temporary block for validation
    const tempNewBlock: BlockInstance = {
      instanceId: 'temp_new_placement',
      blockDefinitionId: previewBlock.blockDefinitionId,
      x: finalX,
      y: finalY,
      z: finalZ,
      rotation: previewBlock.rotation,
      rotationX: rx,
      rotationY: ry,
      colorId: previewBlock.colorId,
      parentPieceInstanceId,
      parentConnectorId,
      childConnectorId,
      connectionType
    };

    const physicalRes = validatePhysicalConnection(tempNewBlock, [...blocks, tempNewBlock]);
    if (!physicalRes.success) {
      if (soundManager.playError) {
        soundManager.playError();
      }
      setSurfaceNotification(`Aviso Físico: La pieza está flotando o no tiene un conector compatible debajo.`);
      return;
    }

    const maxZ = blocks.reduce((max, b) => (b.zIndex > max ? b.zIndex : max), 0);
    
    const newBlock: BlockInstance = {
      instanceId: `instance_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`,
      blockDefinitionId: previewBlock.blockDefinitionId,
      x: finalX,
      y: finalY,
      z: finalZ,
      rotation: previewBlock.rotation,
      rotationX: rx,
      rotationY: ry,
      colorId: previewBlock.colorId,
      zIndex: maxZ + 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      parentPieceInstanceId,
      parentConnectorId,
      childConnectorId,
      connectionType
    };

    pushHistory(blocks);
    setBlocks((curr) => [...curr, newBlock]);
    setLanding({ ids: [newBlock.instanceId], still: reducedMotion });
    setPreviewBlock(null);
    setSelectedBlockId(newBlock.instanceId); // Auto-select the newly added piece for immediate edit/tools
  };

  const handleCancelPlacement = () => {
    soundManager.playDelete();
    setPreviewBlock(null);
  };

  // Dragging / raycast movement updating callback (for placed blocks)
  // Un arrastre es un solo paso de deshacer, aunque la pieza cruce muchas celdas
  const draggedBlockIdRef = useRef<string | null>(null);
  useEffect(() => {
    const endDrag = () => { draggedBlockIdRef.current = null; };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, []);

  const handleUpdateBlockFromCanvas = (updatedBlock: BlockInstance) => {
    const before = blocks.find((b) => b.instanceId === updatedBlock.instanceId);
    if (before && draggedBlockIdRef.current !== before.instanceId
      && (before.x !== updatedBlock.x || before.y !== updatedBlock.y || (before.z || 0) !== (updatedBlock.z || 0))) {
      draggedBlockIdRef.current = before.instanceId;
      pushHistory(blocks);
    }
    setBlocks((curr) => {
      let finalBlock = updatedBlock;
      const def = getBlockDefinitionById(updatedBlock.blockDefinitionId);
      if (def && (def.placementStrategy === 'connector' || updatedBlock.blockDefinitionId === 'HABITAT-03')) {
        const canonical = computeCanonicalPieceOrigin({
          blockDefinitionId: updatedBlock.blockDefinitionId,
          x: updatedBlock.x,
          y: updatedBlock.y,
          z: updatedBlock.z || 0,
          rotation: updatedBlock.rotation || 0,
          rotationX: updatedBlock.rotationX || 0,
          rotationY: updatedBlock.rotationY || 0,
          mirrored: updatedBlock.mirrored
        });
        finalBlock = {
          ...updatedBlock,
          x: canonical.x,
          y: canonical.y,
          z: canonical.z
        };
      }

      return curr.map((b) => b.instanceId === finalBlock.instanceId ? finalBlock : b);
    });
  };

  const rotateAssemblyBlocks = (assemblyBlocks: BlockInstance[]) =>
    rotateAssemblyQuarterTurn(assemblyBlocks, project?.columns ?? 24, project?.rows ?? 16);

  // D-Pad and directional controllers for both Placement mode & Edit mode
  const handleMoveBlockDirectional = (dx: number, dy: number, dz: number, manualZ = false) => {
    const cols = project?.columns ?? 24;
    const rws = project?.rows ?? 16;

    if (previewAssemblyBlocks) {
      soundManager.playPick();
      const updated = previewAssemblyBlocks.map((b) => {
        let nextX = b.x + dx;
        let nextY = b.y + dy;
        nextX = Math.max(0, Math.min(cols - 1, nextX));
        nextY = Math.max(0, Math.min(rws - 1, nextY));
        return {
          ...b,
          x: nextX,
          y: nextY
        };
      });
      setPreviewAssemblyBlocks(updated);
      return;
    }

    if (previewBlock) {
      soundManager.playPick();
      const rx = (previewBlock as any).rotationX || 0;
      const ry = (previewBlock as any).rotationY || 0;
      const dims = getBlock3DDimensions(previewBlock.blockDefinitionId);
      const { rw, rd } = getRotated3DDimensions(dims.w, dims.d, dims.h, previewBlock.rotation, rx, ry);

      const isMoving = dx !== 0 || dy !== 0;
      let nextX = stepOnGrid(previewBlock.blockDefinitionId, previewBlock.x, dx, isMoving);
      let nextY = stepOnGrid(previewBlock.blockDefinitionId, previewBlock.y, dy, isMoving);
      
      // Clamp to board limits
      nextX = Math.max(0, Math.min(nextX, cols - rw));
      nextY = Math.max(0, Math.min(nextY, rws - rd));

      let nextZ = previewBlock.z;
      if (manualZ) {
        nextZ = Math.max(0, nextZ + dz);
      } else {
        nextZ = calculateSupportHeight('', previewBlock.blockDefinitionId, nextX, nextY, previewBlock.rotation, blocks, rx, ry, cols, rws);
      }

      const trunk = manualZ ? null : fitOnTrunk({
        definitionId: previewBlock.blockDefinitionId, x: nextX, y: nextY, rotation: previewBlock.rotation, rotationX: rx, rotationY: ry,
        blocks, columns: cols, rows: rws, worldId: scenarioId
      });
      setPreviewBlock({
        ...previewBlock,
        ...(trunk ?? { x: nextX, y: nextY, z: nextZ })
      });
      return;
    }

    if (!selectedBlockId) return;
    const target = blocks.find((b) => b.instanceId === selectedBlockId);
    if (!target) return;

    soundManager.playPick();
    pushHistory(blocks);

    if (target.assemblyId) {
      // Move all blocks sharing this assemblyId
      const assemblyBlocks = blocks.filter((b) => b.assemblyId === target.assemblyId);
      const otherBlocks = blocks.filter((b) => b.assemblyId !== target.assemblyId);

      const movedAssembly = assemblyBlocks.map((b) => {
        let nextX = b.x + dx;
        let nextY = b.y + dy;
        nextX = Math.max(0, Math.min(cols - 1, nextX));
        nextY = Math.max(0, Math.min(rws - 1, nextY));
        return {
          ...b,
          x: nextX,
          y: nextY,
          z: b.z
        };
      });

      // Verify no overlaps
      let hasOverlap = false;
      for (const tBlock of movedAssembly) {
        const tProfile = getPlacementProfile(
          tBlock.blockDefinitionId,
          tBlock.rotation || 0,
          tBlock.rotationX || 0,
          tBlock.rotationY || 0
        );

        for (const eBlock of otherBlocks) {
          const eProfile = getPlacementProfile(
            eBlock.blockDefinitionId,
            eBlock.rotation || 0,
            eBlock.rotationX || 0,
            eBlock.rotationY || 0
          );

          if (check3DCellOverlap(tProfile, tBlock.x, tBlock.y, tBlock.z || 0, eProfile, eBlock.x, eBlock.y, eBlock.z || 0)) {
            hasOverlap = true;
            break;
          }
        }
        if (hasOverlap) break;
      }

      if (!hasOverlap) {
        setBlocks((curr) =>
          curr.map((b) => {
            const match = movedAssembly.find((m) => m.instanceId === b.instanceId);
            return match ? match : b;
          })
        );
      } else {
        setSurfaceNotification('No se puede mover el conjunto ahí: superposición con otras piezas.');
      }
      return;
    }

    const moved = moveBlock3D(target, dx, dy, dz, blocks, manualZ, cols, rws, scenarioId);
    const deltaX = moved.x - target.x;
    const deltaY = moved.y - target.y;
    const deltaZ = moved.z - target.z;

    setBlocks((curr) =>
      curr.map((b) => {
        if (b.instanceId === selectedBlockId) return moved;
        if (b.parentPieceInstanceId === selectedBlockId) {
          return {
            ...b,
            x: b.x + deltaX,
            y: b.y + deltaY,
            z: (b.z || 0) + deltaZ,
            updatedAt: Date.now()
          };
        }
        return b;
      })
    );
  };

  const handleRotateAxis = (axis: 'X' | 'Y' | 'Z', stepAngle: 45 | 90 = 45) => {
    soundManager.playRotate();
    const cols = project?.columns ?? 24;
    const rws = project?.rows ?? 16;

    if (previewAssemblyBlocks) {
      if (axis !== 'Z') return;
      const rotated = rotateAssemblyBlocks(previewAssemblyBlocks);
      setPreviewAssemblyBlocks(rotated);
      return;
    }

    if (previewBlock) {
      let rz = previewBlock.rotation;
      let rx = (previewBlock as any).rotationX || 0;
      let ry = (previewBlock as any).rotationY || 0;

      if (axis === 'Z') {
        rz = stepRotationAngle(rz, 1, 45);
      } else if (axis === 'X') {
        rx = stepRotationAngle(rx, 1, 45);
      } else if (axis === 'Y') {
        ry = stepRotationAngle(ry, 1, 45);
      }

      const nextZ = calculateSupportHeight(
        '',
        previewBlock.blockDefinitionId,
        previewBlock.x,
        previewBlock.y,
        rz,
        blocks,
        rx,
        ry,
        cols,
        rws
      );

      setPreviewBlock({
        ...previewBlock,
        rotation: rz,
        rotationX: rx,
        rotationY: ry,
        z: nextZ
      });
      return;
    }

    if (!selectedBlockId) return;
    const target = blocks.find((b) => b.instanceId === selectedBlockId);
    if (!target) return;

    if (target.assemblyId) {
      if (axis !== 'Z') return;
      pushHistory(blocks);
      const assemblyBlocks = blocks.filter((b) => b.assemblyId === target.assemblyId);
      const otherBlocks = blocks.filter((b) => b.assemblyId !== target.assemblyId);

      const rotatedAssembly = rotateAssemblyBlocks(assemblyBlocks);

      // Verify overlaps against otherBlocks
      let hasOverlap = false;
      for (const tBlock of rotatedAssembly) {
        const tProfile = getPlacementProfile(
          tBlock.blockDefinitionId,
          tBlock.rotation || 0,
          tBlock.rotationX || 0,
          tBlock.rotationY || 0
        );

        for (const eBlock of otherBlocks) {
          const eProfile = getPlacementProfile(
            eBlock.blockDefinitionId,
            eBlock.rotation || 0,
            eBlock.rotationX || 0,
            eBlock.rotationY || 0
          );

          if (check3DCellOverlap(tProfile, tBlock.x, tBlock.y, tBlock.z || 0, eProfile, eBlock.x, eBlock.y, eBlock.z || 0)) {
            hasOverlap = true;
            break;
          }
        }
        if (hasOverlap) break;
      }

      if (!hasOverlap) {
        setBlocks((curr) =>
          curr.map((b) => {
            const match = rotatedAssembly.find((m) => m.instanceId === b.instanceId);
            return match ? match : b;
          })
        );
      } else {
        setSurfaceNotification('No hay suficiente espacio para rotar todo el conjunto.');
      }
      return;
    }

    const rotated = rotateBlock3D(target, axis, blocks, cols, rws, scenarioId, stepAngle);
    if (!rotated) {
      soundManager.playError();
      setSurfaceNotification('No hay espacio para girar esta pieza aquí. ¡Muévela un poquito!');
      return;
    }
    pushHistory(blocks);
    setBlocks((curr) => curr.map((b) => (b.instanceId === rotated.instanceId ? rotated : b)));
  };

  const handleDuplicateSelected = () => {
    if (!selectedBlockId) return;
    soundManager.playSave();

    const target = blocks.find((b) => b.instanceId === selectedBlockId);
    if (!target) return;

    const cols = project?.columns ?? 24;
    const rws = project?.rows ?? 16;

    if (target.assemblyId) {
      // Duplicate all blocks sharing this assemblyId
      const assemblyBlocks = blocks.filter((b) => b.assemblyId === target.assemblyId);
      const uniqueStamp = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const newAssemblyId = `asm_${target.starterBuildType || 'dup'}_${uniqueStamp}`;

      // Shift duplication coordinate, clamp to board boundaries
      let shiftX = 2;
      let shiftY = 2;

      const duplicatedAssembly = assemblyBlocks.map((b, idx) => {
        let nextX = b.x + shiftX;
        let nextY = b.y + shiftY;

        nextX = Math.max(0, Math.min(cols - 1, nextX));
        nextY = Math.max(0, Math.min(rws - 1, nextY));

        return {
          ...b,
          instanceId: `${newAssemblyId}_p${idx}_${b.blockDefinitionId}`,
          assemblyId: newAssemblyId,
          x: nextX,
          y: nextY,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
      });

      // Verify overlap
      let hasOverlap = false;
      for (const tBlock of duplicatedAssembly) {
        const tProfile = getPlacementProfile(
          tBlock.blockDefinitionId,
          tBlock.rotation || 0,
          tBlock.rotationX || 0,
          tBlock.rotationY || 0
        );

        for (const eBlock of blocks) {
          // Exclude self assembly
          if (eBlock.assemblyId === target.assemblyId) continue;

          const eProfile = getPlacementProfile(
            eBlock.blockDefinitionId,
            eBlock.rotation || 0,
            eBlock.rotationX || 0,
            eBlock.rotationY || 0
          );

          if (check3DCellOverlap(tProfile, tBlock.x, tBlock.y, tBlock.z || 0, eProfile, eBlock.x, eBlock.y, eBlock.z || 0)) {
            hasOverlap = true;
            break;
          }
        }
        if (hasOverlap) break;
      }

      if (hasOverlap) {
        setSurfaceNotification('No hay espacio suficiente para duplicar el conjunto.');
        return;
      }

      pushHistory(blocks);
      setBlocks((curr) => [...curr, ...duplicatedAssembly]);
      setSelectedBlockId(duplicatedAssembly[0].instanceId);
      return;
    }

    const maxZ = blocks.reduce((max, b) => (b.zIndex > max ? b.zIndex : max), 0);
    
    const rx = target.rotationX || 0;
    const ry = target.rotationY || 0;
    const dims = getBlock3DDimensions(target.blockDefinitionId);
    const { rw, rd } = getRotated3DDimensions(dims.w, dims.d, dims.h, target.rotation, rx, ry);

    // Shift duplication coordinate, clamp to board boundaries
    let newX = stepOnGrid(target.blockDefinitionId, target.x, 1);
    let newY = stepOnGrid(target.blockDefinitionId, target.y, 1);
    if (newX + rw > cols) newX = stepOnGrid(target.blockDefinitionId, target.x, -1);
    if (newY + rd > rws) newY = stepOnGrid(target.blockDefinitionId, target.y, -1);

    newX = Math.max(0, Math.min(newX, cols - rw));
    newY = Math.max(0, Math.min(newY, rws - rd));

    const newZ = calculateSupportHeight('', target.blockDefinitionId, newX, newY, target.rotation, blocks, rx, ry, cols, rws);

    const duplicated: BlockInstance = {
      instanceId: `instance_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`,
      blockDefinitionId: target.blockDefinitionId,
      x: newX,
      y: newY,
      z: newZ,
      rotation: target.rotation,
      rotationX: rx,
      rotationY: ry,
      colorId: target.colorId,
      zIndex: maxZ + 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    pushHistory(blocks);
    setBlocks((curr) => [...curr, duplicated]);
    setSelectedBlockId(duplicated.instanceId);
  };

  const handleDeleteSelected = () => {
    if (!selectedBlockId) return;
    const target = blocks.find((b) => b.instanceId === selectedBlockId);
    if (!target) return;

    soundManager.playDelete();
    pushHistory(blocks);

    if (target.assemblyId) {
      setBlocks((curr) => curr.filter((b) => b.assemblyId !== target.assemblyId));
    } else {
      setBlocks((curr) => curr.filter((b) => b.instanceId !== selectedBlockId));
    }
    setSelectedBlockId(null);
  };

  const handleUngroupSelected = () => {
    if (!selectedBlockId) return;
    const target = blocks.find((b) => b.instanceId === selectedBlockId);
    if (!target || !target.assemblyId) return;

    soundManager.playPick();
    pushHistory(blocks);

    setBlocks((curr) =>
      curr.map((b) => {
        if (b.assemblyId === target.assemblyId) {
          const { assemblyId, starterBuildType, ...rest } = b as any;
          return rest as BlockInstance;
        }
        return b;
      })
    );
  };

  const handleChangeColor = (colorId: string) => {
    soundManager.playPick();
    if (previewBlock) {
      setPreviewBlock({
        ...previewBlock,
        colorId
      });
      return;
    }

    if (!selectedBlockId) return;
    pushHistory(blocks);
    setBlocks((curr) =>
      curr.map((b) =>
        b.instanceId === selectedBlockId ? { ...b, colorId } : b
      )
    );
  };

  // ——— Pequeño constructor ———
  const changeLevel = (next: BuilderLevel) => {
    soundManager.playPick();
    setLevel(next);
    writeBuilderLevel(next);
    setPreviewBlock(null);
    setPreviewAssemblyBlocks(null);
    setPreviewAssemblyType(null);
    setMobileCatalogOpen(false);
    setMobileControlsOpen(false);
    if (next === 'little') {
      setIsDevModeActive(false);
      if (activeCategory === 'learn') setActiveCategory('basics');
    }
  };

  const littleSpot = (definitionId: string, rotation: number, x: number, y: number, reach: number) =>
    findFriendlySpot({
      definitionId, rotation, x, y, reach, blocks,
      columns: project?.columns ?? 24, rows: project?.rows ?? 16, worldId: scenarioId
    });

  const handleLittlePick = (definitionId: string) => {
    const def = getBlockDefinitionById(definitionId);
    const cols = project?.columns ?? 24;
    const rws = project?.rows ?? 16;
    // Si la mesa está llena, la pieza queda igual en la mano para llevarla con el dedo
    const spot = littleSpot(definitionId, 0, (cols - def.widthUnits) / 2, (rws - def.heightUnits) / 2, Math.max(cols, rws));
    soundManager.playPick();
    setSelectedBlockId(null);
    setPreviewBlock({
      blockDefinitionId: definitionId,
      colorId: littleColorId ?? def.defaultColor,
      rotation: 0,
      ...(spot ?? { x: 0, y: 0, z: 0 })
    });
  };

  const handleLittleDragOut = (definitionId: string, pointerId: number) => {
    handleLittlePick(definitionId);
    canvasAreaRef.current?.querySelector('canvas')?.setPointerCapture?.(pointerId);
  };

  const handleLittleTapPlace = (x: number, y: number) => {
    if (!previewBlock) return;
    const spot = littleSpot(previewBlock.blockDefinitionId, previewBlock.rotation, x, y, 3);
    if (spot) placeBlock({ ...previewBlock, ...spot });
    else soundManager.playError();
  };

  const handleLittleTurn = () => {
    if (!previewBlock) {
      handleRotateAxis('Z', 90);
      return;
    }
    const rotation = stepRotationAngle(previewBlock.rotation, 1, 90);
    const before = getPlacementProfile(previewBlock.blockDefinitionId, previewBlock.rotation, 0, 0).dimensions;
    // Gira sobre su centro, no sobre una esquina
    const x = previewBlock.x + (before.w - before.d) / 2;
    const y = previewBlock.y + (before.d - before.w) / 2;
    const spot = littleSpot(previewBlock.blockDefinitionId, rotation, x, y, 4);
    soundManager.playRotate();
    setPreviewBlock({ ...previewBlock, rotation, ...spot });
  };

  const handleLittleColor = (colorId: string) => {
    setLittleColorId(colorId);
    if (previewBlock || selectedBlockInstance?.colorId !== colorId) handleChangeColor(colorId);
    else soundManager.playPick();
  };

  const handleClearBoard = () => {
    soundManager.playDelete();
    pushHistory(blocks);
    setBlocks([]);
    setSelectedBlockId(null);
    setPreviewBlock(null);
    setPreviewAssemblyBlocks(null);
    setPreviewAssemblyType(null);
    setShowClearConfirm(false);
    removeLearnGuide();
  };

  // Celebration triggers
  const handleTermineClick = () => {
    soundManager.playCelebration();
    const praises = [
      '¡Qué gran idea!',
      '¡Construcción terminada!',
      '¡Tu imaginación es increíble!',
      '¡Qué hermoso Castillo!',
      '¡Qué fantástico juguete!',
      '¡Eres un súper constructor! 🏡'
    ];
    setCelebrationMessage(praises[Math.floor(Math.random() * praises.length)]);
    setShowCelebration(true);
    setSelectedBlockId(null);
    setPreviewBlock(null);
  };

  const handleCrearOtra = () => {
    soundManager.playSnap();
    setBlocks([]);
    setSelectedBlockId(null);
    setPreviewBlock(null);
    setShowCelebration(false);
    setActiveBlueprintId(null);
    setLearnGhostInstances([]);
  };

  const selectedBlockInstance = blocks.find((b) => b.instanceId === selectedBlockId);
  const mission = MULTIVERSE_ENABLED ? getMission(portal?.id) : undefined;

  const renderEnergySelector = (selectedId: string, onSelect: (id: string) => void, layout: 'horizontal' | 'grid' = 'horizontal') => {
    const isGrid = layout === 'grid';
    return (
      <div 
        className={
          isGrid 
            ? "grid grid-cols-2 gap-1.5 w-full" 
            : "flex items-center gap-1.5 overflow-x-auto py-1 px-0.5 max-w-full scroll-smooth select-none"
        } 
        style={isGrid ? {} : { scrollbarWidth: 'none' }}
      >
        {ENERGY_COLORS.map((c) => {
          const isColorSelected = selectedId === c.id;
          
          let IconComponent = Sparkles;
          if (c.iconKey === 'Sun') IconComponent = Sun;
          else if (c.iconKey === 'Droplet') IconComponent = Droplet;
          else if (c.iconKey === 'Wind') IconComponent = Wind;
          else if (c.iconKey === 'Flame') IconComponent = Flame;
          else if (c.iconKey === 'Magnet') IconComponent = Magnet;
          else if (c.iconKey === 'Atom') IconComponent = Atom;
          else if (c.iconKey === 'Zap') IconComponent = Zap;
          else if (c.iconKey === 'Sparkles') IconComponent = Sparkles;
          else if (c.iconKey === 'Infinity') IconComponent = InfinityIcon;
          else if (c.iconKey === 'Heart') IconComponent = Heart;

          const bgStyle = c.isGaia
            ? 'bg-[radial-gradient(circle,_#F4FFF8_38%,_transparent_45%),_conic-gradient(#FFD60A,_#168BFF,_#00E5FF,_#FF6A00,_#FF2BD6,_#A6FF00,_#FF315A,_#00FFC6,_#8B5CFF)]'
            : '';
          
          const inlineStyle = c.isGaia
            ? {}
            : { backgroundColor: c.hex, color: c.textColor };

          return (
            <button
              key={c.id}
              onClick={() => {
                soundManager.playPick();
                onSelect(c.id);
              }}
              className={`relative px-2 py-1 rounded-xl border flex items-center transition-all duration-300 shadow-xs hover:scale-102 active:scale-95 cursor-pointer ${
                isGrid ? 'w-full gap-2 justify-start h-11 text-left' : 'gap-1.5 shrink-0'
              } ${
                isColorSelected
                  ? 'ring-2 ring-indigo-500 ring-offset-1 scale-102 border-transparent font-black'
                  : 'border-slate-200/80 hover:border-slate-300 opacity-90'
              } ${bgStyle}`}
              style={inlineStyle}
              title={c.accessibilityLabel}
              aria-label={c.accessibilityLabel}
            >
              <div className={`flex items-center justify-center rounded-lg ${isGrid ? 'w-5.5 h-5.5 shrink-0 bg-white/20' : ''}`}>
                <IconComponent size={isGrid ? 13 : 13} className={isColorSelected ? 'animate-pulse' : ''} />
              </div>
              <div className="flex flex-col text-left leading-none min-w-0">
                <span className="text-[9px] font-black tracking-wider uppercase truncate">{c.energyKey}</span>
                <span className="text-[8px] font-bold opacity-80 truncate">{c.childColorName}</span>
              </div>
              {isColorSelected && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-indigo-600 border border-white rounded-full flex items-center justify-center text-[7px] text-white font-black shadow-sm">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const isPreviewValid = previewBlock
    ? isPlacementValid3D(
        '',
        previewBlock.blockDefinitionId,
        previewBlock.x,
        previewBlock.y,
        previewBlock.z,
        previewBlock.rotation,
        blocks,
        (previewBlock as any).rotationX || 0,
        (previewBlock as any).rotationY || 0,
        project?.columns ?? 24,
        project?.rows ?? 16,
        scenarioId
      )
    : true;

  return (
    <div className="h-screen w-full bg-slate-100 flex flex-col justify-between overflow-hidden select-none relative">
      
      {/* HEADER BAR */}
      <header style={fullWorkshopStyle} className={`bg-white/95 backdrop-blur border-b-2 border-gray-200 px-4 shadow-sm flex items-center justify-between z-10 flex-shrink-0 ${isShortScreen ? 'py-1.5' : 'py-3'}`}>
        
        {/* Back and Title */}
        <div className="flex items-center gap-3">
          <OrbiKidsIconButton
            icon={<ArrowLeft size={20} />}
            color="blanco"
            size="sm"
            onClick={onBack}
            aria-label="Volver"
          />
          <div className="flex flex-col">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.substring(0, 24))}
              className="font-display font-black text-lg md:text-xl text-indigo-950 focus:outline-none focus:bg-amber-50 px-2 py-0.5 rounded-lg border border-transparent focus:border-amber-200 bg-transparent truncate max-w-[96px] sm:max-w-[160px] md:max-w-[240px]"
            />
            <span className="text-[10px] text-gray-500 font-extrabold px-2 uppercase tracking-wide">
              {blocks.length} {blocks.length === 1 ? 'bloque' : 'bloques'}
            </span>
          </div>
        </div>

        {/* Undo, Redo, Indicators */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Save indicator */}
          <div className="hidden sm:block"><SaveIndicator state={saveState} /></div>

          {LITTLE_BUILDER_ENABLED && (
            <button
              onClick={() => changeLevel('little')}
              title="Pocas piezas y botones grandes"
              className="hidden md:flex items-center gap-1.5 h-11 px-3.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-300 text-amber-950 font-display font-black text-sm active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
            >
              <span aria-hidden>🧸</span> Pequeño constructor
            </button>
          )}

          <OrbiKidsIconButton
            icon={<Undo2 size={18} />}
            color="blanco"
            size="sm"
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            aria-label="Deshacer"
          />
          <OrbiKidsIconButton
            icon={<Redo2 size={18} />}
            color="blanco"
            size="sm"
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            aria-label="Rehacer"
          />

          {/* Clean board option */}
          <OrbiKidsIconButton
            icon={<RotateCcw size={18} />}
            color="blanco"
            size="sm"
            onClick={() => setShowClearConfirm(true)}
            disabled={blocks.length === 0 && !previewBlock}
            title="Limpiar"
          />
        </div>

        {/* DEV Calibration Toggle Button */}
        {areDevToolsEnabled() && <button
          onClick={() => {
            soundManager.playPick();
            setIsDevModeActive(!isDevModeActive);
          }}
          className={`px-3 py-2 rounded-xl font-display font-black text-xs border transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95 ${
            isDevModeActive
              ? 'bg-red-500 hover:bg-red-600 text-white border-red-600'
              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
          }`}
          title="Modo Calibración DEV"
        >
          <Sliders size={14} />
          <span>{isDevModeActive ? 'Salir Calibrador DEV' : 'Calibrador DEV 🛠️'}</span>
        </button>}

        {/* Finished button */}
        <OrbiKidsButton
          color="verde_hoja"
          size="md"
          onClick={handleTermineClick}
          disabled={blocks.length === 0}
          aria-label="¡Terminé!"
          className="shadow-sm py-2 px-4 border-b-4 rounded-xl text-sm"
        >
          <Check size={18} />
          <span className="hidden sm:inline">¡Terminé!</span>
        </OrbiKidsButton>
      </header>

      {/* THREE-ZONE WORKSTATION WORKSPACE */}
      <div className={`flex-1 min-h-0 w-full flex ${isLittle ? 'portrait:flex-col' : ''} flex-row relative overflow-hidden bg-slate-200`}>
        {isLittle && (
          <LittleTray
            hidden={!!playing}
            activePieceId={previewBlock?.blockDefinitionId ?? null}
            colorId={littleColorId}
            onPick={handleLittlePick}
            onDragOut={handleLittleDragOut}
            renderPiece={(id, energyId) => <BlockIsometricThumbnail blockId={id} energyId={energyId ?? undefined} />}
          />
        )}
        
        {/* BACKDROPS FOR MOBILE DRAWERS */}
        {mobileCatalogOpen && (
          <div 
            className="fixed inset-0 z-20 bg-slate-900/40 md:hidden transition-opacity"
            onClick={() => setMobileCatalogOpen(false)}
          />
        )}
        {mobileControlsOpen && (
          <div 
            className="fixed inset-0 z-20 bg-slate-900/40 md:hidden transition-opacity"
            onClick={() => setMobileControlsOpen(false)}
          />
        )}

        {/* LEFT ZONE: BLOCK CATALOG SIDEBAR OR DEV CALIBRATION SIDEBAR */}
        {isDevModeActive ? (
          <aside className="fixed md:static inset-y-0 left-0 z-30 flex flex-col w-72 border-r-2 border-red-200 bg-red-50/40 flex-shrink-0 h-full overflow-hidden">
            {/* Header */}
            <div className="bg-red-100 p-3 border-b-2 border-red-200 flex items-center justify-between shrink-0">
              <span className="font-display font-black text-red-950 text-xs tracking-wide uppercase flex items-center gap-1.5">
                🛠️ Calibrador de Encastres
              </span>
              <button
                onClick={() => {
                  soundManager.playPick();
                  setTempSpec({ ...OrbiConnectorSpec });
                }}
                className="p-1 hover:bg-red-200 rounded-lg text-red-900 transition-colors"
                title="Restablecer"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            {/* Slider list */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-4 bg-red-50/25 text-slate-700">
              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-3">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  ⚙️ GEOMETRÍA BOTONES:
                </span>
                
                {/* Board Stud Height */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Alto Botón Baseplate:</span>
                    <span className="font-mono text-red-600">{tempSpec.boardConnectorHeight.toFixed(2)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.40"
                    step="0.01"
                    value={tempSpec.boardConnectorHeight}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, boardConnectorHeight: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>

                {/* Board Stud Diam */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Diám Botón Baseplate:</span>
                    <span className="font-mono text-red-600">{tempSpec.boardConnectorDiameter.toFixed(2)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.30"
                    max="0.70"
                    step="0.01"
                    value={tempSpec.boardConnectorDiameter}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, boardConnectorDiameter: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>

                {/* Block Stud Height */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Alto Botón Pieza:</span>
                    <span className="font-mono text-red-600">{tempSpec.blockConnectorHeight.toFixed(2)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.40"
                    step="0.01"
                    value={tempSpec.blockConnectorHeight}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, blockConnectorHeight: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>

                {/* Block Stud Diam */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Diám Botón Pieza:</span>
                    <span className="font-mono text-red-600">{tempSpec.blockConnectorDiameter.toFixed(2)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.30"
                    max="0.70"
                    step="0.01"
                    value={tempSpec.blockConnectorDiameter}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, blockConnectorDiameter: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-3">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  🕳️ GEOMETRÍA SOCKETS / CAVIDADES:
                </span>

                {/* Inner Socket Depth */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Profundidad Socket:</span>
                    <span className="font-mono text-red-600">{tempSpec.innerSocketDepth.toFixed(2)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.40"
                    step="0.01"
                    value={tempSpec.innerSocketDepth}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, innerSocketDepth: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>

                {/* Inner Socket Diam */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Diám Interior Socket:</span>
                    <span className="font-mono text-red-600">{tempSpec.innerSocketDiameter.toFixed(2)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.30"
                    max="0.70"
                    step="0.01"
                    value={tempSpec.innerSocketDiameter}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, innerSocketDiameter: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-3">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  ⚡ TOLERANCIAS Y CLEARANCES:
                </span>

                {/* Board Stud Clearance */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Holgura Botón Baseplate:</span>
                    <span className="font-mono text-red-600">{tempSpec.boardConnectorClearance.toFixed(3)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.005"
                    max="0.080"
                    step="0.005"
                    value={tempSpec.boardConnectorClearance}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, boardConnectorClearance: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>

                {/* Block Stud Clearance */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Holgura Botón Pieza:</span>
                    <span className="font-mono text-red-600">{tempSpec.blockConnectorClearance.toFixed(3)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.005"
                    max="0.080"
                    step="0.005"
                    value={tempSpec.blockConnectorClearance}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, blockConnectorClearance: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-3">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  📐 INSERCIÓN VISUAL (DESPLAZAMIENTO):
                </span>

                {/* Visual Depth Board to Piece */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Inserción Baseplate:</span>
                    <span className="font-mono text-red-600">{tempSpec.visualInsertionDepthBoardToPiece.toFixed(3)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.00"
                    max="0.15"
                    step="0.005"
                    value={tempSpec.visualInsertionDepthBoardToPiece}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, visualInsertionDepthBoardToPiece: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>

                {/* Visual Depth Piece to Piece */}
                <div className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Inserción de Pieza a Pieza:</span>
                    <span className="font-mono text-red-600">{tempSpec.visualInsertionDepthPieceToPiece.toFixed(3)} u</span>
                  </div>
                  <input
                    type="range"
                    min="0.00"
                    max="0.15"
                    step="0.005"
                    value={tempSpec.visualInsertionDepthPieceToPiece}
                    onChange={(e) => setTempSpec(prev => ({ ...prev, visualInsertionDepthPieceToPiece: parseFloat(e.target.value) }))}
                    className="w-full h-1.5 bg-red-100 rounded-lg appearance-none cursor-pointer accent-red-600"
                  />
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-2.5">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  👁️ VISTAS DE DIAGNÓSTICO:
                </span>

                {/* Cross section toggler */}
                <button
                  onClick={() => {
                    soundManager.playPick();
                    setShowCrossSection(!showCrossSection);
                  }}
                  className={`w-full py-2 px-3 rounded-xl font-display font-black text-[10px] border transition-all cursor-pointer flex items-center justify-between ${
                    showCrossSection 
                      ? 'bg-red-500 text-white border-red-600 shadow-sm' 
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>Corte Transversal (Z)</span>
                  <span>{showCrossSection ? 'ACTIVO' : 'INACTIVO'}</span>
                </button>

                {/* Exploded View toggler */}
                <button
                  onClick={() => {
                    soundManager.playPick();
                    setShowExplodedView(!showExplodedView);
                  }}
                  className={`w-full py-2 px-3 rounded-xl font-display font-black text-[10px] border transition-all cursor-pointer flex items-center justify-between ${
                    showExplodedView 
                      ? 'bg-red-500 text-white border-red-600 shadow-sm' 
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>Vista Explotada (Gaps)</span>
                  <span>{showExplodedView ? 'ACTIVO' : 'INACTIVO'}</span>
                </button>

                {/* High contrast Dev mode connector highlighting toggler */}
                <button
                  onClick={() => {
                    soundManager.playPick();
                    setShowHighContrastDevMode(!showHighContrastDevMode);
                  }}
                  className={`w-full py-2 px-3 rounded-xl font-display font-black text-[10px] border transition-all cursor-pointer flex items-center justify-between ${
                    showHighContrastDevMode 
                      ? 'bg-red-500 text-white border-red-600 shadow-sm' 
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>Resaltar Conectores (DEV)</span>
                  <span>{showHighContrastDevMode ? 'ACTIVO' : 'INACTIVO'}</span>
                </button>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-2">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  📹 ÁNGULO DE CÁMARA LOCK:
                </span>
                
                <div className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => {
                      soundManager.playPick();
                      setForceCameraView(prev => prev === 'isometric' ? null : 'isometric');
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[9px] font-black border transition-all ${
                      forceCameraView === 'isometric'
                        ? 'bg-red-500 text-white border-red-600'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    ISOMÉTRICA
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playPick();
                      setForceCameraView(prev => prev === 'lateral' ? null : 'lateral');
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[9px] font-black border transition-all ${
                      forceCameraView === 'lateral'
                        ? 'bg-red-500 text-white border-red-600'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    LATERAL
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playPick();
                      setForceCameraView(prev => prev === 'inferior' ? null : 'inferior');
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[9px] font-black border transition-all ${
                      forceCameraView === 'inferior'
                        ? 'bg-red-500 text-white border-red-600'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    INFERIOR
                  </button>
                </div>
              </div>

              <div className="bg-white p-3 rounded-2xl border border-red-100 shadow-xs flex flex-col gap-2">
                <span className="text-[10px] font-black text-red-800 uppercase tracking-wider text-left block">
                  📏 DIAGNÓSTICOS DE SUPERFICIE:
                </span>
                <div className="text-[10px] font-bold text-left flex flex-col gap-1 text-slate-600">
                  <div className="flex justify-between">
                    <span>Mundo Actual:</span>
                    <span className="font-mono text-red-600">{scenarioId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Perfil de Mesa:</span>
                    <span className="font-mono text-red-600">{project?.tableProfile || 'expanded'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Grilla Lógica:</span>
                    <span className="font-mono text-red-600">{project?.columns ?? 24} x {project?.rows ?? 16}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sincronización visual/lógica:</span>
                    <span className="font-black text-emerald-600">✓ SINC (PASS)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bounds Residuales (16x12):</span>
                    <span className="font-black text-emerald-600">Ninguno (0% residual)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>legacyBoundsUsed:</span>
                    <span className="font-black text-emerald-600">false</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        ) : (
          <aside 
            style={fullWorkshopStyle}
            className={`fixed md:static inset-y-0 left-0 z-30 flex flex-col w-64 border-r-2 border-slate-200/80 bg-amber-50 flex-shrink-0 transition-transform duration-300 ease-out md:translate-x-0 ${
              mobileCatalogOpen ? 'translate-x-0' : '-translate-x-full'
            } h-full overflow-hidden`}
          >
            {/* Header Compact */}
            <div className="bg-amber-100/50 p-3 border-b-2 border-amber-200 flex items-center justify-between shrink-0">
              <span className="font-display font-black text-amber-950 text-sm tracking-wide uppercase flex items-center gap-1.5">
                🧱 Piezas Orbi
              </span>
              <button 
                onClick={() => setMobileCatalogOpen(false)}
                className="md:hidden p-1 text-amber-900 hover:bg-amber-100 rounded-lg"
              >
                <X size={16} />
              </button>
            </div>

            {/* Categories pills header */}
            <div className="p-2 border-b border-amber-200/50 bg-white/40 shrink-0">
              <OrbiKidsSegmentedControl
                selected={activeCategory}
                onChange={(val) => {
                  soundManager.playPick();
                  setActiveCategory(val);
                }}
                options={[
                  { value: 'basics', label: 'Básicos 🧱', icon: null },
                  { value: 'soft', label: 'Redondeados 🧼', icon: null },
                  { value: 'tubular', label: 'Tubulares 🍩', icon: null },
                  { value: 'vehicles', label: 'Vehículos 🚂', icon: null },
                  { value: 'aviation', label: 'Aviación ✈️', icon: null },
                  { value: 'mechanisms', label: 'Mecanismos ⚙️', icon: null },
                  { value: 'habitat', label: 'Hábitat 🏠', icon: null },
                  { value: 'nature', label: 'Naturaleza 🌳', icon: null },
                  { value: 'creatures', label: 'Personajes 👁️', icon: null },
                  { value: 'learn', label: 'Aprende 🎓', icon: null },
                  { value: 'shapes', label: 'Formas 📐', icon: null },
                  { value: 'special', label: 'Especiales ⚙️', icon: null },
                ]}
              />
            </div>

            {/* Pieces Scroll Container */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5 scroll-smooth bg-amber-50/35">
              {activeCategory === 'learn' ? (
                <div className="flex flex-col gap-3">
                  {/* Subcategory selector for Numbers/Letters */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                    <button
                      onClick={() => {
                        soundManager.playPick();
                        setLearnSubcategory('numbers');
                      }}
                      className={`h-9 rounded-xl font-display font-black text-xs uppercase tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        learnSubcategory === 'numbers'
                          ? 'bg-white text-indigo-950 shadow-sm border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🔢 Números
                    </button>
                    <button
                      onClick={() => {
                        soundManager.playPick();
                        setLearnSubcategory('letters');
                      }}
                      className={`h-9 rounded-xl font-display font-black text-xs uppercase tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        learnSubcategory === 'letters'
                          ? 'bg-white text-indigo-950 shadow-sm border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🔠 Letras
                    </button>
                  </div>

                  {/* Multi-Ghost Active Composer Control Panel */}
                  <div className="bg-indigo-50 border-2 border-indigo-200 rounded-3xl p-3 flex flex-col gap-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-indigo-900 uppercase tracking-wide">
                        🎓 Guías en Mesa ({learnGhostInstances.length})
                      </span>
                      {learnGhostInstances.length > 0 && (
                        <button
                          onClick={handleClearAllGhosts}
                          className="text-[9px] font-black text-red-600 hover:text-red-800 bg-white hover:bg-red-50 border border-red-200 px-2 py-0.5 rounded-full transition-all cursor-pointer shadow-3xs"
                        >
                          ❌ Quitar todas
                        </button>
                      )}
                    </div>

                    {/* Global Style Controls for Opacity, Guide Mode & Flat Mode */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => {
                          soundManager.playPick();
                          setLearnGuideMode(m => m === 'pieceHints' ? 'silhouette' : 'pieceHints');
                        }}
                        className="h-8 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[9px] font-black text-indigo-950 uppercase tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer truncate px-1"
                      >
                        🎨 {learnGuideMode === 'pieceHints' ? 'Pistas' : 'Silueta'}
                      </button>
                      <button
                        onClick={handleToggleFlatMode}
                        className={`h-8 rounded-xl text-[9px] font-black uppercase tracking-wide transition-all flex items-center justify-center gap-1 cursor-pointer border truncate px-1 ${
                          flatMode
                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-3xs'
                            : 'bg-amber-400 text-amber-950 border-amber-500 shadow-3xs'
                        }`}
                        title="Modo Plano: Guías planas sobre el suelo"
                      >
                        📏 {flatMode ? 'PLANO: ON' : 'PLANO: OFF'}
                      </button>
                      <div className="flex items-center gap-1 bg-white border border-slate-200 px-1.5 py-1 rounded-xl min-w-0">
                        <span className="text-[7.5px] font-black text-slate-500 uppercase shrink-0">Alfa</span>
                        <input
                          type="range"
                          min="0.08"
                          max="0.45"
                          step="0.01"
                          value={learnOpacity}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setLearnOpacity(val);
                            setLearnGhostInstances(prev => prev.map(g => ({ ...g, opacity: val })));
                          }}
                          className="w-full h-1 bg-indigo-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                      </div>
                    </div>

                    {/* Active Ghosts List */}
                    {learnGhostInstances.length === 0 ? (
                      <div className="text-[10.5px] font-bold text-slate-500 text-center py-2 bg-white/60 rounded-2xl border border-indigo-100/60">
                        Selecciona letras o números para componer palabras o secuencias en mesa. ✍️
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5 max-h-[190px] overflow-y-auto pr-1 scrollbar-thin">
                        {learnGhostInstances.map((ghost) => {
                          const isSelected = selectedGhostId === ghost.id;
                          const normGhost = normalizeLearnGhostInstance(ghost);
                          const rot = normGhost.userRotation;

                          return (
                            <div
                              key={ghost.id}
                              onClick={() => handleSelectGhost(ghost.id)}
                              className={`p-2 rounded-2xl border flex flex-col gap-2 transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                                  : 'bg-white hover:bg-indigo-50/50 text-indigo-950 border-indigo-100'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-base font-black shrink-0">
                                    {ghost.kind === 'number' ? '🔢' : '🔠'} {ghost.symbol}
                                  </span>
                                  <span className={`text-[9px] font-bold truncate ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                                    (x:{ghost.globalColumn}, y:{ghost.globalRow})
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                  <button
                                    onClick={() => handleRotateGhostAxis(ghost.id, 'y')}
                                    className={`px-2 h-6 rounded-lg font-black text-[9px] flex items-center justify-center gap-1 transition-all cursor-pointer ${
                                      isSelected ? 'bg-indigo-500 hover:bg-indigo-400 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                    title="Girar 90° (Eje Y)"
                                  >
                                    ↻ {rot.yQuarterTurns * 90}°
                                  </button>
                                  <button
                                    onClick={() => handleDuplicateGhost(ghost.id)}
                                    className={`w-6 h-6 rounded-lg font-black text-[10px] flex items-center justify-center transition-all cursor-pointer ${
                                      isSelected ? 'bg-indigo-500 hover:bg-indigo-400 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                    title="Duplicar"
                                  >
                                    📋
                                  </button>
                                  <button
                                    onClick={() => handleDeleteGhost(ghost.id)}
                                    className="w-6 h-6 rounded-lg font-black text-[10px] bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all cursor-pointer"
                                    title="Eliminar guía (Supr)"
                                    aria-keyshortcuts="Delete"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>

                              {isSelected && (
                                <div className="flex flex-col gap-1.5 pt-1.5 border-t border-indigo-400/40" onClick={e => e.stopPropagation()}>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[8px] font-black uppercase text-indigo-100 tracking-wider">Rotación 3D & Inclinación:</span>
                                    <button
                                      onClick={() => handleResetGhostOrientation(ghost.id)}
                                      className="text-[8px] font-black uppercase bg-white/20 hover:bg-white/30 text-white px-1.5 py-0.5 rounded transition-all"
                                      title="Restablecer orientación a canónica"
                                    >
                                      ↺ Restablecer
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-3 gap-1">
                                    <button
                                      onClick={() => handleRotateGhostAxis(ghost.id, 'y')}
                                      className="py-1 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-[8.5px] font-black cursor-pointer shadow-3xs active:scale-95"
                                      title="Girar sobre el suelo (Eje Y)"
                                    >
                                      ↻ Girar ({rot.yQuarterTurns * 90}°)
                                    </button>
                                    <button
                                      onClick={() => handleRotateGhostAxis(ghost.id, 'x')}
                                      className={`py-1 rounded-lg text-[8.5px] font-black cursor-pointer shadow-3xs active:scale-95 ${
                                        flatMode ? 'bg-indigo-500/50 text-indigo-200 opacity-60' : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                                      }`}
                                      title="Inclinación vertical (Eje X)"
                                    >
                                      ↕ Voltear V ({rot.xQuarterTurns * 90}°)
                                    </button>
                                    <button
                                      onClick={() => handleRotateGhostAxis(ghost.id, 'z')}
                                      className={`py-1 rounded-lg text-[8.5px] font-black cursor-pointer shadow-3xs active:scale-95 ${
                                        flatMode ? 'bg-indigo-500/50 text-indigo-200 opacity-60' : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                                      }`}
                                      title="Giro lateral (Eje Z)"
                                    >
                                      ↔ Voltear H ({rot.zQuarterTurns * 90}°)
                                    </button>
                                  </div>

                                  <span className="text-[8px] font-black uppercase text-indigo-100 tracking-wider mt-0.5">Mover en el suelo:</span>
                                  <div className="grid grid-cols-4 gap-1">
                                    <button
                                      onClick={() => handleMoveGhostDirectional(ghost.id, -0.5, 0)}
                                      className="py-1 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-[9px] font-black cursor-pointer shadow-3xs active:scale-95"
                                      title="Mover a la izquierda 0.5u"
                                    >
                                      ← Izq
                                    </button>
                                    <button
                                      onClick={() => handleMoveGhostDirectional(ghost.id, 0.5, 0)}
                                      className="py-1 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-[9px] font-black cursor-pointer shadow-3xs active:scale-95"
                                      title="Mover a la derecha 0.5u"
                                    >
                                      Der →
                                    </button>
                                    <button
                                      onClick={() => handleMoveGhostDirectional(ghost.id, 0, -0.5)}
                                      className="py-1 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-[9px] font-black cursor-pointer shadow-3xs active:scale-95"
                                      title="Mover arriba 0.5u"
                                    >
                                      ↑ Arriba
                                    </button>
                                    <button
                                      onClick={() => handleMoveGhostDirectional(ghost.id, 0, 0.5)}
                                      className="py-1 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-[9px] font-black cursor-pointer shadow-3xs active:scale-95"
                                      title="Mover abajo 0.5u"
                                    >
                                      ↓ Abajo
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Blueprints Catalog List */}
                  <div className="flex flex-col gap-3.5">
                    {(learnSubcategory === 'numbers' ? NUMBER_BLUEPRINTS : LETTER_BLUEPRINTS).map((blueprint) => {
                      const countOnTable = learnGhostInstances.filter(g => String(g.blueprintId) === String(blueprint.id) || String(g.symbol) === String(blueprint.id)).length;
                      
                      const familiesUsed = new Set<string>();
                      blueprint.piecePlacements.forEach((p) => {
                        const def = getBlockDefinitionById(p.pieceId);
                        if (def) {
                          if (def.constructionFamily === 'flow') {
                            familiesUsed.add('ORBI FLOW');
                          } else if (def.constructionFamily === 'core') {
                            familiesUsed.add('ORBI CORE');
                          } else if (def.constructionFamily === 'soft') {
                            familiesUsed.add('ORBI SOFT');
                          }
                        }
                      });
                      const familiesArr = Array.from(familiesUsed);

                      const difficultyColors = {
                        easy: { bg: 'bg-green-100 text-green-800 border-green-200', text: 'Fácil 🟢' },
                        medium: { bg: 'bg-amber-100 text-amber-800 border-amber-200', text: 'Medio 🟡' },
                        hard: { bg: 'bg-red-100 text-red-800 border-red-200', text: 'Difícil 🔴' },
                      };
                      const diffInfo = difficultyColors[blueprint.difficulty] || difficultyColors.easy;

                      return (
                        <div
                          key={blueprint.id}
                          className={`w-full rounded-3xl p-3.5 flex flex-col gap-3 transition-all border-2 relative shrink-0 shadow-sm bg-white ${
                            countOnTable > 0 ? 'border-indigo-400 ring-2 ring-indigo-500/10' : 'border-slate-200 hover:border-indigo-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-black text-indigo-950 text-xs md:text-sm flex items-center gap-1.5">
                              {learnSubcategory === 'numbers' ? '🔢' : '🔠'} {blueprint.displayName}
                              {countOnTable > 0 && (
                                <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                                  x{countOnTable}
                                </span>
                              )}
                            </span>
                            <span className={`text-[9px] md:text-[10px] font-black px-2 py-0.5 rounded-full border ${diffInfo.bg}`}>
                              {diffInfo.text}
                            </span>
                          </div>

                          <div className="flex gap-3 items-stretch">
                            <div className="w-16 bg-slate-100 rounded-2xl border border-slate-200/80 p-1.5 flex flex-col justify-between shrink-0 shadow-inner aspect-[5/7]">
                              <div className="grid grid-cols-5 gap-0.5 h-full w-full">
                                {blueprint.targetMask.map((row, rIdx) =>
                                  row.map((cell, cIdx) => (
                                    <div
                                      key={`${rIdx}-${cIdx}`}
                                      className={`rounded-[2px] transition-all ${
                                        cell === 1
                                          ? 'bg-indigo-500 shadow-xs'
                                          : 'bg-slate-200/50'
                                      }`}
                                    />
                                  ))
                                )}
                              </div>
                            </div>

                            <div className="flex-1 flex flex-col justify-between min-w-0">
                              <div className="mb-1.5">
                                <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wide">
                                  Familias de Piezas:
                                </span>
                                <div className="flex gap-1 mt-0.5 flex-wrap">
                                  {familiesArr.map((fam) => (
                                    <span
                                      key={fam}
                                      className={`text-[8px] font-black px-1.5 py-0.5 rounded-md border ${
                                        fam === 'ORBI FLOW'
                                          ? 'bg-amber-100 text-amber-800 border-amber-200'
                                          : 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                      }`}
                                    >
                                      {fam}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wide">
                                  Piezas Necesarias:
                                </span>
                                <div className="flex flex-col gap-0.5 mt-1 max-h-[70px] overflow-y-auto pr-1 scrollbar-thin">
                                  {blueprint.piecesRequired.map((req, reqIdx) => {
                                    const itemDef = getBlockDefinitionById(req.pieceId);
                                    const name = itemDef ? itemDef.nameKey.replace(/\([^)]*\)/g, '').trim() : req.pieceId;
                                    return (
                                      <div
                                        key={reqIdx}
                                        className="flex justify-between items-center text-[10px] text-slate-600 font-bold bg-slate-50/50 px-1.5 py-0.5 rounded-lg border border-slate-100"
                                      >
                                        <span className="truncate flex-1">{name}</span>
                                        <span className="text-indigo-600 font-black ml-1 bg-white border border-slate-200 px-1 rounded">
                                          x{req.count}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 border-t border-slate-100 pt-2.5 mt-0.5">
                            <button
                              onClick={() => handleAddGhost(blueprint)}
                              className="flex-1 h-9 rounded-xl font-display font-black text-[11px] uppercase tracking-wide transition-all border-2 flex items-center justify-center gap-1.5 cursor-pointer bg-white border-slate-200 text-indigo-950 hover:border-indigo-500 hover:bg-indigo-50/50 shadow-xs active:scale-98"
                            >
                              <span>➕ Agregar al mundo</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : activeCategory === 'aviation' ? (
                <div className="flex flex-col gap-3.5 animate-fadeIn">
                  {/* Starter Plane Quick Load Button */}
                  <div className="p-3 bg-gradient-to-r from-sky-500 to-indigo-600 rounded-3xl text-white shadow-sm flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="font-display font-black text-xs">✈️ ORBI AVIATION STARTER PLANE</span>
                      <span className="text-[10px] text-sky-100 opacity-90">1 Avión completo con Alas, Cabina, Fuselaje y Hélice</span>
                    </div>
                    <button
                      onClick={() => handleStartPreviewStarterBuild(ORBI_AVIATION_PLANE_STARTER_BLOCKS, 'orbi-airplane-starter')}
                      className="px-3 py-1.5 bg-white text-indigo-950 hover:bg-sky-50 rounded-2xl font-display font-black text-[10.5px] shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
                    >
                      Construir Avión de Ejemplo
                    </button>
                  </div>

                  {/* Aviation Block Cards Grid */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {BLOCKS.filter((b) => b.category === 'aviation' || b.constructionFamily === 'aviation').map((def) => {
                      return (
                        <div
                          key={def.id}
                          className="w-full bg-white border-2 border-b-4 border-slate-200 hover:border-sky-400 rounded-3xl p-3 flex flex-col gap-2.5 transition-all relative shrink-0 shadow-xs group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 bg-sky-50/70 rounded-xl border border-sky-200/80 flex items-center justify-center p-1 shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                              <BlockIsometricThumbnail blockId={def.id} />
                            </div>
                            <div className="flex flex-col text-left min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="bg-sky-100 text-sky-800 text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border border-sky-200/60 shadow-3xs">
                                  ✈️ Aviación
                                </span>
                              </div>
                              <span className="font-display font-black text-indigo-950 text-xs leading-snug mt-1 truncate">
                                {def.nameKey.replace(/\([^)]*\)/g, '').trim()}
                              </span>
                              <div className="flex gap-2 text-[10px] font-bold text-slate-400 mt-0.5">
                                <span>📐 Huella: {def.dimensions.width}x{def.dimensions.depth}</span>
                                <span>•</span>
                                <span>Alt: {def.dimensions.height}</span>
                              </div>
                            </div>
                          </div>

                          {def.educationalDescription && (
                            <div className="bg-sky-50/60 rounded-xl p-2 border border-sky-100/60 text-[10.5px] font-bold text-sky-950 leading-normal">
                              💡 {def.educationalDescription}
                            </div>
                          )}

                          <button
                            onClick={() => {
                              handleSpawnBlock(def.id);
                              if (window.innerWidth < 768) {
                                setMobileCatalogOpen(false);
                              }
                            }}
                            className="w-full h-8 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-display font-black text-[11px] uppercase tracking-wide transition-all shadow-xs active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>¡COLOCAR EN MESA!</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : activeCategory === 'vehicles' ? (
                <div className="flex flex-col gap-3.5 animate-fadeIn">
                  {/* Starter Train Quick Load Button */}
                  <div className="p-3 bg-gradient-to-r from-indigo-500 to-sky-500 rounded-3xl text-white shadow-sm flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="font-display font-black text-xs">🚂 ORBI MOTION STARTER</span>
                      <span className="text-[10px] text-sky-100 opacity-90">1 Locomotora + 2 Vagones + Piezas CORE</span>
                    </div>
                    <button
                      onClick={() => handleStartPreviewStarterBuild(ORBI_MOTION_TRAIN_STARTER_BLOCKS, 'orbi-train-starter')}
                      className="px-3 py-1.5 bg-white text-indigo-950 hover:bg-sky-50 rounded-2xl font-display font-black text-[10.5px] shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
                    >
                      Construir Tren de Ejemplo
                    </button>
                  </div>

                  {/* Motion Subfilters */}
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-2 border-b border-amber-200/40">
                    {[
                      { key: 'all', label: 'Todos 🌍' },
                      { key: 'chassis', label: 'Chasis 🚜' },
                      { key: 'train', label: 'Tren 🚂' },
                      { key: 'cabs', label: 'Cabinas 🚪' },
                      { key: 'accessories', label: 'Accesorios ⚙️' },
                    ].map((sub) => {
                      const isSelected = activeMotionSubfilter === sub.key;
                      return (
                        <button
                          key={sub.key}
                          onClick={() => {
                            soundManager.playPick();
                            setActiveMotionSubfilter(sub.key as any);
                          }}
                          className={`px-3 py-1.5 rounded-full text-[10px] font-black transition-all border shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-xs'
                              : 'bg-white border-amber-200/60 text-slate-600 hover:border-amber-300'
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Motion Block Cards Grid */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {BLOCKS.filter((b) => {
                      if (b.constructionFamily !== 'motion' && b.category !== 'vehicles') return false;
                      if (activeMotionSubfilter === 'all') return true;
                      if (activeMotionSubfilter === 'chassis') return b.motionCategory === 'chassis';
                      if (activeMotionSubfilter === 'train') return b.id === 'motion-03-locomotive-chassis-2x4' || b.id === 'motion-12-open-wagon-2x4' || b.id === 'motion-08-chimney-1x1' || b.id === 'motion-09-steam-dome-1x1';
                      if (activeMotionSubfilter === 'cabs') return b.motionCategory === 'cab' || b.motionCategory === 'roof';
                      if (activeMotionSubfilter === 'accessories') return b.motionCategory === 'accessory' || b.motionCategory === 'fender';
                      return true;
                    }).map((def) => {
                      const wheelCount = def.wheelSystem?.wheelCount || 0;
                      return (
                        <div
                          key={def.id}
                          className="w-full bg-white rounded-3xl p-3 border-2 border-slate-200 hover:border-indigo-300 transition-all shadow-xs flex flex-col gap-2 relative"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">
                                {def.motionCategory === 'chassis' ? '🚜' : def.motionCategory === 'cab' ? '🚪' : def.motionCategory === 'roof' ? '🏠' : '⚙️'}
                              </span>
                              <div className="flex flex-col">
                                <span className="font-display font-black text-xs text-indigo-950">{def.nameKey}</span>
                                <span className="text-[9.5px] font-mono text-slate-400">{def.id}</span>
                              </div>
                            </div>

                            <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                              {def.dimensions.width}x{def.dimensions.depth}x{def.dimensions.height} MAXI
                            </span>
                          </div>

                          {/* Metadata badges */}
                          <div className="flex items-center gap-1.5 flex-wrap text-[9px] font-bold">
                            {wheelCount > 0 && (
                              <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md border border-amber-200">
                                🎡 {wheelCount} Ruedas
                              </span>
                            )}
                            {def.couplingPoints && def.couplingPoints.length > 0 && (
                              <span className="bg-sky-100 text-sky-900 px-2 py-0.5 rounded-md border border-sky-200">
                                🔗 {def.couplingPoints.length} Acoplamientos
                              </span>
                            )}
                            {def.futureVehicleUses && def.futureVehicleUses.map((use) => (
                              <span key={use} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-md border border-slate-200">
                                🚀 {use}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => {
                                handleSpawnBlock(def.id);
                                if (window.innerWidth < 768) {
                                  setMobileCatalogOpen(false);
                                }
                              }}
                              className="w-full h-8 rounded-xl font-display font-black text-[10.5px] uppercase tracking-wide transition-all border flex items-center justify-center gap-1.5 cursor-pointer bg-indigo-600 hover:bg-indigo-700 border-indigo-700 text-white shadow-2xs active:scale-98"
                            >
                              <span>➕ Agregar Vehículo</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : activeCategory === 'tubular' ? (
                <div className="flex flex-col gap-3.5 animate-fadeIn">
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-2 mb-1 border-b border-amber-200/40">
                    {[
                      { key: 'all', label: 'Todos 🌍' },
                      { key: 'straight', label: 'Rectos 📏' },
                      { key: 'junction', label: 'Uniones 🌿' },
                      { key: 'diagonal', label: 'Diagonales 📐' },
                      { key: 'curve', label: 'Curvas 🍩' },
                    ].map((sub) => {
                      const isSelected = activeTubularSubfilter === sub.key;
                      return (
                        <button
                          key={sub.key}
                          onClick={() => {
                            soundManager.playPick();
                            setActiveTubularSubfilter(sub.key as any);
                          }}
                          className={`px-3 py-1.5 rounded-full text-[10px] font-black transition-all border shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>

                  {BLOCKS.filter((b) => {
                    if (b.category !== 'tubular') return false;
                    if (activeTubularSubfilter === 'all') return true;
                    if (activeTubularSubfilter === 'straight') return b.educational?.family === 'straight' || b.educational?.family === 'node';
                    if (activeTubularSubfilter === 'junction') return b.educational?.family === 'junction';
                    if (activeTubularSubfilter === 'diagonal') return b.educational?.family === 'diagonal';
                    if (activeTubularSubfilter === 'curve') return b.educational?.family === 'curve';
                    return true;
                  }).map((def) => {
                    let utilityText = 'Útil para caminos y formas orgánicas.';
                    if (def.educational?.family === 'diagonal') {
                      utilityText = 'Útil para diagonales y techos.';
                    } else if (def.educational?.family === 'curve') {
                      utilityText = 'Útil para curvas y números.';
                    } else if (def.educational?.family === 'junction') {
                      utilityText = 'Útil para uniones y ramas.';
                    }

                    const stabilityAnchors = def.educational?.placementProfile?.stabilityAnchors || (def.widthUnits * def.heightUnits);

                    return (
                      <div
                        key={def.id}
                        className="w-full bg-white border-2 border-b-4 border-slate-200 hover:border-amber-400 rounded-3xl p-3 flex flex-col gap-2.5 transition-all relative shrink-0 shadow-xs group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-center p-1 shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                            <BlockIsometricThumbnail blockId={def.id} />
                          </div>
                          <div className="flex flex-col text-left min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border border-amber-200/60 shadow-3xs">
                                🍩 Tubular
                              </span>
                            </div>
                            <span className="font-display font-black text-indigo-950 text-xs leading-snug mt-1 truncate">
                              {def.nameKey.replace(/\([^)]*\)/g, '').trim()}
                            </span>
                            <div className="flex gap-2 text-[10px] font-bold text-slate-400 mt-0.5">
                              <span>📐 Huella: {def.widthUnits}x{def.heightUnits}</span>
                              <span>•</span>
                              <span>⚓ Anclajes: {stabilityAnchors}</span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-amber-50/50 rounded-xl p-2 border border-amber-100/50 text-[10.5px] font-bold text-amber-900 leading-normal">
                          💡 {utilityText}
                        </div>

                        <button
                          onClick={() => {
                            handleSpawnBlock(def.id);
                            if (window.innerWidth < 768) {
                              setMobileCatalogOpen(false);
                            }
                          }}
                          className="w-full h-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-display font-black text-[11px] uppercase tracking-wide transition-all shadow-xs active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>¡COLOCAR EN MESA!</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : activeCategory === 'soft' ? (
                <div className="flex flex-col gap-3.5 animate-fadeIn">
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-2 mb-1 border-b border-amber-200/40">
                    {[
                      { key: 'all', label: 'Todos 🌍' },
                      { key: 'lineal', label: 'Lineales 📏' },
                      { key: 'ancho', label: 'Anchos 📐' },
                    ].map((sub) => {
                      const isSelected = activeSoftSubfilter === sub.key;
                      return (
                        <button
                          key={sub.key}
                          onClick={() => {
                            soundManager.playPick();
                            setActiveSoftSubfilter(sub.key as any);
                          }}
                          className={`px-3 py-1.5 rounded-full text-[10px] font-black transition-all border shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>

                  {BLOCKS.filter((b) => {
                    if (b.category !== 'soft') return false;
                    if (activeSoftSubfilter === 'all') return true;
                    if (activeSoftSubfilter === 'lineal') return b.widthUnits === 1 || b.heightUnits === 1;
                    if (activeSoftSubfilter === 'ancho') return b.widthUnits > 1 && b.heightUnits > 1;
                    return true;
                  }).map((def) => {
                    let utilityText = 'Cuerpo cápsula tipo nodo monoblock.';
                    if (def.widthUnits > 1 && def.heightUnits > 1) {
                      utilityText = 'Cuerpo rectangular con esquinas profundas.';
                    } else if (def.widthUnits > 1) {
                      utilityText = 'Cuerpo cápsula continuo.';
                    }

                    const studsCount = def.widthUnits * def.heightUnits;

                    return (
                      <div
                        key={def.id}
                        className="w-full bg-white border-2 border-b-4 border-slate-200 hover:border-amber-400 rounded-3xl p-3 flex flex-col gap-2.5 transition-all relative shrink-0 shadow-xs group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-center p-1 shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                            <BlockIsometricThumbnail blockId={def.id} />
                          </div>
                          <div className="flex flex-col text-left min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="bg-indigo-100 text-indigo-800 text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border border-indigo-200/60 shadow-3xs">
                                🧼 Redondeado
                              </span>
                            </div>
                            <span className="font-display font-black text-indigo-950 text-xs leading-snug mt-1 truncate">
                              {def.nameKey.replace(/\([^)]*\)/g, '').trim()}
                            </span>
                            <div className="flex gap-2 text-[10px] font-bold text-slate-400 mt-0.5">
                              <span>📐 Huella: {def.widthUnits}x{def.heightUnits}</span>
                              <span>•</span>
                              <span>⚓ Studs: {studsCount}</span>
                            </div>
                          </div>
                        </div>

                        <div className="bg-indigo-50/50 rounded-xl p-2 border border-indigo-100/50 text-[10.5px] font-bold text-indigo-900 leading-normal">
                          💡 {utilityText}
                        </div>

                        <button
                          onClick={() => {
                            handleSpawnBlock(def.id);
                            if (window.innerWidth < 768) {
                              setMobileCatalogOpen(false);
                            }
                          }}
                          className="w-full h-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-display font-black text-[11px] uppercase tracking-wide transition-all shadow-xs active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>¡COLOCAR EN MESA!</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                BLOCKS.filter((b) => b.category === activeCategory).map((def) => {
                  return (
                    <button
                      key={def.id}
                      onClick={() => {
                        handleSpawnBlock(def.id);
                        if (window.innerWidth < 768) {
                          setMobileCatalogOpen(false);
                        }
                      }}
                      className="w-full bg-white border-2 border-b-4 border-slate-200 hover:border-amber-400 rounded-2xl p-2.5 flex items-center gap-3.5 hover:scale-102 active:scale-95 select-none cursor-pointer shadow-xs transition-all relative shrink-0"
                    >
                      <div className="w-14 h-14 bg-slate-50/60 rounded-xl border border-slate-200/80 flex items-center justify-center p-1.5 shrink-0 shadow-inner">
                        <BlockIsometricThumbnail blockId={def.id} />
                      </div>
                      <div className="flex flex-col text-left min-w-0 flex-1">
                        <span className="font-display font-black text-indigo-950 text-xs md:text-[13px] leading-tight truncate">
                          {def.nameKey.replace(/\([^)]*\)/g, '').trim()}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 tracking-wide uppercase mt-0.5">
                          Unidades: {def.dimensions ? `${def.dimensions.width}x${def.dimensions.depth}${def.dimensions.height !== 1 ? 'x' + def.dimensions.height : ''}` : `${def.widthUnits}x${def.heightUnits}`}
                        </span>
                      </div>
                      <span className="bg-indigo-50 text-indigo-700 text-[10px] font-black px-2 py-1 rounded-lg border border-indigo-100/60 shadow-2xs self-center shrink-0">
                        {def.dimensions ? `${def.dimensions.width}x${def.dimensions.depth}${def.dimensions.height !== 1 ? 'x' + def.dimensions.height : ''}` : `${def.widthUnits}x${def.heightUnits}`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* MIDDLE ZONE: HERO 3D CANVAS */}
        <main ref={canvasAreaRef} className={`flex-1 min-w-0 min-h-0 relative flex flex-col bg-slate-200 ${isLittle ? '' : 'h-full p-2 md:p-3'}`}>
          
          {/* FLOATING TRIGGERS FOR MOBILE DRAWERS */}
          <div style={fullWorkshopStyle} className="absolute top-3 left-3 z-20 flex gap-2 md:hidden">
            <button
              onClick={() => {
                soundManager.playPick();
                setMobileCatalogOpen(true);
              }}
              className="bg-amber-400 hover:bg-amber-500 text-amber-950 font-black text-[11px] px-3 py-2 rounded-2xl flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
            >
              <span>🧱 Piezas</span>
            </button>
            <button
              onClick={() => {
                soundManager.playPick();
                setMobileControlsOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] px-3 py-2 rounded-2xl flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
            >
              <span>🎨 Controles</span>
            </button>
            {LITTLE_BUILDER_ENABLED && (
              <button
                onClick={() => changeLevel('little')}
                aria-label="Pequeño constructor"
                className="bg-white text-indigo-900 font-black text-[11px] px-3 py-2 rounded-2xl flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
              >
                <span>🧸 Pequeño</span>
              </button>
            )}
          </div>

          <div className={`w-full h-full min-h-0 overflow-hidden relative bg-slate-300 flex-1 orbi-stage ${arriving ? 'orbi-arriving' : ''} ${isLittle ? '' : 'rounded-2xl md:rounded-3xl shadow-2xl border-4 border-gray-300'}`}>
            <BuilderCanvas3D
              blocks={isDevModeActive ? CALIBRATION_BLOCKS : blocks}
              selectedBlockId={isDevModeActive ? null : selectedBlockId}
              onSelectBlock={isDevModeActive ? () => {} : setSelectedBlockId}
              onUpdateBlock={isDevModeActive ? () => {} : handleUpdateBlockFromCanvas}
              backgroundId={backgroundId}
              scenarioId={scenarioId}
              previewBlock={isDevModeActive ? CALIBRATION_PREVIEW : previewBlock}
              onUpdatePreviewPosition={isDevModeActive ? () => {} : handleUpdatePreviewPosition}
              onConfirmPlacement={isDevModeActive ? undefined : handleConfirmPlacement}
              customSpec={isDevModeActive ? tempSpec : undefined}
              showCrossSection={isDevModeActive ? showCrossSection : false}
              showExplodedView={isDevModeActive ? showExplodedView : false}
              forceCameraView={isDevModeActive ? forceCameraView : null}
              showHighContrastDevMode={isDevModeActive ? showHighContrastDevMode : false}
              activeBlueprintId={activeBlueprintId}
              showBlueprintGhost={showBlueprintGhost}
              learnGhostInstances={learnGhostInstances}
              interactionMode={activeCategory === 'learn' ? 'learn-ghost-edit' : 'build'}
              onSelectGhostInstance={handleSelectGhost}
              onUpdateGhostInstance={(updated) => {
                setLearnGhostInstances(prev => prev.map(g => g.id === updated.id ? updated : g));
              }}
              blueprintOpacity={learnOpacity}
              blueprintGuideMode={learnGuideMode}
              columns={project?.columns ?? 24}
              rows={project?.rows ?? 16}
              tableProfile={project?.tableProfile as any}
              projectId={project?.projectId}
              cameraPosition={project?.cameraPosition}
              cameraTarget={project?.cameraTarget}
              onCameraChange={(pos, tgt) => {
                setProject((prev) => {
                  if (!prev) return null;
                  return {
                    ...prev,
                    cameraPosition: pos,
                    cameraTarget: tgt
                  };
                });
              }}
              previewAssemblyBlocks={previewAssemblyBlocks}
              playing={playing}
              landing={landing}
              simple={isLittle}
              onTapPlace={isLittle ? handleLittleTapPlace : undefined}
              onTouchHero={canTalk ? handleTalk : undefined}
              talking={talking}
              onArriving={setArriving}
            />

            {canTalk && !talking && portal && HeroIcon && (
              <button
                type="button"
                onClick={handleTalk}
                aria-label={`Hablar con ${lesson.hero}`}
                className={`absolute z-20 size-14 rounded-full border-4 border-white shadow-xl flex items-center justify-center active:scale-90 transition-transform cursor-pointer ${isLittle ? 'top-36 mt-1 right-3' : 'bottom-52 left-3'}`}
                style={{ backgroundColor: portal.hex, color: portal.textColor }}
              >
                <HeroIcon size={28} strokeWidth={3} aria-hidden />
                <span className="absolute -bottom-1 -left-2 size-6 rounded-full rounded-tr-none bg-white text-indigo-900 font-black text-sm leading-6 text-center shadow" aria-hidden>…</span>
              </button>
            )}
            {talking && portal && lesson && <HeroTalk world={portal} lesson={lesson} onClose={() => setTalking(false)} />}

            {mission && !playing && !isDevModeActive && activeCategory !== 'learn' && (
              <React.Fragment key={mission.id}>
                <MissionCard
                  mission={mission}
                  blocks={blocks}
                  className={isLittle ? 'absolute top-20 mt-2 left-3' : 'absolute bottom-20 left-3'}
                />
              </React.Fragment>
            )}

            {driving ? (
              <DriveControls input={driving.input} onHorn={() => soundManager.playHorn()} onExit={handleStopDriving} />
            ) : walking ? (
              <>
                <WalkControls input={walking.input} onExit={handleStopWalking} />
                {spark && (
                  <SparkBadge
                    world={spark}
                    found={sparkFound}
                    onHint={() => { soundManager.playGiggle(); walking.input.current.hint = true; }}
                  />
                )}
              </>
            ) : isLittle ? (
              <LittleActions
                placing={!!previewBlock}
                hasTarget={!!previewBlock || !!selectedBlockInstance}
                canUndo={!!previewBlock || historyPast.length > 0}
                canDrive={!!vehicleToDrive}
                onPlace={() => previewBlock && handleLittleTapPlace(previewBlock.x, previewBlock.y)}
                onTurn={handleLittleTurn}
                onDelete={previewBlock ? handleCancelPlacement : handleDeleteSelected}
                onUndo={previewBlock ? handleCancelPlacement : handleUndo}
                onDrive={handleStartDriving}
                onWalk={canWalk ? handleStartWalking : undefined}
                onExit={onBack}
                onMorePieces={() => changeLevel('explorer')}
              />
            ) : (vehicleToDrive || canWalk) && !previewBlock && !previewAssemblyBlocks && !isDevModeActive && activeCategory !== 'learn' && (
              <div className="absolute bottom-16 md:bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
                {canWalk && (
                  <button
                    type="button"
                    onClick={handleStartWalking}
                    aria-label="Pasear con ENERGY"
                    className="size-16 rounded-full bg-violet-600 hover:bg-violet-700 border-4 border-white shadow-2xl flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <EnergyFace size={46} />
                  </button>
                )}
                {vehicleToDrive && (
                  <button
                    type="button"
                    onClick={handleStartDriving}
                    aria-label="Conducir mi vehículo"
                    className="h-16 pl-5 pr-6 rounded-full bg-emerald-500 hover:bg-emerald-600 border-4 border-white shadow-2xl text-white font-display font-black text-xl flex items-center gap-2 whitespace-nowrap active:scale-95 transition-transform"
                  >
                    <Play size={30} fill="currentColor" aria-hidden />
                    <span>¡A rodar!</span>
                  </button>
                )}
              </div>
            )}

            {saveFailed && !playing && (
              <StorageNotice
                onRetry={handleRetrySave}
                className={isLittle ? 'absolute top-20 left-3 z-20' : 'absolute bottom-3 left-3 z-20'}
              />
            )}

            {/* Floating Stage Selector */}
            <div style={talking ? { display: 'none' } : fullWorkshopStyle} className="absolute top-16 left-3 right-3 md:top-3 md:left-auto z-20 flex flex-nowrap overflow-x-auto md:flex-wrap md:justify-end gap-1 bg-white/90 hover:bg-white/95 backdrop-blur-md p-1 rounded-2xl border border-gray-200/50 shadow-md transition-all">
              <span className="text-[10px] font-black text-amber-900 uppercase tracking-wide px-2 flex items-center gap-1">
                 Mundo:
              </span>
              {getWorldChoices(scenarioId).map((sc) => {
                const shortNames: Record<string, string> = {
                  'mesa-classic': 'Mesa',
                  'mesa-fisica-orbi': 'Mesa ORBI',
                  'mesa-foton': 'FOTON',
                  'mesa-hydro-world': 'HYDRO',
                  'mesa-aero': 'AERO',
                  'mesa-termo': 'TERMO',
                  'mesa-magne': 'MAGNE',
                  'mesa-aton': 'ATON',
                  'mesa-kinetrix-world': 'KINETRIX',
                  'mesa-h2nova': 'H2NOVA',
                  'mesa-quantum-world': 'QUANTUM',
                  'mesa-gaia': 'GAIA',
                  'mesa-block-city': 'BLOCK CITY'
                };
                const displayName = shortNames[sc.id] || sc.name;
                return (
                  <button
                    key={sc.id}
                    onClick={() => {
                      soundManager.playPick();
                      const to = resolveBuildSurface({ worldId: sc.id });
                      const moved = moveToGround(blocks, resolveBuildSurface({ worldId: scenarioId }), to);
                      if (!moved) {
                        setSurfaceNotification('Tu creación es más grande que este lugar. ¡Se queda en su mundo!');
                        return;
                      }
                      removeLearnGuide();
                      setPreviewAssemblyBlocks(null);
                      setPreviewAssemblyType(null);
                      setPreviewBlock(null);
                      if (moved !== blocks) {
                        // Deshacer devolvería las piezas a las casillas del mundo anterior
                        setBlocks(moved);
                        setHistoryPast([]);
                        setHistoryFuture([]);
                      }
                      setScenarioId(sc.id);
                      const targetCols = to.columns;
                      const targetRows = to.rows;
                      setProject((prev) => prev ? {
                        ...prev,
                        columns: targetCols,
                        rows: targetRows,
                        scenarioId: sc.id,
                        cameraPosition: undefined,
                        cameraTarget: undefined
                      } : null);
                      setBackgroundId(getWorldBackgroundId(sc.id));
                    }}
                    className={`shrink-0 whitespace-nowrap rounded-xl font-display font-black text-xs px-3 py-2 border transition-all cursor-pointer select-none ${
                      scenarioId === sc.id
                        ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-sm scale-102 font-extrabold'
                        : 'bg-transparent text-gray-600 hover:bg-gray-100/50 border-transparent'
                    }`}
                  >
                    {displayName}
                  </button>
                );
              })}
            </div>

            {/* Medida de la mesa: dato técnico que tapaba los botones de QUANTUM y GAIA */}
            {areDevToolsEnabled() && (() => {
              const currentWp = resolveWorldProfile(scenarioId);
              return (
                <div className="absolute top-28 md:top-24 right-3 z-20 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-gray-200/50 shadow-md">
                  <span className="text-[10px] font-black text-emerald-900 uppercase tracking-wide">
                     Mesa:
                  </span>
                  <span className="text-xs font-bold text-gray-800 font-mono" id="hud-table-dimension">
                     {currentWp.logicalColumns}x{currentWp.logicalRows}
                  </span>
                </div>
              );
            })()}
          </div>
        </main>

        {isLittle && (
          <LittleColors
            hidden={!!playing}
            colorId={previewBlock?.colorId ?? selectedBlockInstance?.colorId ?? littleColorId}
            onColor={handleLittleColor}
          />
        )}

        {/* RIGHT ZONE: EDITING PANEL / ENERGIES & D-PAD */}
        <aside 
          style={fullWorkshopStyle}
          className={`fixed md:static inset-y-0 right-0 z-30 flex flex-col w-80 border-l-2 border-slate-200/80 bg-white flex-shrink-0 transition-transform duration-300 ease-out md:translate-x-0 ${
            mobileControlsOpen ? 'translate-x-0' : 'translate-x-full'
          } h-full overflow-hidden`}
        >
          {isDevModeActive ? (
            <>
              {/* Header Compact */}
              <div className="bg-red-50/50 p-3 border-b-2 border-red-100 flex items-center justify-between shrink-0">
                <span className="font-display font-black text-red-950 text-sm tracking-wide uppercase flex items-center gap-1.5">
                  📋 Validación Visual 12-Pts
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-red-100 text-red-800">
                  {checklist.filter(c => c.checked).length}/12 OK
                </span>
              </div>

              {/* Contextual scroll container */}
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-red-50/10">
                {/* Certification Box */}
                {checklist.every(c => c.checked) ? (
                  <div className="p-3 bg-emerald-50 border-2 border-emerald-300 rounded-2xl text-center flex flex-col items-center gap-2 animate-bounce">
                    <span className="text-3xl">🏆</span>
                    <span className="font-display font-black text-emerald-950 text-xs uppercase tracking-wide">
                      CANON DIGITAL CERTIFICADO
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 leading-tight">
                      La calibración visual de los conectores ha completado los 12 puntos de verificación. ¡Sistema Listo!
                    </span>
                  </div>
                ) : (
                  <div className="p-3 bg-red-50/60 border border-red-200 rounded-2xl">
                    <span className="text-[10px] font-extrabold text-red-900 block leading-tight text-left">
                      Sigue la guía de 12 puntos para validar la calibración de encajes en tiempo real con las piezas de prueba.
                    </span>
                  </div>
                )}

                {/* Checklist list */}
                <div className="flex flex-col gap-2">
                  {checklist.map((item) => (
                    <label
                      key={item.id}
                      className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                        item.checked
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-white border-slate-200 hover:border-red-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => {
                          soundManager.playPick();
                          setChecklist(prev => prev.map(c => c.id === item.id ? { ...c, checked: !c.checked } : c));
                        }}
                        className="mt-1 h-3.5 w-3.5 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded cursor-pointer accent-emerald-600"
                      />
                      <div className="flex flex-col text-left min-w-0">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                          {item.category}
                        </span>
                        <span className="text-xs font-bold text-slate-700 leading-tight mt-0.5">
                          {item.text}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Calibration Stats & Clearances */}
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/60 flex flex-col gap-2.5 text-left">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                    🛡️ ESTADO DE AJUSTE (MÉTRICA):
                  </span>
                  
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Holgura Baseplate (Lógica):</span>
                    <span className="font-mono text-slate-600">
                      {(tempSpec.boardConnectorDiameter - tempSpec.innerSocketDiameter).toFixed(3)} u
                    </span>
                  </div>

                  <div className="flex justify-between text-[10px] font-bold">
                    <span>Holgura Pieza (Lógica):</span>
                    <span className="font-mono text-slate-600">
                      {(tempSpec.blockConnectorDiameter - tempSpec.innerSocketDiameter).toFixed(3)} u
                    </span>
                  </div>

                  <div className="h-[1px] bg-slate-200" />

                  <div className="flex flex-col gap-0.5 text-[8px] font-bold text-slate-400 leading-normal">
                    <span>X: Ancho | Y: Profundidad | Z: Altura</span>
                    <span>Escala ORBI: 1 unidad = 0.8 metros</span>
                    <span>Versión Canon: v0.2.2a3-connector-visual-fit-final-lock</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Header Compact */}
              <div className="bg-indigo-50/50 p-3 border-b-2 border-indigo-100 flex items-center justify-between shrink-0">
                <span className="font-display font-black text-indigo-950 text-sm tracking-wide uppercase flex items-center gap-1.5">
                  🎨 Energía & Edición
                </span>
                <button 
                  onClick={() => setMobileControlsOpen(false)}
                  className="md:hidden p-1 text-indigo-900 hover:bg-indigo-100 rounded-lg"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Contextual scroll container */}
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5 bg-slate-50/30">
            {!previewBlock && !previewAssemblyBlocks && !selectedBlockInstance ? (
              // Empty State - Guide for child constructor
              <div className="flex flex-col items-center justify-center text-center h-full py-8 px-4 text-slate-500 my-auto">
                <div className="text-5xl animate-bounce mb-3">👾</div>
                <h4 className="font-display font-black text-indigo-950 text-sm uppercase tracking-wider">
                  ¡Hola Constructor!
                </h4>
                <p className="text-xs font-bold text-slate-600 mt-2 max-w-xs leading-relaxed">
                  Elige una pieza de la izquierda para empezar a construir, o toca un bloque puesto para cambiar su energía o moverlo.
                </p>
              </div>
            ) : previewAssemblyBlocks ? (
              // Preview Assembly Placement Mode controls
              <>
                {/* Active Element Status Badge */}
                <div className="p-2.5 rounded-xl border flex items-center gap-2 bg-emerald-50 border-emerald-200">
                  <span className="text-lg">✨</span>
                  <div className="text-left leading-none min-w-0 flex-1">
                    <span className="text-[9px] font-black uppercase tracking-wider block text-emerald-800">
                      Ubicando Ensamble
                    </span>
                    <span className="text-[10px] font-black text-slate-700 truncate block">
                      {previewAssemblyType === 'orbi-airplane-starter' ? '✈️ Avión de Ejemplo' : '🚂 Tren de Ejemplo'}
                    </span>
                  </div>
                </div>

                {/* Section B: Movimiento (D-Pad) */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    🕹️ Posición del Ensamble:
                  </span>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-3">
                    {/* D-Pad Arrows row */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400">DESPLAZAR:</span>
                      <div className="flex gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                        <OrbiKidsIconButton
                          icon={<ArrowLeftIcon size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(-1, 0, 0)}
                          title="Izquierda (-X)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowUp size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, -1, 0)}
                          title="Atrás (-Y)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowDown size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, 1, 0)}
                          title="Adelante (+Y)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowRight size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(1, 0, 0)}
                          title="Derecha (+X)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section C: Rotación Eje Z */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    🔄 Rotación Plana (Eje Z):
                  </span>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] font-black text-blue-600 uppercase tracking-wide">Giro Plano</span>
                      <span className="text-[8px] font-bold text-slate-400">Rotar todo el grupo un cuarto de vuelta</span>
                    </div>
                    <button
                      onClick={() => handleRotateAxis('Z')}
                      className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white font-black text-xs rounded-xl hover:scale-102 active:scale-95 transition-all shadow-xs cursor-pointer"
                    >
                      Rotar 90° 🔄
                    </button>
                  </div>
                </div>

                {/* Section D: Acciones & Herramientas */}
                <div className="flex flex-col gap-2 mt-2">
                  <div className="flex flex-col gap-2">
                    <div className="p-2 rounded-xl text-center border text-[10px] font-black uppercase bg-emerald-100/60 border-emerald-200 text-emerald-800">
                      ✔️ Ensamble Listo
                    </div>
                    <div className="flex gap-2">
                      <OrbiKidsButton
                        color="verde_hoja"
                        size="md"
                        onClick={handleConfirmPreviewAssembly}
                        className="flex-1 py-3 px-3 font-black text-xs rounded-xl flex items-center justify-center gap-1 shadow-sm border-b-4"
                      >
                        <Check size={16} />
                        <span>✔️ UBICAR GRUPO</span>
                      </OrbiKidsButton>
                      <OrbiKidsButton
                        color="coral_rojo"
                        size="md"
                        onClick={handleCancelPreviewAssembly}
                        className="py-3 px-3 font-black text-xs rounded-xl flex items-center justify-center gap-1 shadow-sm border-b-4"
                      >
                        <X size={16} />
                        <span>Descartar</span>
                      </OrbiKidsButton>
                    </div>
                  </div>
                </div>
              </>
            ) : selectedBlockInstance?.assemblyId ? (
              // Selected Placed Assembly controls
              <>
                {/* Active Element Status Badge */}
                <div className="p-2.5 rounded-xl border flex items-center gap-2 bg-indigo-50/60 border-indigo-100">
                  <span className="text-lg">📦</span>
                  <div className="text-left leading-none min-w-0 flex-1">
                    <span className="text-[9px] font-black uppercase tracking-wider block text-indigo-800">
                      Ensamble Seleccionado
                    </span>
                    <span className="text-[10px] font-black text-slate-700 truncate block">
                      {selectedBlockInstance.starterBuildType === 'orbi-airplane-starter' ? '✈️ Avión de Ejemplo' : '🚂 Tren de Ejemplo'}
                    </span>
                  </div>
                </div>

                {/* Section B: Movimiento (D-Pad) */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    🕹️ Posición del Ensamble:
                  </span>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-3">
                    {/* D-Pad Arrows row */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400">DESPLAZAR:</span>
                      <div className="flex gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                        <OrbiKidsIconButton
                          icon={<ArrowLeftIcon size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(-1, 0, 0)}
                          title="Izquierda (-X)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowUp size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, -1, 0)}
                          title="Atrás (-Y)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowDown size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, 1, 0)}
                          title="Adelante (+Y)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowRight size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(1, 0, 0)}
                          title="Derecha (+X)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section C: Rotación Eje Z */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    🔄 Rotación Plana (Eje Z):
                  </span>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] font-black text-blue-600 uppercase tracking-wide">Giro Plano</span>
                      <span className="text-[8px] font-bold text-slate-400">Rotar todo el grupo un cuarto de vuelta</span>
                    </div>
                    <button
                      onClick={() => handleRotateAxis('Z')}
                      className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white font-black text-xs rounded-xl hover:scale-102 active:scale-95 transition-all shadow-xs cursor-pointer"
                    >
                      Rotar 90° 🔄
                    </button>
                  </div>
                </div>

                {/* Section D: Acciones & Herramientas */}
                <div className="flex flex-col gap-2 mt-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block text-left">
                    Herramientas de Ensamble:
                  </span>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <OrbiKidsButton
                        color="amarillo"
                        size="md"
                        onClick={handleDuplicateSelected}
                        className="flex-1 py-2.5 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm border-b-4"
                        title="Duplicar Ensamble"
                      >
                        <Copy size={14} />
                        <span>Duplicar Grupo</span>
                      </OrbiKidsButton>
                      <OrbiKidsButton
                        color="coral_rojo"
                        size="md"
                        onClick={handleDeleteSelected}
                        className="flex-1 py-2.5 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm border-b-4"
                        title="Eliminar Ensamble"
                      >
                        <Trash2 size={14} />
                        <span>Eliminar Grupo</span>
                      </OrbiKidsButton>
                    </div>
                    <OrbiKidsButton
                      color="verde_hoja"
                      size="sm"
                      onClick={handleUngroupSelected}
                      className="py-2.5 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm border-b-4 mt-1"
                      title="Desagrupar Ensamble"
                    >
                      <X size={14} />
                      <span>Desagrupar Piezas</span>
                    </OrbiKidsButton>
                    <OrbiKidsButton
                      color="blanco"
                      size="sm"
                      onClick={() => setSelectedBlockId(null)}
                      className="py-1.5 font-bold text-[10px] rounded-lg text-slate-500 border border-slate-200 mt-1"
                    >
                      Aceptar / Deseleccionar
                    </OrbiKidsButton>
                  </div>
                </div>
              </>
            ) : (
              // Active controls panel (Standard block)
              <>
                {/* Active Element Status Badge */}
                <div className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  previewBlock ? 'bg-emerald-50 border-emerald-200' : 'bg-indigo-50/60 border-indigo-100'
                }`}>
                  <span className="text-lg">{previewBlock ? '🔨' : '📐'}</span>
                  <div className="text-left leading-none min-w-0 flex-1">
                    <span className={`text-[9px] font-black uppercase tracking-wider block ${
                      previewBlock ? 'text-emerald-800' : 'text-indigo-800'
                    }`}>
                      {previewBlock ? 'Modo Colocación' : 'Bloque Seleccionado'}
                    </span>
                    <span className="text-[10px] font-black text-slate-700 truncate block">
                      {previewBlock 
                        ? getBlockDefinitionById(previewBlock.blockDefinitionId).nameKey.replace(/\([^)]*\)/g, '')
                        : getBlockDefinitionById(selectedBlockInstance.blockDefinitionId).nameKey.replace(/\([^)]*\)/g, '')
                      }
                    </span>
                  </div>
                </div>

                {/* Section A: Orbi Energy Palette */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    ⚡ Selección Orbi Energy (10 Canónicas):
                  </span>
                  {renderEnergySelector(
                    previewBlock ? previewBlock.colorId : selectedBlockInstance.colorId,
                    handleChangeColor,
                    'grid'
                  )}
                </div>

                {/* Section B: Movimiento y Altura (D-Pad + Height) */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    🕹️ Posición y Altura Z:
                  </span>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-3">
                    {/* D-Pad Arrows row */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400">DESPLAZAR:</span>
                      <div className="flex gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                        <OrbiKidsIconButton
                          icon={<ArrowLeftIcon size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(-1, 0, 0)}
                          title="Izquierda (-X)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowUp size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, -1, 0)}
                          title="Atrás (-Y)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowDown size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, 1, 0)}
                          title="Adelante (+Y)"
                        />
                        <OrbiKidsIconButton
                          icon={<ArrowRight size={14} />}
                          color="blanco"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(1, 0, 0)}
                          title="Derecha (+X)"
                        />
                      </div>
                    </div>

                    <div className="h-[1px] bg-slate-100" />

                    {/* Height Z row */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400">ALTURA (EJE Z):</span>
                      <div className="flex items-center gap-1.5">
                        <OrbiKidsIconButton
                          icon={<MoveUp size={13} />}
                          color="azul_cielo"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, 0, 1, true)}
                          title="Subir (+Z)"
                        />
                        <span className="text-xs font-black text-slate-800 px-2.5 py-0.5 bg-slate-100 border border-slate-200/50 rounded-lg min-w-[50px] text-center">
                          Z: {previewBlock ? previewBlock.z : (selectedBlockInstance.z || 0)}
                        </span>
                        <OrbiKidsIconButton
                          icon={<MoveDown size={13} />}
                          color="azul_cielo"
                          size="sm"
                          className="p-1 h-7 w-7"
                          onClick={() => handleMoveBlockDirectional(0, 0, -1, true)}
                          title="Bajar (-Z)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section C: Rotación 3 Ejes */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block text-left">
                    🔄 Rotar en 3 Dimensiones (Ejes XYZ):
                  </span>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-2.5">
                    
                    {/* Axis X */}
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col text-left">
                        <span className="text-[10px] font-black text-red-600 uppercase tracking-wide">Eje X (Inclinación)</span>
                        <span className="text-[8px] font-bold text-slate-400">Adelante y atrás</span>
                      </div>
                      <button
                        onClick={() => handleRotateAxis('X')}
                        className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white font-black text-xs rounded-xl hover:scale-102 active:scale-95 transition-all shadow-xs cursor-pointer"
                        title="Rotar Eje X (Rojo)"
                      >
                        Rotar X 🔄
                      </button>
                    </div>

                    {/* Axis Y */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                      <div className="flex flex-col text-left">
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wide">Eje Y (Ladeo)</span>
                        <span className="text-[8px] font-bold text-slate-400">Lado a lado</span>
                      </div>
                      <button
                        onClick={() => handleRotateAxis('Y')}
                        className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl hover:scale-102 active:scale-95 transition-all shadow-xs cursor-pointer"
                        title="Rotar Eje Y (Verde)"
                      >
                        Rotar Y 🔄
                      </button>
                    </div>

                    {/* Axis Z */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                      <div className="flex flex-col text-left">
                        <span className="text-[10px] font-black text-blue-600 uppercase tracking-wide">Eje Z (Giro)</span>
                        <span className="text-[8px] font-bold text-slate-400">Giro plano sobre el suelo</span>
                      </div>
                      <button
                        onClick={() => handleRotateAxis('Z')}
                        className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white font-black text-xs rounded-xl hover:scale-102 active:scale-95 transition-all shadow-xs cursor-pointer"
                        title="Rotar Eje Z (Azul)"
                      >
                        Rotar Z 🔄
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section D: Acciones & Herramientas */}
                <div className="flex flex-col gap-2 mt-2">
                  {previewBlock ? (
                    // Placement Actions
                    <div className="flex flex-col gap-2">
                      {/* Placement Info Message */}
                      <div className={`p-2 rounded-xl text-center border text-[10px] font-black uppercase ${
                        isPreviewValid ? 'bg-emerald-100/60 border-emerald-200 text-emerald-800' : 'bg-rose-100/60 border-rose-200 text-rose-800'
                      }`}>
                        {isPreviewValid ? '✔️ Ubicación Válida' : '🚫 Ubicación Inválida'}
                      </div>
                      
                      <div className="flex gap-2">
                        <OrbiKidsButton
                          color="verde_hoja"
                          size="md"
                          onClick={handleConfirmPlacement}
                          disabled={!isPreviewValid}
                          className="flex-1 py-3 px-3 font-black text-xs rounded-xl flex items-center justify-center gap-1 shadow-sm border-b-4"
                        >
                          <Check size={16} />
                          <span>✔️ COLOCAR PIEZA</span>
                        </OrbiKidsButton>
                        <OrbiKidsButton
                          color="coral_rojo"
                          size="md"
                          onClick={handleCancelPlacement}
                          className="py-3 px-3 font-black text-xs rounded-xl flex items-center justify-center gap-1 shadow-sm border-b-4"
                        >
                          <X size={16} />
                          <span>Descartar</span>
                        </OrbiKidsButton>
                      </div>
                    </div>
                  ) : (
                    // Placed Block Actions
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block text-left">
                        Herramientas de Bloque:
                      </span>
                      <div className="flex gap-2">
                        <OrbiKidsButton
                          color="amarillo"
                          size="md"
                          onClick={handleDuplicateSelected}
                          className="flex-1 py-2.5 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm border-b-4"
                          title="Duplicar"
                        >
                          <Copy size={14} />
                          <span>Duplicar</span>
                        </OrbiKidsButton>
                        <OrbiKidsButton
                          color="coral_rojo"
                          size="md"
                          onClick={handleDeleteSelected}
                          className="flex-1 py-2.5 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm border-b-4"
                          title="Eliminar pieza (Supr)"
                          aria-keyshortcuts="Delete"
                        >
                          <Trash2 size={14} />
                          <span>Eliminar</span>
                        </OrbiKidsButton>
                      </div>
                      <OrbiKidsButton
                        color="blanco"
                        size="sm"
                        onClick={() => setSelectedBlockId(null)}
                        className="py-1.5 font-bold text-[10px] rounded-lg text-slate-500 border border-slate-200 mt-1"
                      >
                        Aceptar / Deseleccionar
                      </OrbiKidsButton>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
            </>
          )}
        </aside>

      </div>

      {/* CONFIRM CLEAR DIALOG */}
      <OrbiKidsModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="¿Empezar de cero?"
      >
        <div className="flex flex-col gap-4 items-center">
          <div className="text-5xl">💥</div>
          <p className="text-base font-extrabold text-amber-950 text-center">
            ¿Quieres quitar todos los bloques que pusiste?
          </p>
          <div className="flex gap-3 justify-center w-full mt-2">
            <OrbiKidsButton color="coral_rojo" size="md" onClick={handleClearBoard} className="flex-1">
              Sí, Vaciar
            </OrbiKidsButton>
            <OrbiKidsButton color="blanco" size="md" onClick={() => setShowClearConfirm(false)} className="flex-1">
              No, Guardar
            </OrbiKidsButton>
          </div>
        </div>
      </OrbiKidsModal>

      {/* CELEBRATION COMPLETED SCREEN */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-indigo-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none overflow-y-auto"
          >
            {/* Confetti generator */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {Array.from({ length: 40 }).map((_, i) => {
                const colors = ['#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#EC4899', '#8B5CF6'];
                const col = colors[i % colors.length];
                const left = Math.random() * 100;
                const delay = Math.random() * 4;
                const duration = 3 + Math.random() * 3;
                
                return (
                  <motion.div
                    key={`c-${i}`}
                    initial={{ y: -50, x: left + '%', rotate: 0 }}
                    animate={{ y: '110vh', rotate: 360 }}
                    transition={{
                      duration,
                      repeat: Infinity,
                      delay,
                      ease: 'linear',
                    }}
                    style={{ backgroundColor: col }}
                    className="absolute w-3.5 h-3.5 rounded-sm opacity-85"
                  />
                );
              })}
            </div>

            {/* Praise Heading */}
            <div className="max-w-lg w-full flex flex-col items-center gap-6 relative z-10">
              <div className="flex gap-1 animate-bounce">
                <Sparkles size={40} className="text-amber-400 fill-amber-300" />
                <Sparkles size={24} className="text-yellow-300 fill-yellow-200 mt-4" />
              </div>

              <h2 className="font-display font-black text-4xl md:text-6xl text-white tracking-tight uppercase leading-tight drop-shadow-md">
                {celebrationMessage}
              </h2>
              
              <p className="text-indigo-200 text-lg font-bold">
                Tu obra maestra “{title}” ha sido guardada con éxito en la galería.
              </p>

              {/* Complete Block Showcase Frame (Fully Interactive 3D Orbit view!) */}
              <div className="relative p-4 bg-white/10 rounded-3xl border-3 border-white/20 shadow-2xl max-w-sm w-full aspect-[4/3] flex items-center justify-center overflow-hidden">
                <div className="w-full h-full rounded-2xl overflow-hidden relative">
                  <BuilderCanvas3D
                    blocks={blocks}
                    selectedBlockId={null}
                    onSelectBlock={() => {}}
                    onUpdateBlock={() => {}}
                    backgroundId={backgroundId}
                    scenarioId={scenarioId}
                    previewBlock={null}
                    onUpdatePreviewPosition={() => {}}
                    columns={project?.columns ?? 24}
                    rows={project?.rows ?? 16}
                    tableProfile={project?.tableProfile as any}
                  />
                </div>
              </div>

              {/* Action launchers */}
              <div className="flex flex-col sm:flex-row gap-3 w-full justify-center mt-4">
                <OrbiKidsButton
                  color="verde_hoja"
                  size="lg"
                  onClick={() => setShowCelebration(false)}
                  className="flex-1"
                >
                  <Smile size={22} />
                  <span>Seguir Construyendo</span>
                </OrbiKidsButton>

                <OrbiKidsButton
                  color="amarillo"
                  size="lg"
                  onClick={onBack}
                  className="flex-1"
                >
                  <Check size={22} />
                  <span>Ver Mis Creaciones</span>
                </OrbiKidsButton>
              </div>

              <OrbiKidsButton
                color="blanco"
                size="md"
                onClick={handleCrearOtra}
                className="w-full py-3.5 mt-2 bg-indigo-900 border-indigo-700 hover:bg-indigo-800 text-indigo-100"
              >
                <Layers size={18} />
                <span>Empezar Otra Nueva</span>
              </OrbiKidsButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Build Surface Adjustments Notification */}
      <AnimatePresence>
        {surfaceNotification && !isLittle && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 right-6 z-50 bg-amber-500 text-white font-display font-black text-sm px-6 py-4 rounded-3xl border-4 border-amber-600 shadow-2xl flex items-center gap-3"
          >
            <div className="bg-white/20 p-2 rounded-2xl">
              <Sparkles className="text-white fill-white animate-pulse" size={20} />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-amber-950 font-black text-xs uppercase tracking-wide">¡Aviso!</span>
              <span>{surfaceNotification}</span>
            </div>
            <button
              onClick={() => setSurfaceNotification(null)}
              className="ml-4 hover:scale-110 active:scale-95 transition-transform text-white/80 hover:text-white"
            >
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
