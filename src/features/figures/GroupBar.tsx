/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Barra sobre el mundo con lo que se puede hacer ahora: poner lo que está en la mano, o mover,
 * copiar y borrar lo elegido, entero o por partes.
 */

import React from 'react';
import { Check, CopyPlus, Magnet, Palette, RotateCw, Star, Trash2, X } from 'lucide-react';
import { Scope } from './useGroups';

const ACTION = 'h-14 min-w-14 px-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 font-display font-black text-[11px] leading-none whitespace-nowrap shadow-md active:scale-95 transition-transform cursor-pointer disabled:opacity-40 disabled:cursor-default';

function Action({ icon, label, color, onClick, disabled }: {
  icon: React.ReactNode; label: string; color: string; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${ACTION} ${color}`}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="absolute bottom-3 inset-x-2 z-20 flex justify-center pointer-events-none">
    <div className="pointer-events-auto max-w-full bg-white/95 border-2 border-indigo-100 rounded-3xl shadow-2xl p-2 flex flex-wrap items-center justify-center gap-1.5">
      {children}
    </div>
  </div>
);

interface HeldBarProps {
  name: string;
  fits: boolean;
  onTurn: () => void;
  onPlace: () => void;
  onCancel: () => void;
}

export function HeldBar({ name, fits, onTurn, onPlace, onCancel }: HeldBarProps) {
  return (
    <Shell>
      <p className={`w-full sm:w-auto sm:max-w-52 px-2 text-center font-display font-black text-sm leading-tight ${fits ? 'text-indigo-950' : 'text-rose-600'}`}>
        {fits ? `Toca dónde va: ${name}` : 'Ahí no cabe. Busca un lugar más despejado'}
      </p>
      <Action icon={<RotateCw size={24} aria-hidden />} label="Girar" color="bg-sky-500 text-white" onClick={onTurn} />
      <Action icon={<Check size={26} strokeWidth={4} aria-hidden />} label="Poner aquí" color="bg-emerald-500 text-white" onClick={onPlace} />
      <Action icon={<X size={24} aria-hidden />} label="Cancelar" color="bg-slate-100 text-slate-700" onClick={onCancel} />
    </Shell>
  );
}

const SCOPES: { id: Scope; label: string; hint: string }[] = [
  { id: 'whole', label: 'Todo', hint: 'Elegir todo lo que está unido' },
  { id: 'piece', label: 'Una pieza', hint: 'Elegir solo la pieza que toqué' },
  { id: 'several', label: 'Varias', hint: 'Tocar varias piezas para elegirlas juntas' }
];

interface SelectionBarProps {
  scope: Scope;
  count: number;
  canChooseWhole: boolean;
  onScope: (scope: Scope) => void;
  onTurn: () => void;
  onCopy: () => void;
  onDelete: () => void;
  /** Falta si lo elegido ya es una figura. */
  onJoin?: () => void;
  /** Lleva lo elegido a «Mis figuras». Falta si es una pieza sola o una figura del estante. */
  onKeep?: () => void;
  /** Falta si lo elegido no rueda ni vuela. */
  ride?: { flies: boolean; icon: string; onStart: () => void };
  /** Abre las energías, que en pantallas chicas están guardadas. Falta si lo elegido es una figura entera. */
  onColors?: () => void;
  onDone: () => void;
}

export function SelectionBar(props: SelectionBarProps) {
  const { scope, count } = props;
  return (
    <Shell>
      <div role="group" aria-label="Qué elegir" className="flex bg-indigo-50 rounded-2xl p-1 gap-1">
        {SCOPES.filter(({ id }) => id !== 'whole' || props.canChooseWhole || scope === 'whole').map(({ id, label, hint }) => (
          <button
            key={id}
            type="button"
            title={hint}
            aria-pressed={scope === id}
            onClick={() => props.onScope(id)}
            className={`h-12 px-3 rounded-xl font-display font-black text-sm whitespace-nowrap transition-colors cursor-pointer ${
              scope === id ? 'bg-indigo-600 text-white shadow' : 'text-indigo-900 hover:bg-white'
            }`}
          >
            {label}{scope === id && count > 1 ? ` (${count})` : ''}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {props.ride && <Action icon={<span className="text-2xl leading-6" aria-hidden>{props.ride.icon}</span>} label={props.ride.flies ? '¡A volar!' : '¡A rodar!'} color="bg-emerald-500 text-white" onClick={props.ride.onStart} />}
        <Action icon={<RotateCw size={22} aria-hidden />} label="Girar" color="bg-sky-500 text-white" onClick={props.onTurn} />
        {props.onColors && <span className="contents xl:hidden"><Action icon={<Palette size={22} aria-hidden />} label="Energía" color="bg-indigo-600 text-white" onClick={props.onColors} /></span>}
        <Action icon={<CopyPlus size={22} aria-hidden />} label="Otra igual" color="bg-amber-400 text-amber-950" onClick={props.onCopy} />
        {props.onKeep && <Action icon={<Star size={22} fill="currentColor" aria-hidden />} label="Guardar" color="bg-yellow-300 text-amber-950" onClick={props.onKeep} />}
        {props.onJoin && <Action icon={<Magnet size={22} aria-hidden />} label="Juntar" color="bg-violet-600 text-white" onClick={props.onJoin} />}
        <Action icon={<Trash2 size={22} aria-hidden />} label="Borrar" color="bg-rose-500 text-white" onClick={props.onDelete} />
        <Action icon={<Check size={24} strokeWidth={4} aria-hidden />} label="Listo" color="bg-slate-100 text-slate-700" onClick={props.onDone} />
      </div>
    </Shell>
  );
}
