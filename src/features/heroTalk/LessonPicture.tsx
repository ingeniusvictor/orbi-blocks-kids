/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los dibujos que explican la idea a quien todavía no lee. La energía viaja y algo pasa al llegar.
 * Algunos se tocan: el imán se da vuelta, la moneda gira y la luz se apaga.
 */

import { Key, ReactNode, useState } from 'react';
import { soundManager } from '../../shared/audio/SoundManager';
import { PictureName } from './lessons';

const Face = ({ size, color = '#78350F' }: { size: number; color?: string }) => (
  <g>
    <g fill={color}>
      <ellipse cx={-size * 0.32} cy={-size * 0.1} rx={size * 0.09} ry={size * 0.15} />
      <ellipse cx={size * 0.32} cy={-size * 0.1} rx={size * 0.09} ry={size * 0.15} />
    </g>
    <path d={`M ${-size * 0.3} ${size * 0.25} Q 0 ${size * 0.58} ${size * 0.3} ${size * 0.25}`} fill="none" stroke={color} strokeWidth={size * 0.1} strokeLinecap="round" />
  </g>
);

const Sun = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="orbi-sun-rays">
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={-size * 0.09} y={-size * 1.55} width={size * 0.18} height={size * 0.34} rx={size * 0.09} fill="#FF9F1C" transform={`rotate(${i * 36})`} />
      ))}
    </g>
    <circle r={size} fill="#FFD60A" stroke="#FF9F1C" strokeWidth={size * 0.1} />
    <Face size={size} />
  </g>
);

const Flow = ({ d, color }: { key?: Key; d: string; color: string }) => (
  <path d={d} className="orbi-energy-flow" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray="2 13" />
);

const Lamp = ({ x, y, on = true, size = 1 }: { x: number; y: number; on?: boolean; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {on && <circle r="34" fill="#FFF3B0" className="orbi-lamp-glow" />}
    <path d="M 0 -24 a 23 23 0 0 1 13 42 v 7 h -26 v -7 a 23 23 0 0 1 13 -42 Z" fill={on ? '#FFD60A' : '#CBD5E1'} stroke={on ? '#FF9F1C' : '#94A3B8'} strokeWidth="3" />
    <rect x="-12" y="27" width="24" height="13" rx="4" fill="#64748B" />
  </g>
);

const Tree = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <rect x="-3.5" y="-28" width="7" height="28" rx="3" fill="#92400E" />
    <g className="orbi-sway"><circle cx="-11" cy="-34" r="15" fill="#22C55E" /><circle cx="11" cy="-34" r="15" fill="#22C55E" /><circle cy="-48" r="17" fill="#4ADE80" /></g>
  </g>
);

const Cloud = ({ x, y, size = 1, color = '#FFFFFF' }: { x: number; y: number; size?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} fill={color} stroke="#BFDBFE" strokeWidth="2.5">
    <path d="M -26 10 a 13 13 0 0 1 3 -25 a 17 17 0 0 1 32 -5 a 14 14 0 0 1 17 30 Z" />
  </g>
);

const Drop = ({ x, y, size = 1, className }: { key?: Key; x: number; y: number; size?: number; className?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}><path className={className} d="M 0 -9 C 6 -1 7 3 7 5 a 7 7 0 0 1 -14 0 C -7 3 -6 -1 0 -9 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" /></g>
);

/** Rueda con aspas que giran: la del agua y la del vapor son la misma idea. */
const Wheel = ({ x, y, size = 1, color = '#F97316' }: { x: number; y: number; size?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g className="orbi-turn">
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x="-4.5" y="-25" width="9" height="25" rx="4" fill={i % 2 ? color : '#FDBA74'} transform={`rotate(${i * 60})`} />)}
      <circle r="25" fill="none" stroke="#9A3412" strokeWidth="3" />
      <circle r="7" fill="#9A3412" />
    </g>
  </g>
);

const Atom = ({ x, y, size = 1, color = '#65A30D' }: { x: number; y: number; size?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {[0, 60, 120].map((turn, i) => (
      <g key={turn} transform={`rotate(${turn})`}>
        <ellipse rx="46" ry="17" fill="none" stroke={color} strokeWidth="3" />
        <path d="M -46 0 A 46 17 0 0 1 46 0 A 46 17 0 0 1 -46 0" className="orbi-electron" fill="none" stroke="#FACC15" strokeWidth="11" strokeLinecap="round" pathLength={100} strokeDasharray="0.1 99.9" strokeDashoffset={i * 31} />
      </g>
    ))}
    {[[-5, -4, '#F43F5E'], [5, -5, '#60A5FA'], [0, 5, '#F43F5E'], [-7, 5, '#60A5FA'], [8, 4, '#F43F5E']].map(([cx, cy, fill], i) => <circle key={i} cx={cx} cy={cy} r="7" fill={fill as string} stroke="#fff" strokeWidth="1.5" />)}
  </g>
);

const Bus = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><g className="orbi-ride">
    <rect x="-46" y="-40" width="92" height="38" rx="9" fill="#10B981" stroke="#047857" strokeWidth="3" />
    {[-36, -14, 8].map(at => <rect key={at} x={at} y="-32" width="17" height="14" rx="3" fill="#E0F2FE" />)}
    <rect x="30" y="-32" width="12" height="24" rx="3" fill="#E0F2FE" />
    {[-25, 25].map(at => <g key={at} transform={`translate(${at} 0)`}><circle r="9" fill="#1E293B" /><circle r="3.5" fill="#CBD5E1" /></g>)}
  </g></g>
);

