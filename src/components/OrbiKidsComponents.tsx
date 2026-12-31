/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useBack } from '../shared/device/back';

// Define theme variables
export const COLOR_CLASSES = {
  azul_cielo: 'bg-sky-400 border-sky-500 text-sky-950 active:bg-sky-500',
  azul_profundo: 'bg-blue-600 border-blue-700 text-white active:bg-blue-700',
  amarillo: 'bg-amber-400 border-amber-500 text-amber-950 active:bg-amber-500',
  naranja: 'bg-orange-400 border-orange-500 text-white active:bg-orange-500',
  coral_rojo: 'bg-red-400 border-red-500 text-white active:bg-red-500',
  verde_hoja: 'bg-emerald-400 border-emerald-500 text-emerald-950 active:bg-emerald-500',
  verde_lima: 'bg-lime-400 border-lime-500 text-lime-950 active:bg-lime-500',
  violeta: 'bg-violet-400 border-violet-500 text-white active:bg-violet-500',
  turquesa: 'bg-cyan-400 border-cyan-500 text-cyan-950 active:bg-cyan-500',
  blanco: 'bg-white border-gray-300 text-gray-700 active:bg-gray-100',
  gris_suave: 'bg-gray-300 border-gray-400 text-gray-800 active:bg-gray-400',
  crema: 'bg-amber-50 border-amber-200 text-amber-900 active:bg-amber-100',
};

export interface OrbiKidsButtonProps {
  children?: React.ReactNode;
  color?: keyof typeof COLOR_CLASSES;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  bounce?: boolean;
  className?: string;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  title?: string;
  id?: string;
}

export function OrbiKidsButton({
  children,
  color = 'azul_cielo',
  size = 'md',
  bounce = true,
  className = '',
  disabled = false,
  onClick,
  title,
  id,
}: OrbiKidsButtonProps) {
  const isReducedMotion = useReducedMotion();

  const sizeClasses = {
    sm: 'px-4 py-2 text-sm rounded-xl border-b-4',
    md: 'px-6 py-3.5 text-base rounded-2xl border-b-6 font-bold',
    lg: 'px-8 py-4.5 text-lg rounded-2xl border-b-8 font-extrabold tracking-wide',
    xl: 'px-12 py-6 text-2xl rounded-3xl border-b-10 font-black tracking-wide',
  };

  const buttonStyle = `${COLOR_CLASSES[color]} border-t border-x font-display font-bold transition-all text-center flex items-center justify-center gap-2 select-none shadow-md ${
    disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer hover:brightness-105 active:border-b-2 active:translate-y-1'
  } ${sizeClasses[size]} ${className}`;

  if (isReducedMotion || !bounce || disabled) {
    return (
      <button id={id} className={buttonStyle} disabled={disabled} onClick={onClick} title={title}>
        {children}
      </button>
    );
  }

  return (
    <motion.button
      id={id}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
      className={buttonStyle}
      disabled={disabled}
      onClick={onClick}
      title={title}
    >
      {children}
    </motion.button>
  );
}

export interface OrbiKidsIconButtonProps {
  icon: React.ReactNode;
  color?: keyof typeof COLOR_CLASSES;
  size?: 'sm' | 'md' | 'lg';
  badge?: string | number;
  className?: string;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  title?: string;
  id?: string;
  'aria-label'?: string;
}

export function OrbiKidsIconButton({
  icon,
  color = 'blanco',
  size = 'md',
  badge,
  className = '',
  disabled = false,
  onClick,
  title,
  id,
  'aria-label': ariaLabel,
}: OrbiKidsIconButtonProps) {
  const isReducedMotion = useReducedMotion();

  const sizeClasses = {
    // En pantallas táctiles crece hasta lo que cubre un dedo
    sm: 'p-2.5 rounded-xl border-b-4 text-sm w-10 h-10 pointer-coarse:sm:size-12',
    md: 'p-4 rounded-2xl border-b-6 text-base w-14 h-14',
    lg: 'p-5 rounded-2xl border-b-8 text-lg w-18 h-18',
  };

  const btnStyle = `${COLOR_CLASSES[color]} border-t border-x flex items-center justify-center select-none shadow-md transition-all ${
    disabled ? 'opacity-30 cursor-not-allowed pointer-events-none' : 'cursor-pointer hover:brightness-105 active:border-b-2 active:translate-y-1'
  } ${sizeClasses[size]} ${className}`;

  const renderedBadge = badge !== undefined && (
    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full border-2 border-white shadow-sm flex items-center justify-center min-w-5">
      {badge}
    </span>
  );

  const content = (
    <div className="relative flex items-center justify-center">
      {icon}
      {renderedBadge}
    </div>
  );

  if (isReducedMotion || disabled) {
    return (
      <button
        id={id}
        className={btnStyle}
        disabled={disabled}
        onClick={onClick}
        title={title}
        aria-label={ariaLabel}
      >
        {content}
      </button>
    );
  }

  return (
    <motion.button
      id={id}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 500, damping: 12 }}
      className={btnStyle}
      disabled={disabled}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
    >
      {content}
    </motion.button>
  );
}

