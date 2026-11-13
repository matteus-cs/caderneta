'use client';

import React from 'react';
import { formatBRL, parseMaskedCents } from '@/lib/money';

interface CentsInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number; // em centavos
  onChange: (cents: number) => void;
  name?: string;
  id?: string;
  required?: boolean;
  className?: string;
}

export function CentsInput({ value, onChange, className = '', ...props }: CentsInputProps) {
  return (
    <input
      type="text"
      inputMode="numeric"
      value={formatBRL(value)}
      onChange={(e) => onChange(parseMaskedCents(e.target.value))}
      className={`font-mono tabular-nums ${className}`}
      {...props}
    />
  );
}
