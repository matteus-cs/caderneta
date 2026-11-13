'use client';

import React, { useState } from 'react';
import { formatBRL, parseMaskedCents } from '@/lib/money';
import { getToday } from '@/lib/dates';
import { IconDollarSign } from '@/components/icons';

interface PaymentFormProps {
  clientId: number;
  currentBalanceCents: number;
  action: (clientId: number, formData: FormData) => Promise<void>;
}

export function PaymentForm({ clientId, currentBalanceCents, action }: PaymentFormProps) {
  const [amountCents, setAmountCents] = useState(0);
  const [displayValue, setDisplayValue] = useState('');
  const [paidOn, setPaidOn] = useState(getToday);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const cents = parseMaskedCents(raw);
    
    // Payment cannot exceed total debt
    const clampedCents = Math.min(cents, currentBalanceCents);
    setAmountCents(clampedCents);
    setDisplayValue(formatBRL(clampedCents));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (amountCents <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('amountCents', amountCents.toString());
      formData.append('paidOn', paidOn);

      await action(clientId, formData);
      setAmountCents(0);
      setDisplayValue('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar pagamento');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[var(--notebook-line)] p-5 shadow-xs space-y-4">
      <h3 className="font-semibold text-emerald-800 text-base flex items-center gap-2">
        <IconDollarSign className="w-5 h-5" />
        <span>Registrar Pagamento</span>
      </h3>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs md:text-sm rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Valor do Pagamento (R$)</label>
          <input
            type="text"
            inputMode="numeric"
            required
            value={displayValue}
            onChange={handleAmountChange}
            placeholder="R$ 0,00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <p className="text-[10px] md:text-xs text-gray-500 mt-1">
            Saldo devedor total: <span className="font-semibold">{formatBRL(currentBalanceCents)}</span>
          </p>
        </div>

        <div>
          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Data do Pagamento</label>
          <input
            type="date"
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting || amountCents <= 0}
          className="px-4 py-2.5 min-h-[44px] bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm"
        >
          {isSubmitting ? 'Salvando...' : 'Registrar Pagamento'}
        </button>
      </div>
    </form>
  );
}