export function OrbiKidsCard({
  children,
  className = '',
  color = 'blanco',
  borderSize = 'md',
}: {
  children: React.ReactNode;
  className?: string;
  color?: keyof typeof COLOR_CLASSES;
  borderSize?: 'sm' | 'md' | 'lg';
  key?: string | number;
}) {
  const borderClass = {
    sm: 'border-2 border-b-4',
    md: 'border-3 border-b-6',
    lg: 'border-4 border-b-8',
  };

  return (
    <div
      className={`${COLOR_CLASSES[color]} border-gray-300 rounded-3xl shadow-lg p-6 ${borderClass[borderSize]} ${className}`}
    >
      {children}
    </div>
  );
}

export function OrbiKidsSegmentedControl<T extends string>({
  options,
  selected,
  onChange,
  className = '',
}: {
  options: { value: T; label: string; icon?: React.ReactNode }[];
  selected: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-1 bg-amber-100/80 p-1.5 rounded-2xl border-3 border-amber-200 shadow-inner w-full overflow-x-auto scrollbar-none snap-x snap-mandatory ${className}`}>
      {options.map((opt) => {
        const isSelected = opt.value === selected;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`flex items-center justify-center gap-1 py-2 px-3 rounded-xl font-display font-black text-[11px] md:text-xs transition-all select-none cursor-pointer text-center whitespace-nowrap shrink-0 snap-center ${
              isSelected
                ? 'bg-amber-400 text-amber-950 shadow border border-amber-500 scale-102 font-black'
                : 'text-amber-800 hover:bg-amber-200/50'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function OrbiKidsModal({
  isOpen,
  onClose,
  title,
  children,
  color = 'crema',
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  color?: keyof typeof COLOR_CLASSES;
}) {
  const isReducedMotion = useReducedMotion();
  useBack(isOpen, onClose);

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const modalContent = (
    <div className={`${COLOR_CLASSES[color]} max-w-md w-full border-3 border-b-8 border-amber-200 rounded-3xl p-6 shadow-2xl relative`}>
      <h3 className="font-display font-black text-2xl text-amber-950 mb-4 text-center">
        {title}
      </h3>
      
      <div className="mb-6 text-amber-900 font-sans text-base leading-relaxed">
        {children}
      </div>
    </div>
  );

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      {isReducedMotion ? (
        modalContent
      ) : (
        <motion.div
          initial={{ scale: 0.9, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 18 }}
          className="w-full max-w-md flex justify-center"
        >
          {modalContent}
        </motion.div>
      )}
    </div>
  );
}

export function OrbiKidsToast({
  message,
  isOpen,
  type = 'info',
}: {
  message: string;
  isOpen: boolean;
  type?: 'info' | 'success' | 'warning';
}) {
  const isReducedMotion = useReducedMotion();
  const [show, setShow] = useState(isOpen);

  useEffect(() => {
    setShow(isOpen);
  }, [isOpen]);

  if (!show) return null;

  const bgMap = {
    info: 'bg-cyan-50 border-cyan-200 text-cyan-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
  };

  const toastContent = (
    <div className={`${bgMap[type]} px-6 py-3.5 border-3 border-b-6 rounded-2xl shadow-xl font-display font-bold text-center text-base flex items-center gap-2 pointer-events-none max-w-sm`}>
      {message}
    </div>
  );

  return (
    <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50">
      {isReducedMotion ? (
        toastContent
      ) : (
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="flex justify-center"
        >
          {toastContent}
        </motion.div>
      )}
    </div>
  );
}

export function SaveIndicator({ state }: { state: 'idle' | 'saving' | 'saved' }) {
  if (state === 'idle') return null;

  const styles = {
    saving: {
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      text: 'Guardando...',
      dot: 'bg-amber-500 animate-pulse',
    },
    saved: {
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      text: 'Guardado',
      dot: 'bg-emerald-500',
    },
  };

  const current = styles[state];

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 border-2 rounded-full text-xs font-black select-none ${current.color} shadow-sm transition-all`}>
      <span className={`w-2.5 h-2.5 rounded-full ${current.dot}`} />
      <span>{current.text}</span>
    </div>
  );
}
