/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Panel lateral para una figura: su foto y flechas para acomodarla paso a paso.
 */

import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Figure } from './figures';
import { FigurePhoto } from './FigureShelf';

interface GroupPanelProps {
  title: string;
  figure?: Figure;
  hint: string;
  onNudge: (dx: number, dy: number) => void;
  children?: React.ReactNode;
}

const ARROW = 'size-14 rounded-2xl bg-white border-2 border-b-4 border-indigo-200 text-indigo-700 flex items-center justify-center active:scale-95 transition-transform cursor-pointer';

export function GroupPanel({ title, figure, hint, onNudge, children }: GroupPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-sky-50 border-2 border-sky-200 rounded-3xl p-3 text-center">
        {figure && <FigurePhoto figure={figure} className="max-w-52 mx-auto" />}
        <h4 className="font-display font-black text-indigo-950 text-lg leading-tight">{title}</h4>
        <p className="text-sm font-semibold text-slate-600 mt-1 leading-snug">{hint}</p>
      </div>
      <div role="group" aria-label="Mover" className="grid grid-cols-3 gap-2 place-items-center mx-auto">
        <button type="button" aria-label="Hacia atrás" onClick={() => onNudge(0, -1)} className={`${ARROW} col-start-2`}><ArrowUp size={26} aria-hidden /></button>
        <button type="button" aria-label="Hacia la izquierda" onClick={() => onNudge(-1, 0)} className={`${ARROW} col-start-1`}><ArrowLeft size={26} aria-hidden /></button>
        <button type="button" aria-label="Hacia adelante" onClick={() => onNudge(0, 1)} className={ARROW}><ArrowDown size={26} aria-hidden /></button>
        <button type="button" aria-label="Hacia la derecha" onClick={() => onNudge(1, 0)} className={ARROW}><ArrowRight size={26} aria-hidden /></button>
      </div>
      {children}
    </div>
  );
}
