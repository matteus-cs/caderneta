'Change to client component';
'use client';

import React, { useState, useEffect } from 'react';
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
  const [displayValue, setDisplayValue] = useState(() => formatBRL(value));

  // Sync if external value changes
  useEffect(() => {
    setDisplayValue(formatBRL(value));
  }, [value]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const cents = parseMaskedCents(raw);
    onChange(cents);
    setDisplayValue(formatBRL(cents));
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      className={`font-mono tabular-nums ${className}`}
      {...props}
    />
  );
}
