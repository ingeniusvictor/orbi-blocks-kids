/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/** La cara de ENERGY, para reconocer el botón sin leer. */
export default function EnergyFace({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      <rect x="22.5" y="5" width="3" height="7" fill="#94a3b8" />
      <circle cx="24" cy="4.5" r="3.5" fill="#ffd21a" />
      <circle cx="5.5" cy="27" r="4" fill="#ffc21a" />
      <circle cx="42.5" cy="27" r="4" fill="#ffc21a" />
      <circle cx="24" cy="27" r="17.5" fill="#f4f7fb" stroke="#cbd5e1" />
      <ellipse cx="24" cy="26.5" rx="13" ry="12.5" fill="#10131f" stroke="#ffc21a" strokeWidth="2" />
      <ellipse cx="19.5" cy="24" rx="2.3" ry="3.6" fill="#ffe04a" />
      <ellipse cx="28.5" cy="24" rx="2.3" ry="3.6" fill="#ffe04a" />
      <path d="M19 31q5 4.5 10 0" fill="none" stroke="#ffe04a" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