const Car = ({ color }: { color: string }) => (
  <g>
    <path d="M -24 0 v -10 q 0 -4 5 -4 h 5 l 6 -10 h 14 l 8 10 h 6 q 6 0 6 6 v 8 Z" fill={color} stroke="#0F172A" strokeOpacity="0.35" strokeWidth="2" />
    <path d="M -10 -14 l 4 -7 h 9 l 5 7 Z" fill="#E0F2FE" />
    {[-13, 14].map(at => <g key={at} transform={`translate(${at} 0)`}><g className="orbi-turn"><circle r="6.5" fill="#1E293B" /><path d="M -4 0 H 4 M 0 -4 V 4" stroke="#CBD5E1" strokeWidth="2" /></g></g>)}
  </g>
);

const Magnet = ({ x, y, flipped = false }: { x: number; y: number; flipped?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <g style={{ transform: `rotate(${flipped ? 180 : 0}deg)`, transition: 'transform 0.35s' }}>
      <path d="M -36 -14 H 0 V 14 H -36 a 6 6 0 0 1 -6 -6 V -8 a 6 6 0 0 1 6 -6 Z" fill="#EF4444" />
      <path d="M 36 -14 H 0 V 14 H 36 a 6 6 0 0 0 6 -6 V -8 a 6 6 0 0 0 -6 -6 Z" fill="#3B82F6" />
    </g>
  </g>
);

const Globe = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle r="30" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
    <path d="M -22 -14 q 8 -11 18 -9 q 6 5 0 11 q -9 1 -7 9 q -8 2 -11 -11 Z M 5 -5 q 9 -9 18 -3 q 5 9 -1 18 q -8 9 -13 1 q 1 -8 -4 -16 Z M -14 12 q 9 -3 11 5 q -2 9 -7 6 Z" fill="#4ADE80" />
  </g>
);

const Ground = ({ color = '#86EFAC', y = 118 }: { color?: string; y?: number }) => <rect x="0" y={y} width="240" height={130 - y} fill={color} />;

