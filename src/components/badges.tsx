import React from 'react';
import { IconAlertTriangle, IconCheck, IconClock } from './icons';

interface BadgeProps {
  className?: string;
}

export function StatusBadgeOverdue({ days, className = '' }: { days: number } & BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs md:text-sm font-semibold bg-amber-100 text-amber-800 border border-amber-300 ${className}`}>
      <IconClock className="w-3.5 h-3.5 text-amber-700" />
      <span>{days} {days === 1 ? 'dia' : 'dias'} em atraso</span>
    </span>
  );
}

export function StatusBadgeAboveLimit({ className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs md:text-sm font-semibold bg-rose-100 text-rose-800 border border-rose-300 ${className}`}>
      <IconAlertTriangle className="w-3.5 h-3.5 text-rose-700" />
      <span>Acima do limite</span>
    </span>
  );
}

export function StatusBadgeSettled({ className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs md:text-sm font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 ${className}`}>
      <IconCheck className="w-3.5 h-3.5 text-emerald-700" />
      <span>Quitado</span>
    </span>
  );
}
