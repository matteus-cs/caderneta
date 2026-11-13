'use client';

import React, { useState } from 'react';
import { IconCopy, IconCheck } from './icons';

interface CopyButtonProps {
  textToCopy: string;
  label?: string;
  className?: string;
}

export function CopyButton({ textToCopy, label = 'Copiar link', className = '' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-md border border-[var(--ink-border)] bg-white text-[var(--ink)] hover:bg-[var(--notebook-line)] transition-colors cursor-pointer ${className}`}
      title="Copiar link público"
    >
      {copied ? <IconCheck className="w-4 h-4 text-emerald-600" /> : <IconCopy className="w-4 h-4" />}
      <span>{copied ? 'Copiado!' : label}</span>
    </button>
  );
}
