/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getBlockDefinitionById } from '../data/blockCatalog';
import { ColorDefinition } from '../types';
import { getTubularConnections } from '../features/builder/utils/tubular';

interface BlockRendererProps {
  blockDefinitionId: string;
  color: ColorDefinition;
  isSelected?: boolean;
  cellSize?: number;
  isPreview?: boolean; // ghost style during drag
  isValidPlacement?: boolean; // green/red highlight
}

export function BlockRenderer({
  blockDefinitionId,
  color,
  isSelected = false,
  cellSize = 44,
  isPreview = false,
  isValidPlacement = true,
}: BlockRendererProps) {
  const def = getBlockDefinitionById(blockDefinitionId);
  const wPx = def.widthUnits * cellSize;
  const hPx = def.heightUnits * cellSize;

  const baseFill = color.hex;
  const strokeColor = isSelected ? '#3B82F6' : '#374151'; // blue for selected, charcoal for standard
  const strokeWidth = isSelected ? 3.5 : 2.5;

  // Render overlay patterns for accessibility
  const renderAccessibilityPattern = (cellCol: number, cellRow: number) => {
    if (!color.pattern || color.pattern === 'none') return null;

    const cx = cellCol * cellSize + cellSize / 2;
    const cy = cellRow * cellSize + cellSize / 2;
    const pColor = color.patternColor || '#00000033';

    if (color.pattern === 'dots') {
      return (
        <g key={`pat-${cellCol}-${cellRow}`} className="pointer-events-none opacity-40">
          <circle cx={cx - 8} cy={cy - 8} r="2.5" fill={pColor} />
          <circle cx={cx + 8} cy={cy + 8} r="2.5" fill={pColor} />
          <circle cx={cx - 8} cy={cy + 8} r="2.5" fill={pColor} />
          <circle cx={cx + 8} cy={cy - 8} r="2.5" fill={pColor} />
        </g>
      );
    }

    if (color.pattern === 'stripes') {
      return (
        <g key={`pat-${cellCol}-${cellRow}`} className="pointer-events-none opacity-30">
          <line x1={cx - 12} y1={cy + 12} x2={cx + 12} y2={cy - 12} stroke={pColor} strokeWidth="2.5" strokeLinecap="round" />
          <line x1={cx - 6} y1={cy + 12} x2={cx + 12} y2={cy - 6} stroke={pColor} strokeWidth="2.5" strokeLinecap="round" />
          <line x1={cx - 12} y1={cy + 6} x2={cx + 6} y2={cy - 12} stroke={pColor} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    }

    if (color.pattern === 'waves') {
      return (
        <g key={`pat-${cellCol}-${cellRow}`} className="pointer-events-none opacity-45">
          <path
            d={`M ${cx - 12} ${cy - 4} Q ${cx - 6} ${cy - 10}, ${cx} ${cy - 4} T ${cx + 12} ${cy - 4}`}
            fill="none"
            stroke={pColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - 12} ${cy + 6} Q ${cx - 6} ${cy}, ${cx} ${cy + 6} T ${cx + 12} ${cy + 6}`}
            fill="none"
            stroke={pColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      );
    }

    return null;
  };

  // Render the circular block studs/connectors (e.g. ORBI parametric top-connector generation)
  const renderStuds = () => {
    // Suppress standard studs for tubular/flow pieces as they are drawn inline
    if (def?.category === 'tubular' || def?.constructionFamily === 'flow') return null;

    // Only standard rectangular bricks show studs (ramp, arches, windows, wheels do custom rendering)
    const noStandardStuds = ['block_inclinado_1x2', 'block_arco_2x1', 'block_rueda_1x1'];
    if (noStandardStuds.includes(blockDefinitionId)) return null;

    const studsList = [];
    const pad = cellSize * 0.15; // padding for inner cell boundary

    for (let c = 0; c < def.widthUnits; c++) {
      for (let r = 0; r < def.heightUnits; r++) {
        const cx = c * cellSize + cellSize / 2;
        const cy = r * cellSize + cellSize / 2;
        const studR = cellSize * 0.22; // ideal stud radius

        studsList.push(
          <g key={`stud-${c}-${r}`} className="pointer-events-none">
            {/* Stud shadow */}
            <circle cx={cx} cy={cy + 1.5} r={studR} fill="#0000001c" />
            {/* Stud face */}
            <circle cx={cx} cy={cy} r={studR} fill={baseFill} stroke={strokeColor} strokeWidth={strokeWidth} />
            {/* Stud highlight */}
            <circle cx={cx - 2} cy={cy - 2} r={studR * 0.5} fill="#ffffff44" />
          </g>
        );
      }
    }

    return studsList;
  };

  // 3D Bevel/Highlight effect on edges
  const renderShading = (shapePath?: string) => {
    if (shapePath) {
      // Complex shape shading can be handled with inner highlights
      return null;
    }
    // Standard rect shading
    const bevel = 5;
    return (
      <g className="pointer-events-none opacity-25">
        {/* Top/Left light highlights */}
        <path
          d={`M ${bevel} ${bevel} H ${wPx - bevel} L ${wPx - bevel * 2} ${bevel * 2} H ${bevel * 2} V ${hPx - bevel * 2} L ${bevel} ${hPx - bevel} Z`}
          fill="#ffffff"
        />
        {/* Bottom/Right dark shadows */}
        <path
          d={`M ${wPx - bevel} ${bevel} V ${hPx - bevel} H ${bevel} L ${bevel * 2} ${hPx - bevel * 2} H ${wPx - bevel * 2} V ${bevel * 2} Z`}
          fill="#000000"
        />
      </g>
    );
  };

  // Access check-overlap pattern marks
  const accessibilityMarkings = [];
  for (let c = 0; c < def.widthUnits; c++) {
    for (let r = 0; r < def.heightUnits; r++) {
      accessibilityMarkings.push(renderAccessibilityPattern(c, r));
    }
  }

  // Draw specific geometry based on piece type
  let customShape = null;

  if (def?.category === 'tubular' || def?.constructionFamily === 'flow') {
    let ed = def?.educational;
    if (!ed) {
      const occupied: Array<{ x: number; z: number }> = [];
      for (let sx = 0; sx < def.widthUnits; sx++) {
        for (let sz = 0; sz < def.heightUnits; sz++) {
          occupied.push({ x: sx, z: sz });
        }
      }
      ed = {
        occupiedCells: occupied,
        family: 'straight'
      } as any;
    }

    const rNode = cellSize * 0.44;
    const studR = cellSize * 0.22;
    const cells = ed.occupiedCells;

    // Find bridges between connected cells using canonical topological mapping
    const bridgesList: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const connections = getTubularConnections(def?.id, cells);
    connections.forEach(([i, j]) => {
      const cA = cells[i];
      const cB = cells[j];
      bridgesList.push({
        x1: (cA.x + 0.5) * cellSize,
        y1: (cA.z + 0.5) * cellSize,
        x2: (cB.x + 0.5) * cellSize,
        y2: (cB.z + 0.5) * cellSize,
      });
    });

    customShape = (
      <g>
        {/* 1. Draw connecting bridges first so they are under the nodes */}
        {bridgesList.map((b, idx) => (
          <g key={`bridge-2d-${idx}`}>
            {/* Outline */}
            <line
              x1={b.x1}
              y1={b.y1}
              x2={b.x2}
              y2={b.y2}
              stroke={strokeColor}
              strokeWidth={cellSize * 0.44 + (strokeWidth - 2.5)}
              strokeLinecap="round"
            />
            {/* Core fill */}
            <line
              x1={b.x1}
              y1={b.y1}
              x2={b.x2}
              y2={b.y2}
              stroke={baseFill}
              strokeWidth={cellSize * 0.36}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* 2. Draw nodes on top of the bridges */}
        {cells.map((cell: any, idx: number) => {
          const cx = (cell.x + 0.5) * cellSize;
          const cy = (cell.z + 0.5) * cellSize;
          return (
            <g key={`node-2d-${idx}`}>
              {/* Node body */}
              <circle
                cx={cx}
                cy={cy}
                r={rNode}
                fill={baseFill}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
              />
              {/* Node 3D bevel / shadow internally */}
              <circle
                cx={cx}
                cy={cy + 1}
                r={rNode - 1.5}
                fill="none"
                stroke="#0000001a"
                strokeWidth="1.5"
              />
              <circle
                cx={cx}
                cy={cy - 1}
                r={rNode - 1.5}
                fill="none"
                stroke="#ffffff2a"
                strokeWidth="1.5"
              />

              {/* Node stud integrated */}
              <g className="pointer-events-none">
                {/* Stud shadow */}
                <circle cx={cx} cy={cy + 1.2} r={studR} fill="#0000001c" />
                {/* Stud face */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={studR}
                  fill={baseFill}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                />
                {/* Stud highlight */}
                <circle cx={cx - 1.8} cy={cy - 1.8} r={studR * 0.5} fill="#ffffff44" />
              </g>
            </g>
          );
        })}
      </g>
    );
  } else {
    switch (blockDefinitionId) {
    case 'avi-01-small-plane-cockpit': {
      const pad = 4;
      customShape = (
        <g>
          {/* Main body (aerodynamic point at front, flat at back) */}
          <path
            d={`M ${pad},${hPx - pad} 
               H ${wPx - pad} 
               V ${pad + 20} 
               C ${wPx - pad},${pad} ${wPx / 2},${pad} ${wPx / 2 - 10},${pad + 15}
               L ${pad + 10},${hPx - 25}
               Q ${pad},${hPx - 15} ${pad},${hPx - pad}
               Z`}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Glass windshield */}
          <path
            d={`M ${wPx / 2 - 4},${pad + 25} 
               C ${wPx - pad - 10},${pad + 12} ${wPx - pad - 6},${pad + 40} ${wPx - pad - 12},${hPx - 20}
               H ${wPx / 2 + 10}
               C ${wPx / 2 - 6},${hPx - 20} ${wPx / 2 - 12},${pad + 40} ${wPx / 2 - 4},${pad + 25}
               Z`}
            fill="#38BDF8"
            fillOpacity="0.7"
            stroke={strokeColor}
            strokeWidth="1.8"
          />
          {/* Glare line */}
          <line
            x1={wPx - 20}
            y1={pad + 25}
            x2={wPx / 2 + 15}
            y2={hPx - 28}
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      );
      break;
    }

    case 'avi-02-fuselage-short':
    case 'avi-03-fuselage-long': {
      const pad = 4;
      customShape = (
        <g>
          {/* Cylindrical main body with rounded horizontal sides */}
          <rect
            x={pad}
            y={pad}
            width={wPx - pad * 2}
            height={hPx - pad * 2}
            rx={20}
            ry={20}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          {/* Metal rivet/stripe lines on fuselage paneling */}
          <line x1={pad + 12} y1={pad} x2={pad + 12} y2={hPx - pad} stroke={strokeColor} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.5" />
          <line x1={wPx - pad - 12} y1={pad} x2={wPx - pad - 12} y2={hPx - pad} stroke={strokeColor} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.5" />
          {/* Central aerodynamic gloss stripe */}
          <rect
            x={wPx / 2 - 5}
            y={pad + 6}
            width={10}
            height={hPx - pad * 2 - 12}
            rx={4}
            fill="#ffffff"
            opacity="0.3"
          />
        </g>
      );
      break;
    }

    case 'avi-04-wing-straight': {
      const pad = 4;
      customShape = (
        <g>
          {/* Straight wing: tapered chord from right (fuselage) to left (tip) */}
          <path
            d={`M ${wPx - pad},${pad + 6} 
               L ${pad + 8},${pad + 14} 
               Q ${pad},${pad + 16} ${pad},${cellSize} 
               Q ${pad},${hPx - pad - 16} ${pad + 8},${hPx - pad - 14} 
               L ${wPx - pad},${hPx - pad - 6} 
               Z`}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Panel line */}
          <line x1={wPx - cellSize} y1={pad + 10} x2={wPx - cellSize} y2={hPx - pad - 10} stroke={strokeColor} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.4" />
          {/* Shine along leading edge */}
          <path
            d={`M ${wPx - pad - 12},${pad + 12} L ${pad + 16},${pad + 18}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.4"
          />
        </g>
      );
      break;
    }

    case 'avi-05-wing-curved': {
      const pad = 4;
      customShape = (
        <g>
          {/* Curved wing: Sweeps backward and tapers */}
          <path
            d={`M ${wPx - pad},${pad + 6} 
               L ${pad + 12},${pad + 32} 
               Q ${pad},${pad + 35} ${pad},${hPx - pad - 10} 
               Q ${pad + 2},${hPx - pad} ${pad + 16},${hPx - pad} 
               L ${wPx - pad},${hPx - pad - 24} 
               Z`}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Shine */}
          <path
            d={`M ${wPx - pad - 12},${pad + 12} L ${pad + 20},${pad + 36}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.4"
          />
        </g>
      );
      break;
    }

    case 'avi-06-vertical-tail': {
      const pad = 4;
      customShape = (
        <g>
          {/* Swept vertical tail stabilizer */}
          <path
            d={`M ${pad},${hPx - pad} 
               H ${wPx - pad} 
               V ${pad + 12} 
               L ${pad + 8},${pad} 
               Q ${pad},${pad} ${pad},${pad + 8} 
               Z`}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Rudder panel line */}
          <line x1={wPx - pad - 8} y1={pad + 15} x2={wPx - pad - 8} y2={hPx - pad - 8} stroke={strokeColor} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.5" />
        </g>
      );
      break;
    }

    case 'avi-07-propeller-front': {
      const cx = wPx / 2;
      const cy = hPx / 2;
      customShape = (
        <g>
          {/* Center spinner dome */}
          <circle cx={cx} cy={cy} r="14" fill={baseFill} stroke={strokeColor} strokeWidth={strokeWidth} />
          {/* Gloss highlight on spinner */}
          <circle cx={cx - 3} cy={cy - 3} r="5" fill="#ffffff" opacity="0.45" />
          
          {/* Two-blade propeller spinning visual */}
          <path
            d={`M ${cx - 4},${cy} C ${cx - 24},${cy - 8} ${cx - 24},${cy + 8} ${cx - 4},${cy} Z`}
            fill="#4B5563"
            stroke={strokeColor}
            strokeWidth="1.5"
          />
          <path
            d={`M ${cx + 4},${cy} C ${cx + 24},${cy + 8} ${cx + 24},${cy - 8} ${cx + 4},${cy} Z`}
            fill="#4B5563"
            stroke={strokeColor}
            strokeWidth="1.5"
          />
        </g>
      );
      break;
    }

    case 'avi-08-landing-gear': {
      const cx = wPx / 2;
      const cy = hPx / 2;
      customShape = (
        <g>
          {/* Base support bar */}
          <rect x="4" y={cy - 6} width={wPx - 8} height="12" rx="4" fill={baseFill} stroke={strokeColor} strokeWidth={strokeWidth} />
          {/* Left tire */}
          <rect x={10} y={cy - 12} width="12" height="24" rx="4" fill="#1F2937" stroke={strokeColor} strokeWidth="1.5" />
          <rect x={14} y={cy - 6} width="4" height="12" rx="1" fill="#D1D5DB" />
          {/* Right tire */}
          <rect x={wPx - 22} y={cy - 12} width="12" height="24" rx="4" fill="#1F2937" stroke={strokeColor} strokeWidth="1.5" />
          <rect x={wPx - 18} y={cy - 6} width="4" height="12" rx="1" fill="#D1D5DB" />
        </g>
      );
      break;
    }

    case 'avi-09-heli-cockpit': {
      const pad = 4;
      customShape = (
        <g>
          {/* Large rounded bubble cockpit */}
          <path
            d={`M ${pad},${hPx - pad} 
               H ${wPx - pad} 
               V ${pad + 25} 
               C ${wPx - pad},${pad} ${pad},${pad} ${pad},${pad + 35} 
               Z`}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Large bubble windshield */}
          <path
            d={`M ${pad + 10},${pad + 35} 
               C ${pad + 10},${pad + 15} ${wPx - pad - 12},${pad + 15} ${wPx - pad - 12},${pad + 35}
               V ${hPx - pad - 15}
               H ${pad + 10}
               Z`}
            fill="#38BDF8"
            fillOpacity="0.7"
            stroke={strokeColor}
            strokeWidth="1.8"
          />
          {/* Gloss shine */}
          <path
            d={`M ${wPx - pad - 20},${pad + 28} Q ${wPx - pad - 35},${pad + 20} ${wPx / 2},${pad + 22}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>
      );
      break;
    }

    case 'avi-10-heli-rotor': {
      const cx = wPx / 2;
      const cy = hPx / 2;
      customShape = (
        <g>
          {/* Four long helicopter rotor blades extending outwards */}
          <line x1={cx} y1={cy} x2={cx} y2={cy - 45} stroke="#4B5563" strokeWidth="4" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx} y2={cy + 45} stroke="#4B5563" strokeWidth="4" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx - 45} y2={cy} stroke="#4B5563" strokeWidth="4" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx + 45} y2={cy} stroke="#4B5563" strokeWidth="4" strokeLinecap="round" />
          {/* Center rotor mount */}
          <circle cx={cx} cy={cy} r="10" fill={baseFill} stroke={strokeColor} strokeWidth={strokeWidth} />
        </g>
      );
      break;
    }

    case 'block_inclinado_1x2': {
      // Slope: rampa inclinada. High on left, sloped down to right.
      const margin = 3;
      const rPx = 10; // corner round radius
      // Draw polygon slope: top left is high (Y=margin), top right is low (Y=hPx - 10), bottom right is Y=hPx-margin, bottom left is Y=hPx-margin
      customShape = (
        <g>
          {/* Main ramp body */}
          <path
            d={`M ${margin},${hPx - margin} 
               V ${margin + rPx} 
               Q ${margin},${margin} ${margin + rPx},${margin} 
               h ${cellSize / 2} 
               Q ${cellSize},${margin} ${cellSize + 8},${margin + 4} 
               L ${wPx - rPx},${hPx - 12} 
               Q ${wPx - margin},${hPx - margin} ${wPx - rPx - margin},${hPx - margin} 
               Z`}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          {/* Bevel highlights */}
          <path
            d={`M ${margin + 4},${hPx - margin - 4} V ${margin + rPx + 4} Q ${margin + 4},${margin + 4} ${margin + rPx + 4},${margin + 4} H ${cellSize / 2}`}
            fill="none"
            stroke="#ffffff44"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Cute stud on the elevated flat part */}
          <g>
            <circle cx={cellSize / 2} cy={cellSize / 2} r={cellSize * 0.22} fill={baseFill} stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx={cellSize / 2 - 2} cy={cellSize / 2 - 2} r={cellSize * 0.11} fill="#ffffff44" />
          </g>
        </g>
      );
      break;
    }

    case 'block_arco_2x1': {
      // Arch block (2x1): chunky bridge. Arch cutout from bottom-center.
      const margin = 3;
      const cornerR = 8;
      const archR = cellSize * 0.65; // radius of arch
      const dPath = `
        M ${margin + cornerR},${margin}
        H ${wPx - margin - cornerR}
        Q ${wPx - margin},${margin} ${wPx - margin},${margin + cornerR}
        V ${hPx - margin}
        H ${wPx - margin - cellSize * 0.2}
        A ${archR},${archR} 0 0,0 ${margin + cellSize * 0.2},${hPx - margin}
        H ${margin + cornerR}
        Q ${margin},${hPx - margin} ${margin},${hPx - margin - cornerR}
        V ${margin + cornerR}
        Q ${margin},${margin} ${margin + cornerR},${margin}
        Z
      `;
      customShape = (
        <g>
          {/* Main arch body */}
          <path d={dPath} fill={baseFill} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
          {/* Highlights on top */}
          <path d={`M ${margin + 8},${margin + 5} H ${wPx - margin - 8}`} fill="none" stroke="#ffffff44" strokeWidth="3" />
        </g>
      );
      break;
    }

    case 'block_ventana_2x2': {
      // Window block (2x2): open square window frames
      const margin = 3.5;
      const cornerR = 12;
      const frameW = cellSize * 0.22;
      customShape = (
        <g>
          {/* Outer chunky window frame */}
          <rect
            x={margin}
            y={margin}
            width={wPx - margin * 2}
            height={hPx - margin * 2}
            rx={cornerR}
            ry={cornerR}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          {/* Inner glass panes (4 quadrants) */}
          <g className="opacity-75">
            {/* Top-Left glass */}
            <rect
              x={margin + frameW}
              y={margin + frameW}
              width={cellSize - frameW - margin - 2}
              height={cellSize - frameW - margin - 2}
              rx="4"
              fill="#E0F2FE"
              stroke={strokeColor}
              strokeWidth="1.5"
            />
            {/* Top-Right glass */}
            <rect
              x={cellSize + 2}
              y={margin + frameW}
              width={cellSize - frameW - margin - 2}
              height={cellSize - frameW - margin - 2}
              rx="4"
              fill="#E0F2FE"
              stroke={strokeColor}
              strokeWidth="1.5"
            />
            {/* Bottom-Left glass */}
            <rect
              x={margin + frameW}
              y={cellSize + 2}
              width={cellSize - frameW - margin - 2}
              height={cellSize - frameW - margin - 2}
              rx="4"
              fill="#E0F2FE"
              stroke={strokeColor}
              strokeWidth="1.5"
            />
            {/* Bottom-Right glass */}
            <rect
              x={cellSize + 2}
              y={cellSize + 2}
              width={cellSize - frameW - margin - 2}
              height={cellSize - frameW - margin - 2}
              rx="4"
              fill="#E0F2FE"
              stroke={strokeColor}
              strokeWidth="1.5"
            />
          </g>
          {/* Sun glint on panes */}
          <line
            x1={cellSize - 6}
            y1={cellSize - 18}
            x2={cellSize + 18}
            y2={cellSize + 6}
            stroke="#ffffffcc"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="pointer-events-none"
          />
        </g>
      );
      break;
    }

    case 'block_rueda_1x1': {
      // Rueda (Wheel): Round tire. Rotating 90deg works visually too.
      const cx = cellSize / 2;
      const cy = cellSize / 2;
      const rOuter = cellSize * 0.45;
      const rRim = cellSize * 0.26;
      const rHub = cellSize * 0.12;

      customShape = (
        <g>
          {/* Black tire wheel shadow */}
          <circle cx={cx} cy={cy + 1.5} r={rOuter} fill="#00000018" />
          {/* Black rubber tire */}
          <circle cx={cx} cy={cy} r={rOuter} fill="#374151" stroke={strokeColor} strokeWidth={strokeWidth} />
          {/* Tire treads / ticks */}
          <g stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round">
            <line x1={cx} y1={cy - rOuter} x2={cx} y2={cy - rOuter + 4} />
            <line x1={cx} y1={cy + rOuter} x2={cx} y2={cy + rOuter - 4} />
            <line x1={cx - rOuter} y1={cy} x2={cx - rOuter + 4} y2={cy} />
            <line x1={cx + rOuter} y1={cy} x2={cx + rOuter - 4} y2={cy} />
            <line x1={cx - rOuter * 0.7} y1={cy - rOuter * 0.7} x2={cx - rOuter * 0.7 + 3} y2={cy - rOuter * 0.7 + 3} />
            <line x1={cx + rOuter * 0.7} y1={cy + rOuter * 0.7} x2={cx + rOuter * 0.7 - 3} y2={cy + rOuter * 0.7 - 3} />
            <line x1={cx - rOuter * 0.7} y1={cy + rOuter * 0.7} x2={cx - rOuter * 0.7 + 3} y2={cy + rOuter * 0.7 - 3} />
            <line x1={cx + rOuter * 0.7} y1={cy - rOuter * 0.7} x2={cx + rOuter * 0.7 - 3} y2={cy - rOuter * 0.7 + 3} />
          </g>
          {/* Plastic Rim (using colored theme) */}
          <circle cx={cx} cy={cy} r={rRim} fill={baseFill} stroke={strokeColor} strokeWidth="2" />
          {/* Chrome hub center */}
          <circle cx={cx} cy={cy} r={rHub} fill="#E5E7EB" stroke={strokeColor} strokeWidth="1.5" />
          <circle cx={cx - 1.5} cy={cy - 1.5} r="2" fill="#ffffff" />
        </g>
      );
      break;
    }

    default: {
      // Standard chunky rectangular bricks (1x1, 1x2, 1x3, 2x2, column 1x2, base 1x4)
      const margin = 3.5;
      const cornerR = ((def?.category as string) === 'tubular' || (def?.constructionFamily as string) === 'flow') ? 20 : 10;
      customShape = (
        <g>
          {/* Main body rect */}
          <rect
            x={margin}
            y={margin}
            width={wPx - margin * 2}
            height={hPx - margin * 2}
            rx={cornerR}
            ry={cornerR}
            fill={baseFill}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          {/* 3D shading on edges */}
          {renderShading()}
        </g>
      );
      break;
    }
  }
  }

  // Preview overlay styles for dragging
  const previewOverlay = isPreview && (
    <rect
      x="1"
      y="1"
      width={wPx - 2}
      height={hPx - 2}
      rx="12"
      fill={isValidPlacement ? '#22C55E' : '#EF4444'}
      fillOpacity="0.22"
      stroke={isValidPlacement ? '#10B981' : '#F87171'}
      strokeWidth="3"
      strokeDasharray="6 4"
      className="pointer-events-none"
    />
  );

  return (
    <svg
      width={wPx}
      height={hPx}
      viewBox={`0 0 ${wPx} ${hPx}`}
      className="overflow-visible select-none pointer-events-none"
    >
      <g>
        {/* Render base custom shape */}
        {customShape}

        {/* Studs rendered on top (for standard bricks) */}
        {renderStuds()}

        {/* Accessibility pattern markings */}
        {accessibilityMarkings}

        {/* Selection glow ring */}
        {isSelected && (
          <rect
            x="-4"
            y="-4"
            width={wPx + 8}
            height={hPx + 8}
            rx="14"
            fill="none"
            stroke="#60A5FA"
            strokeWidth="3.5"
            strokeDasharray="4 2"
            className="animate-pulse pointer-events-none"
          />
        )}

        {/* Drag preview validation outlines */}
        {previewOverlay}
      </g>
    </svg>
  );
}