const PICTURES: Record<Exclude<PictureName, 'poles' | 'coin' | 'switch'>, ReactNode> = {
  sun: (
    <>
      <Sun x={62} y={56} size={26} />
      <Flow d="M 98 62 L 150 80" color="#FF9F1C" /><Flow d="M 96 78 L 142 98" color="#FF9F1C" /><Flow d="M 102 46 L 160 58" color="#FF9F1C" />
      <ellipse cx="180" cy="112" rx="48" ry="9" fill="#86EFAC" />
      <Tree x={180} y={112} />
      <g transform="translate(212 108)">
        <path d="M 0 0 V -20" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
        {[0, 72, 144, 216, 288].map(turn => <circle key={turn} cx="0" cy="-7" r="5.5" fill="#FF2BD6" transform={`translate(0 -24) rotate(${turn})`} />)}
        <circle cy="-24" r="4.5" fill="#FFD60A" />
      </g>
    </>
  ),
  panel: (
    <>
      <Sun x={42} y={38} size={18} />
      <Flow d="M 66 52 L 92 70" color="#FF9F1C" /><Flow d="M 58 62 L 82 82" color="#FF9F1C" />
      <path d="M 112 98 V 116 M 98 116 H 126" stroke="#64748B" strokeWidth="6" strokeLinecap="round" />
      <g transform="translate(112 82) rotate(-28)">
        <rect x="-36" y="-19" width="72" height="38" rx="5" fill="#1D4ED8" stroke="#E2E8F0" strokeWidth="4" />
        <path d="M -12 -17 V 17 M 12 -17 V 17 M -34 0 H 34" stroke="#93C5FD" strokeWidth="2" />
      </g>
      <Flow d="M 126 114 H 168 Q 190 114 190 98" color="#2563EB" />
      <Lamp x={190} y={56} />
    </>
  ),
  'light-trip': (
    <>
      <rect width="240" height="130" fill="#1E1B4B" />
      {[[100, 22], [140, 104], [176, 26], [84, 108], [122, 60], [226, 108]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill="#FDE68A" />)}
      <Sun x={42} y={65} size={25} />
      <Flow d="M 86 58 L 160 58" color="#FFD60A" /><Flow d="M 86 72 L 160 72" color="#FFD60A" />
      <Globe x={200} y={65} size={0.85} />
    </>
  ),
  river: (
    <>
      <Ground y={62} />
      <path d="M 40 62 L 78 14 L 116 62 Z" fill="#94A3B8" /><path d="M 66 29 L 78 14 L 90 29 L 82 34 L 76 28 L 71 34 Z" fill="#fff" />
      <path d="M 100 62 L 138 24 L 176 62 Z" fill="#CBD5E1" />
      <path d="M 78 62 C 70 84 150 82 122 104 C 112 114 120 124 126 130 H 200 C 190 104 196 96 176 86 C 150 74 100 78 96 62 Z" fill="#38BDF8" />
      <Flow d="M 90 70 C 106 86 156 84 150 104 Q 148 118 160 128" color="#E0F2FE" />
      <Cloud x={200} y={28} size={0.75} /><Drop x={190} y={54} size={0.7} className="orbi-fall" /><Drop x={206} y={56} size={0.7} className="orbi-fall" />
      <Tree x={36} y={112} size={0.9} />
    </>
  ),
  dam: (
    <>
      <path d="M 0 34 H 74 V 130 H 0 Z" fill="#38BDF8" /><path d="M 0 40 q 9 -7 18 0 t 18 0 t 18 0 t 18 0" fill="none" stroke="#E0F2FE" strokeWidth="3" />
      <path d="M 74 22 H 92 L 108 130 H 74 Z" fill="#94A3B8" stroke="#64748B" strokeWidth="2" />
      <Flow d="M 92 60 Q 118 62 124 84" color="#0EA5E9" /><Flow d="M 96 72 Q 110 74 114 92" color="#0EA5E9" />
      <rect x="104" y="118" width="136" height="12" fill="#38BDF8" />
      <Wheel x={134} y={96} />
      <Flow d="M 162 96 H 178 Q 200 96 200 88" color="#F59E0B" />
      <Lamp x={200} y={46} size={0.9} />
    </>
  ),
  'water-cycle': (
    <>
      <path d="M 0 104 q 12 -8 24 0 t 24 0 t 24 0 t 24 0 V 130 H 0 Z" fill="#0EA5E9" />
      <path d="M 96 130 L 130 84 L 240 84 V 130 Z" fill="#86EFAC" />
      <Sun x={28} y={28} size={14} />
      <Flow d="M 40 96 V 58" color="#7DD3FC" /><Flow d="M 58 96 V 54" color="#7DD3FC" />
      <Cloud x={96} y={34} size={0.85} /><Flow d="M 126 32 H 154" color="#93C5FD" />
      <Cloud x={186} y={32} color="#CBD5E1" />
      {[166, 184, 202].map((x, i) => <Drop key={x} x={x} y={60 + i % 2 * 8} size={0.8} className="orbi-fall" />)}
      <Flow d="M 176 96 Q 120 98 96 116" color="#0284C7" />
      <Tree x={214} y={110} size={0.7} />
    </>
  ),
  wind: (
    <>
      <Ground />
      <Tree x={186} y={118} size={1.25} />
      {[[14, 40, 70], [26, 62, 84], [12, 84, 62]].map(([x, y, long]) => <Flow key={y} d={`M ${x} ${y} h ${long} q 16 0 14 -12 q -4 -9 -12 -3`} color="#22D3EE" />)}
      {[[122, 40], [140, 66], [128, 92]].map(([x, y], i) => <path key={i} className="orbi-bob" d={`M ${x} ${y} q 8 -10 16 0 q -8 9 -16 0 Z`} fill={['#22C55E', '#FBBF24', '#F97316'][i]} />)}
    </>
  ),
  turbine: (
    <>
      <Ground />
      <Flow d="M 8 34 H 52" color="#22D3EE" /><Flow d="M 4 54 H 46" color="#22D3EE" /><Flow d="M 12 74 H 54" color="#22D3EE" />
      <path d="M 97 52 h 6 l 4 68 h -14 Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
      <g transform="translate(100 50)"><g className="orbi-turn">
        <circle r="44" fill="none" />
        {[0, 120, 240].map(turn => <path key={turn} d="M -3 0 Q -8 -20 0 -44 Q 6 -20 3 0 Z" fill="#fff" stroke="#94A3B8" strokeWidth="2" transform={`rotate(${turn})`} />)}
        <circle r="6" fill="#F97316" />
      </g></g>
      <Flow d="M 110 112 H 176 Q 194 112 194 98" color="#F59E0B" />
      <Lamp x={194} y={56} />
    </>
  ),
  'warm-air': (
    <>
      <Ground color="#FDE68A" y={108} />
      <Sun x={44} y={30} size={16} />
      <Flow d="M 60 44 L 84 92" color="#FF9F1C" />
      {[92, 108, 124].map(x => <Flow key={x} d={`M ${x} 100 q 8 -18 0 -36 t 0 -36`} color="#FB7185" />)}
      {[74, 90].map(y => <Flow key={y} d={`M 230 ${y} H 142`} color="#38BDF8" />)}
      <path d="M 96 26 l 12 -16 l 12 16 Z" fill="#FB7185" /><path d="M 148 70 l -16 12 l 16 12 Z" fill="#38BDF8" />
      <Cloud x={200} y={36} size={0.75} />
    </>
  ),
  warm: (
    <>
      <Sun x={44} y={44} size={20} />
      <Flow d="M 72 56 L 100 74" color="#FF9F1C" />
      <g transform="translate(166 84)">
        {[-20, 0, 20].map(x => <path key={x} className="orbi-rise" d={`M ${x} -26 q 7 -8 0 -16 t 0 -16`} fill="none" stroke="#FCA5A5" strokeWidth="5" strokeLinecap="round" />)}
        <path d="M -44 -18 H 44 Q 40 26 0 26 Q -40 26 -44 -18 Z" fill="#F97316" stroke="#C2410C" strokeWidth="3" />
        <ellipse cy="-18" rx="44" ry="9" fill="#FDBA74" stroke="#C2410C" strokeWidth="3" />
        <circle cx="-14" cy="-18" r="4" fill="#FDE047" /><circle cx="10" cy="-20" r="4" fill="#4ADE80" />
        <g transform="translate(0 6)"><Face size={17} color="#7C2D12" /></g>
      </g>
    </>
  ),
  'hot-cold': (
    <>
      <g transform="translate(58 92)">
        <path d="M -46 22 Q -40 -6 -8 -4 H 44 q 9 0 9 8 q 0 7 -9 7 H 20 q 24 4 20 13 q -6 8 -40 6 Q -30 40 -46 22 Z" fill="#FDBA8C" stroke="#C2703D" strokeWidth="3" />
      </g>
      <g className="orbi-shrink"><rect x="58" y="44" width="42" height="42" rx="8" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="3" /><path d="M 66 54 h 12 M 66 62 h 6" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>
      <Drop x={74} y={104} size={0.8} className="orbi-fall" /><Drop x={92} y={108} size={0.7} className="orbi-fall" />
      <Flow d="M 124 92 H 172" color="#FB7185" /><path d="M 172 80 l 18 12 l -18 12 Z" fill="#FB7185" />
      <circle cx="134" cy="40" r="20" fill="#EF4444" /><g transform="translate(134 40)"><Face size={18} color="#fff" /></g>
      <Flow d="M 160 40 H 180" color="#FB7185" />
      <circle cx="206" cy="40" r="20" fill="#38BDF8" /><g transform="translate(206 40)"><Face size={18} color="#fff" /></g>
    </>
  ),
  geothermal: (
    <>
      <rect y="66" width="240" height="64" fill="#A16207" /><rect y="66" width="240" height="8" fill="#86EFAC" />
      <path d="M 0 112 q 20 -14 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 V 130 H 0 Z" fill="#F97316" /><path d="M 0 122 q 20 -10 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 V 130 H 0 Z" fill="#FACC15" />
      <path d="M 50 110 V 40" stroke="#CBD5E1" strokeWidth="14" /><Flow d="M 50 108 V 40" color="#fff" />
      <Flow d="M 54 32 H 84" color="#94A3B8" />
      <Wheel x={112} y={38} />
      <Flow d="M 140 38 H 166" color="#F59E0B" />
      <Lamp x={196} y={32} size={0.75} />
    </>
  ),
  magnet: (
    <>
      <g transform="translate(74 66) rotate(90)">
        <path d="M -34 30 V 0 a 34 34 0 0 1 68 0 V 30 H 14 V 0 a 14 14 0 0 0 -28 0 V 30 Z" fill="#EF4444" />
        <rect x="-34" y="18" width="20" height="14" fill="#E2E8F0" /><rect x="14" y="18" width="20" height="14" fill="#E2E8F0" />
      </g>
      <Flow d="M 176 42 H 118" color="#FF2BD6" /><Flow d="M 176 90 H 118" color="#FF2BD6" />
      <g className="orbi-pull"><path d="M 184 30 l 20 -4 l 6 14 l -20 5 Z" fill="#94A3B8" stroke="#475569" strokeWidth="2" /><rect x="180" y="58" width="34" height="9" rx="3" fill="#94A3B8" stroke="#475569" strokeWidth="2" /><circle cx="196" cy="92" r="12" fill="none" stroke="#64748B" strokeWidth="6" /></g>
    </>
  ),
  compass: (
    <>
      <Globe x={72} y={66} size={1.35} />
      <g transform="translate(72 66)"><rect x="-9" y="-30" width="18" height="30" rx="4" fill="#3B82F6" fillOpacity="0.85" /><rect x="-9" y="0" width="18" height="30" rx="4" fill="#EF4444" fillOpacity="0.85" />
        <path d="M 6 -44 C 66 -50 66 50 6 44 M -6 -44 C -66 -50 -66 50 -6 44" className="orbi-energy-flow" fill="none" stroke="#FF2BD6" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 13" /></g>
      <g transform="translate(184 66)">
        <circle r="40" fill="#fff" stroke="#CA8A04" strokeWidth="6" /><text y="-22" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1E293B">N</text>
        <g className="orbi-needle"><path d="M 0 -26 L 7 0 H -7 Z" fill="#EF4444" /><path d="M 0 26 L 7 0 H -7 Z" fill="#CBD5E1" /></g><circle r="4" fill="#1E293B" />
      </g>
    </>
  ),
  atom: (<><Atom x={76} y={65} size={1.15} /><Flow d="M 138 65 H 160" color="#65A30D" />
    <g transform="translate(196 70)"><circle cy="-32" r="14" fill="#FDBA8C" /><g transform="translate(0 -32)"><Face size={13} /></g><path d="M -16 -14 h 32 l 4 34 h -40 Z" fill="#A6FF00" stroke="#4D7C0F" strokeWidth="2" /><path d="M -8 20 v 20 M 8 20 v 20" stroke="#1E3A8A" strokeWidth="9" strokeLinecap="round" /></g></>),
  split: (
    <>
      <circle cx="46" cy="65" r="30" fill="#A3E635" stroke="#4D7C0F" strokeWidth="3" /><g transform="translate(46 65)"><Face size={26} color="#1A2E05" /></g>
      <path d="M 86 65 h 20 M 98 56 l 10 9 l -10 9" stroke="#64748B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g className="orbi-lamp-glow"><path d="M 172 20 l 8 26 l 26 -14 l -14 24 l 28 9 l -28 9 l 14 24 l -26 -14 l -8 26 l -8 -26 l -26 14 l 14 -24 l -28 -9 l 28 -9 l -14 -24 l 26 14 Z" fill="#FDBA74" /></g>
      <circle cx="146" cy="46" r="19" fill="#A3E635" stroke="#4D7C0F" strokeWidth="3" /><circle cx="198" cy="84" r="19" fill="#A3E635" stroke="#4D7C0F" strokeWidth="3" />
      <g transform="translate(146 46)"><Face size={15} color="#1A2E05" /></g><g transform="translate(198 84)"><Face size={15} color="#1A2E05" /></g>
    </>
  ),
  steam: (
    <>
      <Atom x={36} y={98} size={0.55} />
      <path d="M 20 70 q 6 -10 0 -16 M 36 68 q 6 -10 0 -16 M 52 70 q 6 -10 0 -16" stroke="#FB7185" strokeWidth="4" fill="none" strokeLinecap="round" className="orbi-rise" />
      <path d="M 70 58 h 40 v 44 q 0 8 -8 8 h -24 q -8 0 -8 -8 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="3" /><path d="M 73 76 h 34 v 26 q 0 5 -5 5 h -24 q -5 0 -5 -5 Z" fill="#38BDF8" />
      <Flow d="M 90 54 Q 92 28 118 34" color="#94A3B8" />
      <Wheel x={146} y={50} size={0.95} />
      <Flow d="M 172 54 H 186" color="#F59E0B" /><Lamp x={208} y={60} size={0.75} />
    </>
  ),
  roll: (
    <>
      <Ground />
      <g transform="translate(56 106)"><g className="orbi-ride"><Car color="#FF315A" /></g></g>
      <g transform="translate(130 100)"><g className="orbi-hop"><circle r="15" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" /><path d="M -14 -4 Q 0 6 14 -4 M 0 -15 V 15" stroke="#CA8A04" strokeWidth="2.5" fill="none" /></g></g>
      <g transform="translate(196 116)"><g className="orbi-hop"><circle cy="-62" r="12" fill="#FDBA8C" /><g transform="translate(0 -62)"><Face size={11} /></g><path d="M 0 -50 V -24 M 0 -44 L -18 -56 M 0 -44 L 18 -56 M 0 -24 L -11 -6 M 0 -24 L 11 -6" stroke="#168BFF" strokeWidth="8" strokeLinecap="round" /></g></g>
    </>
  ),
  fast: (
    <>
      <rect y="52" width="240" height="8" fill="#94A3B8" /><rect y="116" width="240" height="8" fill="#94A3B8" />
      <g transform="translate(66 44)"><Car color="#38BDF8" /></g><path d="M 30 32 h -8" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(150 108)"><g className="orbi-ride"><Car color="#FF315A" /></g></g>
      <Flow d="M 112 86 H 30" color="#FB7185" /><Flow d="M 116 97 H 18" color="#FB7185" /><Flow d="M 112 108 H 36" color="#FB7185" />
      <rect x="112" y="26" width="18" height="10" rx="5" fill="#FACC15" /><rect x="192" y="88" width="40" height="13" rx="6" fill="#FACC15" />
    </>
  ),
  slide: (
    <>
      <Ground />
      <path d="M 62 24 V 118 M 84 24 V 118 M 62 44 H 84 M 62 62 H 84 M 62 80 H 84 M 62 98 H 84" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
      <path d="M 78 26 H 100 Q 128 34 146 76 Q 162 110 214 112" fill="none" stroke="#FF315A" strokeWidth="13" strokeLinecap="round" />
      <Flow d="M 44 108 V 32" color="#22C55E" /><path d="M 34 34 l 10 -16 l 10 16 Z" fill="#22C55E" />
      <Flow d="M 126 30 Q 158 46 172 86" color="#168BFF" /><path d="M 162 84 l 14 14 l 6 -18 Z" fill="#168BFF" />
      <circle cx="96" cy="14" r="11" fill="#FDBA8C" /><g transform="translate(96 14)"><Face size={10} /></g>
    </>
  ),
  'light-gas': (
    <>
      <Ground />
      {[[60, 52, '#00FFC6'], [96, 36, '#7DF9E0'], [134, 56, '#00FFC6']].map(([x, y, color], i) => (
        <g key={i} className="orbi-bob"><path d={`M ${x} ${(y as number) + 26} V 110`} stroke="#94A3B8" strokeWidth="2" /><ellipse cx={x} cy={y} rx="19" ry="23" fill={color as string} stroke="#0D9488" strokeWidth="3" /><g transform={`translate(${x} ${y})`}><Face size={16} color="#134E4A" /></g></g>
      ))}
      <Flow d="M 180 104 V 34" color="#0D9488" /><path d="M 168 36 l 12 -20 l 12 20 Z" fill="#0D9488" />
      <Cloud x={212} y={26} size={0.6} />
    </>
  ),
  'water-split': (
    <>
      <Sun x={30} y={28} size={13} />
      <Flow d="M 46 44 L 78 66" color="#F59E0B" />
      <path d="M 78 44 h 60 v 66 q 0 8 -8 8 h -44 q -8 0 -8 -8 Z" fill="#E0F2FE" stroke="#64748B" strokeWidth="3" /><path d="M 81 62 h 54 v 47 q 0 6 -6 6 h -42 q -6 0 -6 -6 Z" fill="#38BDF8" />
      {[92, 108, 124].map((x, i) => <circle key={x} cx={x} cy={92 - i % 2 * 12} r="5" fill="#fff" className="orbi-rise" />)}
      <Flow d="M 122 40 Q 140 16 172 28" color="#0D9488" /><Flow d="M 142 84 H 172" color="#FB7185" />
      <g transform="translate(200 32)"><circle r="21" fill="#00FFC6" stroke="#0D9488" strokeWidth="3" /><text y="8" textAnchor="middle" fontSize="24" fontWeight="900" fill="#134E4A">H</text></g>
      <g transform="translate(200 90)"><circle r="21" fill="#FDA4AF" stroke="#E11D48" strokeWidth="3" /><text y="8" textAnchor="middle" fontSize="24" fontWeight="900" fill="#881337">O</text></g>
    </>
  ),
  bus: (
    <>
      <Ground color="#94A3B8" y={106} /><path d="M 10 118 H 230" stroke="#fff" strokeWidth="3" strokeDasharray="16 12" />
      <Bus x={148} y={100} />
      {[[84, 92], [66, 86], [48, 94]].map(([x, y], i) => <Drop key={x} x={x} y={y} size={0.95 - i * 0.15} className="orbi-bob" />)}
      <Tree x={218} y={106} size={0.8} /><Cloud x={44} y={32} size={0.8} /><Sun x={104} y={24} size={10} />
    </>
  ),
  tiny: (
    <>
      <g transform="translate(96 60)"><circle r="48" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="8" /><path d="M 36 36 L 72 66" stroke="#6D28D9" strokeWidth="13" strokeLinecap="round" />
        {[[-20, -14], [14, -20], [-6, 10], [22, 12], [-26, 18], [2, -4]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" fill={['#8B5CFF', '#00E5FF', '#FF2BD6'][i % 3]} className="orbi-bob" />)}
      </g>
      <g transform="translate(206 44)"><circle r="18" fill="#8B5CFF" /><Face size={16} color="#fff" /></g>
    </>
  ),
  led: (
    <>
      {['#FF315A', '#22C55E', '#168BFF', '#FFD60A'].map((color, i) => (
        <g key={color} transform={`translate(${24 + i * 24} 44)`}><circle r="15" fill={color} opacity="0.3" className="orbi-lamp-glow" /><path d="M -7 8 V -4 a 7 7 0 0 1 14 0 V 8 Z" fill={color} /><path d="M -3 8 v 12 M 3 8 v 16" stroke="#64748B" strokeWidth="2.5" /></g>
      ))}
      <g transform="translate(166 58)"><rect x="-38" y="-32" width="76" height="52" rx="6" fill="#1E293B" /><rect x="-32" y="-26" width="64" height="40" rx="3" fill="#8B5CFF" /><Face size={22} color="#fff" /><path d="M 0 20 v 12 M -18 34 h 36" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" /></g>
      <g transform="translate(60 100) rotate(-6)"><rect x="-34" y="-15" width="68" height="30" rx="4" fill="#1D4ED8" stroke="#E2E8F0" strokeWidth="3" /><path d="M -11 -14 V 14 M 11 -14 V 14 M -32 0 H 32" stroke="#93C5FD" strokeWidth="2" /></g>
    </>
  ),
  earth: (
    <>
      <Globe x={74} y={66} size={1.6} />
      <Tree x={150} y={112} size={1.05} />
      <g transform="translate(196 92)"><ellipse rx="22" ry="14" fill="#FB923C" /><circle cx="20" cy="-14" r="12" fill="#FB923C" /><path d="M 12 -22 l 2 -9 l 7 6 Z M 24 -26 l 6 -7 l 3 10 Z" fill="#EA580C" /><circle cx="24" cy="-15" r="2.4" fill="#431407" /><path d="M -20 -4 q -14 -6 -10 -20" stroke="#EA580C" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M -12 12 v 9 M 10 12 v 9" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" /></g>
      <path className="orbi-bob" d="M 176 34 q -12 -14 -14 2 q 2 12 14 4 q 12 8 14 -4 q -2 -16 -14 -2 Z" fill="#FF2BD6" />
    </>
  ),
  leaf: (
    <>
      <Sun x={34} y={32} size={15} />
      <Flow d="M 54 42 L 88 56" color="#FF9F1C" />
      <Flow d="M 112 126 V 98" color="#0284C7" /><Drop x={92} y={114} size={0.9} />
      <path d="M 84 88 Q 80 34 160 30 Q 158 100 84 88 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="3" /><path d="M 84 88 Q 116 66 150 40" stroke="#15803D" strokeWidth="3" fill="none" />
      <g transform="translate(118 66)"><Face size={22} color="#14532D" /></g>
      <Flow d="M 160 62 H 192" color="#38BDF8" /><g transform="translate(212 62)"><circle r="17" fill="#BAE6FD" stroke="#0EA5E9" strokeWidth="3" /><text y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0369A1">O₂</text></g>
    </>
  ),
  food: (
    <>
      <Sun x={32} y={34} size={15} />
      <Flow d="M 52 44 L 74 58" color="#FF9F1C" /><Tree x={96} y={112} size={1.15} />
      <circle cx="86" cy="66" r="5" fill="#EF4444" /><circle cx="106" cy="72" r="5" fill="#EF4444" />
      <Flow d="M 124 72 H 142" color="#EF4444" />
      <g transform="translate(162 74)"><path d="M 0 -12 C -22 -20 -22 16 0 18 C 22 16 22 -20 0 -12 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" /><path d="M 0 -12 q 2 -9 8 -11" stroke="#92400E" strokeWidth="4" fill="none" strokeLinecap="round" /></g>
      <g transform="translate(212 74)"><circle cy="-22" r="15" fill="#FDBA8C" /><g transform="translate(0 -22)"><Face size={14} /></g><path d="M -14 -4 h 28 l 4 30 h -36 Z" fill="#168BFF" /></g>
      <Flow d="M 182 74 H 194" color="#EF4444" />
    </>
  ),
  together: (
    <>
      {['#FFD60A', '#168BFF', '#00E5FF', '#FF6A00', '#FF2BD6', '#A6FF00', '#FF315A', '#00FFC6', '#8B5CFF', '#4ADE80'].map((color, i) => {
        const angle = i / 10 * Math.PI * 2 - Math.PI / 2;
        const [x, y] = [120 + Math.cos(angle) * 88, 65 + Math.sin(angle) * 50];
        return <g key={color}><Flow d={`M ${x} ${y} L ${120 + Math.cos(angle) * 40} ${65 + Math.sin(angle) * 30}`} color={color} /><circle cx={x} cy={y} r="9" fill={color} stroke="#fff" strokeWidth="2.5" /></g>;
      })}
      <g transform="translate(120 66)"><rect x="-26" y="-14" width="16" height="36" fill="#FDBA74" /><rect x="-8" y="-26" width="18" height="48" fill="#60A5FA" /><rect x="12" y="-8" width="15" height="30" fill="#F472B6" />
        {[[-21, -8], [-21, 4], [-3, -20], [-3, -8], [-3, 4], [16, -2], [16, 8]].map(([x, y], i) => <rect key={i} x={x} y={y} width="6" height="7" fill="#FEF08A" />)}</g>
    </>
  ),
  wires: (
    <>
      <Ground />
      <g transform="translate(30 112)"><path d="M -2.5 -52 h 5 l 3 52 h -11 Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" /><g transform="translate(0 -52)"><g className="orbi-turn"><circle r="28" fill="none" />{[0, 120, 240].map(turn => <path key={turn} d="M -2 0 Q -5 -13 0 -28 Q 4 -13 2 0 Z" fill="#fff" stroke="#94A3B8" strokeWidth="1.5" transform={`rotate(${turn})`} />)}</g></g></g>
      {[86, 142].map(x => <path key={x} d={`M ${x - 13} 118 L ${x} 40 L ${x + 13} 118 M ${x - 18} 52 H ${x + 18} M ${x - 8} 88 H ${x + 8}`} stroke="#64748B" strokeWidth="4" fill="none" strokeLinecap="round" />)}
      <Flow d="M 38 104 Q 50 58 70 52 M 102 52 Q 114 64 126 52 M 158 52 Q 180 66 196 72" color="#F59E0B" />
      <path d="M 180 118 V 84 L 204 62 L 228 84 V 118 Z" fill="#FCA5A5" stroke="#991B1B" strokeWidth="3" /><rect x="190" y="90" width="13" height="13" fill="#FEF08A" className="orbi-lamp-glow" /><rect x="210" y="96" width="11" height="22" fill="#991B1B" />
    </>
  )
};

/** Los polos: distintos se juntan e iguales se empujan. */
function Poles() {
  const [flipped, setFlipped] = useState(false);
  // De frente quedan azul con azul al darlo vuelta
  const apart = flipped ? 26 : 0;
  return (
    <TouchPicture name="poles" label="Dar vuelta el imán" pressed={flipped} onTouch={() => setFlipped(!flipped)}>
      <g style={{ transform: `translateX(${-apart}px)`, transition: 'transform 0.35s' }}><Magnet x={77} y={58} /></g>
      <g style={{ transform: `translateX(${apart}px)`, transition: 'transform 0.35s' }}><Magnet x={163} y={58} flipped={flipped} /></g>
      {flipped
        ? <path d="M 112 58 h -14 M 104 50 l -9 8 l 9 8 M 128 58 h 14 M 136 50 l 9 8 l -9 8" stroke="#E11D48" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M 120 22 v 14 M 104 26 l 6 11 M 136 26 l -6 11" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" />}
      <text x="120" y="110" textAnchor="middle" fontSize="22">👆</text>
    </TouchPicture>
  );
}

function Coin() {
  const [spinning, setSpinning] = useState(true);
  return (
    <TouchPicture name="coin" label={spinning ? 'Parar la moneda' : 'Hacer girar la moneda'} pressed={spinning} onTouch={() => setSpinning(!spinning)}>
      <g transform="translate(120 56)">
        <g className={spinning ? 'orbi-coin' : undefined}><circle r="38" fill="#FACC15" stroke="#CA8A04" strokeWidth="5" /><circle r="29" fill="none" stroke="#CA8A04" strokeWidth="2.5" /><Face size={26} /></g>
      </g>
      <ellipse cx="120" cy="106" rx="30" ry="5" fill="#C4B5FD" />
      <g opacity={spinning ? 0.9 : 0.25}><g transform="translate(38 56)"><circle r="20" fill="#FDE68A" stroke="#CA8A04" strokeWidth="3" /><Face size={16} /></g><g transform="translate(202 56)"><circle r="20" fill="#FDE68A" stroke="#CA8A04" strokeWidth="3" /><path d="M 0 -11 l 3.4 7 l 7.6 1 l -5.5 5.3 l 1.4 7.6 l -6.9 -3.7 l -6.9 3.7 l 1.4 -7.6 l -5.5 -5.3 l 7.6 -1 Z" fill="#78350F" /></g></g>
    </TouchPicture>
  );
}

function Switch() {
  const [on, setOn] = useState(true);
  return (
    <TouchPicture name="switch" label={on ? 'Apagar la luz' : 'Encender la luz'} pressed={on} onTouch={() => setOn(!on)}>
      <rect width="240" height="130" fill={on ? '#FEF9C3' : '#312E81'} style={{ transition: 'fill 0.4s' }} />
      <path d="M 88 0 V 20" stroke="#64748B" strokeWidth="4" />
      <g transform="translate(88 52) rotate(180)"><Lamp x={0} y={0} on={on} /></g>
      <g transform="translate(180 66)"><rect x="-24" y="-34" width="48" height="68" rx="10" fill="#fff" stroke="#94A3B8" strokeWidth="4" /><rect x="-11" y={on ? -22 : 0} width="22" height="22" rx="6" fill={on ? '#22C55E' : '#94A3B8'} style={{ transition: 'y 0.2s' }} /></g>
      {!on && [[24, 24], [48, 90], [130, 30], [136, 104]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.5" fill="#FDE68A" />)}
    </TouchPicture>
  );
}

function TouchPicture({ name, label, pressed, onTouch, children }: { name: PictureName; label: string; pressed: boolean; onTouch: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} onClick={() => { soundManager.playPick(); onTouch(); }} className="w-full h-full cursor-pointer active:scale-95 transition-transform">
      <svg viewBox="0 0 240 130" className="w-full h-full" aria-hidden="true" data-testid={`lesson-${name}`}>{children}</svg>
    </button>
  );
}

export function LessonPicture({ name }: { name: PictureName }) {
  if (name === 'poles') return <Poles />;
  if (name === 'coin') return <Coin />;
  if (name === 'switch') return <Switch />;
  return <svg viewBox="0 0 240 130" className="w-full h-full" aria-hidden="true" data-testid={`lesson-${name}`}>{PICTURES[name]}</svg>;
}
