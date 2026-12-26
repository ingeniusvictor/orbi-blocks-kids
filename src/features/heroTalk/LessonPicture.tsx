/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los dibujos que explican la idea a quien todavía no lee. La luz viaja y algo pasa al llegar.
 */

const Sun = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="orbi-sun-rays">
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={-size * 0.09} y={-size * 1.55} width={size * 0.18} height={size * 0.34} rx={size * 0.09} fill="#FF9F1C" transform={`rotate(${i * 36})`} />
      ))}
    </g>
    <circle r={size} fill="#FFD60A" stroke="#FF9F1C" strokeWidth={size * 0.1} />
    <g fill="#78350F">
      <ellipse cx={-size * 0.32} cy={-size * 0.1} rx={size * 0.09} ry={size * 0.15} />
      <ellipse cx={size * 0.32} cy={-size * 0.1} rx={size * 0.09} ry={size * 0.15} />
    </g>
    <path d={`M ${-size * 0.3} ${size * 0.25} Q 0 ${size * 0.58} ${size * 0.3} ${size * 0.25}`} fill="none" stroke="#78350F" strokeWidth={size * 0.1} strokeLinecap="round" />
  </g>
);

const Flow = ({ d, color }: { d: string; color: string }) => (
  <path d={d} className="orbi-energy-flow" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray="2 13" />
);

export function LessonPicture({ name }: { name: 'sun' | 'panel' }) {
  return (
    <svg viewBox="0 0 240 130" className="w-full h-full" aria-hidden="true" data-testid={`lesson-${name}`}>
      {name === 'sun' ? (
        <>
          <Sun x={62} y={56} size={26} />
          <Flow d="M 98 62 L 150 80" color="#FF9F1C" />
          <Flow d="M 96 78 L 142 98" color="#FF9F1C" />
          <Flow d="M 102 46 L 160 58" color="#FF9F1C" />
          <ellipse cx="180" cy="112" rx="48" ry="9" fill="#86EFAC" />
          <rect x="176" y="84" width="7" height="28" rx="3" fill="#92400E" />
          <circle cx="168" cy="78" r="15" fill="#22C55E" /><circle cx="191" cy="78" r="15" fill="#22C55E" /><circle cx="180" cy="64" r="17" fill="#4ADE80" />
          <g transform="translate(212 108)">
            <path d="M 0 0 V -20" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
            {[0, 72, 144, 216, 288].map(turn => <circle key={turn} cx="0" cy="-7" r="5.5" fill="#FF2BD6" transform={`translate(0 -24) rotate(${turn})`} />)}
            <circle cy="-24" r="4.5" fill="#FFD60A" />
          </g>
        </>
      ) : (
        <>
          <Sun x={42} y={38} size={18} />
          <Flow d="M 66 52 L 92 70" color="#FF9F1C" />
          <Flow d="M 58 62 L 82 82" color="#FF9F1C" />
          <path d="M 112 98 V 116 M 98 116 H 126" stroke="#64748B" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(112 82) rotate(-28)">
            <rect x="-36" y="-19" width="72" height="38" rx="5" fill="#1D4ED8" stroke="#E2E8F0" strokeWidth="4" />
            <path d="M -12 -17 V 17 M 12 -17 V 17 M -34 0 H 34" stroke="#93C5FD" strokeWidth="2" />
          </g>
          <Flow d="M 126 114 H 168 Q 190 114 190 98" color="#2563EB" />
          <circle cx="190" cy="56" r="34" fill="#FFF3B0" className="orbi-lamp-glow" />
          <path d="M 190 32 a 23 23 0 0 1 13 42 v 7 h -26 v -7 a 23 23 0 0 1 13 -42 Z" fill="#FFD60A" stroke="#FF9F1C" strokeWidth="3" />
          <rect x="178" y="83" width="24" height="13" rx="4" fill="#64748B" />
        </>
      )}
    </svg>
  );
}
