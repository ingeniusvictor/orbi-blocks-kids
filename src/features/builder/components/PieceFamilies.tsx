/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Las familias de la bandeja, todas a la vista. Antes iban en una fila que se salía de la pantalla
 * sin ninguna señal, y parecía que solo había bloques básicos y redondeados.
 */

import React from 'react';

export type PieceFamily =
  | 'figures' | 'basics' | 'soft' | 'tubular' | 'vehicles' | 'aviation' | 'mechanisms'
  | 'habitat' | 'nature' | 'creatures' | 'learn' | 'shapes' | 'special';

export const PIECE_FAMILIES: { id: PieceFamily; name: string; emoji: string }[] = [
  { id: 'figures', name: 'Figuras', emoji: '🏰' },
  { id: 'basics', name: 'Básicos', emoji: '🧱' },
  { id: 'shapes', name: 'Formas', emoji: '📐' },
  { id: 'habitat', name: 'Hábitat', emoji: '🏠' },
  { id: 'vehicles', name: 'Vehículos', emoji: '🚂' },
  { id: 'aviation', name: 'Aviación', emoji: '✈️' },
  { id: 'nature', name: 'Naturaleza', emoji: '🌳' },
  { id: 'creatures', name: 'Personajes', emoji: '👁️' },
  { id: 'soft', name: 'Redondeados', emoji: '🧼' },
  { id: 'tubular', name: 'Tubulares', emoji: '🍩' },
  { id: 'mechanisms', name: 'Mecanismos', emoji: '⚙️' },
  { id: 'special', name: 'Especiales', emoji: '🛞' },
  { id: 'learn', name: 'Aprende', emoji: '🎓' }
];

export function PieceFamilies({ selected, onSelect }: { selected: PieceFamily; onSelect: (family: PieceFamily) => void }) {
  return (
    <div
      role="group"
      aria-label="Familias de piezas"
      className="grid grid-cols-3 gap-1 p-2 border-b-2 border-amber-200 bg-white/50 shrink-0 max-h-[42vh] overflow-y-auto"
    >
      {PIECE_FAMILIES.map(({ id, name, emoji }) => (
        <button
          key={id}
          type="button"
          aria-pressed={selected === id}
          onClick={() => onSelect(id)}
          className={`h-12 min-w-0 rounded-xl border-2 flex flex-col items-center justify-center leading-none transition-colors cursor-pointer active:scale-95 ${
            id === 'figures' ? 'col-span-3 !flex-row gap-2 ' : ''
          }${selected === id
            ? 'bg-amber-400 border-amber-500 text-amber-950 shadow-sm'
            : id === 'figures' ? 'bg-sky-100 border-sky-300 text-indigo-950 hover:border-amber-400' : 'bg-white border-amber-100 text-amber-900 hover:border-amber-400'
          }`}
        >
          <span aria-hidden className={id === 'figures' ? 'text-2xl' : 'text-lg'}>{emoji}</span>
          <span className={`font-display font-black truncate max-w-full ${id === 'figures' ? 'text-base' : 'text-[11px] mt-0.5'}`}>{name}</span>
        </button>
      ))}
    </div>
  );
}
