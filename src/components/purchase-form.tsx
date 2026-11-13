'use client';

import React, { useState } from 'react';
import { formatBRL, parseMaskedCents } from '@/lib/money';
import { getToday } from '@/lib/dates';
import { IconShoppingBag, IconAlertTriangle } from '@/components/icons';

interface PurchaseFormProps {
  clientId: number;
  creditLimitCents: number;
  currentBalanceCents: number;
  action: (clientId: number, formData: FormData) => Promise<void>;
}

export function PurchaseForm({ clientId, creditLimitCents, currentBalanceCents, action }: PurchaseFormProps) {
  const [description, setDescription] = useState('');
  const [amountCents, setAmountCents] = useState(0);
  const [displayValue, setDisplayValue] = useState('');
  const [purchasedOn, setPurchasedOn] = useState(getToday);
  const [limitOverride, setLimitOverride] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const newBalance = currentBalanceCents + amountCents;
  const isExceeding = newBalance > creditLimitCents;

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const cents = parseMaskedCents(raw);
    setAmountCents(cents);
    setDisplayValue(formatBRL(cents));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (amountCents <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    if (!description.trim()) {
      setError('Informe a descrição da compra.');
      return;
    }
    if (isExceeding && !limitOverride) {
      setError('A compra excede o limite de crédito. Marque a autorização para prosseguir.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('description', description);
      formData.append('amountCents', amountCents.toString());
      formData.append('limitOverride', limitOverride ? 'true' : 'false');
      formData.append('purchasedOn', purchasedOn);

      await action(clientId, formData);
      setDescription('');
      setAmountCents(0);
      setDisplayValue('');
      setLimitOverride(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar compra');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[var(--notebook-line)] p-5 shadow-xs space-y-4">
      <h3 className="font-semibold text-[var(--ink-blue)] text-base flex items-center gap-2">
        <IconShoppingBag className="w-5 h-5" />
        <span>Registrar Nova Compra (Fiado)</span>
      </h3>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs md:text-sm rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Descrição dos Produtos</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Arroz, feijão, óleo..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
          />
        </div>

        <div>
          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Valor (R$)</label>
          <input
            type="text"
            inputMode="numeric"
            required
            value={displayValue}
            onChange={handleAmountChange}
            placeholder="R$ 0,00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Data da Compra</label>
          <input
            type="date"
            value={purchasedOn}
            onChange={(e) => setPurchasedOn(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
          />
        </div>

        <div className="flex flex-col justify-end">
          <div className="text-xs md:text-sm text-gray-500 mb-1">
            Novo saldo resultante: <span className="font-mono font-semibold text-[var(--ink-blue)]">{formatBRL(newBalance)}</span>
          </div>
          <div className="text-xs md:text-sm text-gray-500">
            Limite: <span className="font-mono">{formatBRL(creditLimitCents)}</span>
          </div>
        </div>
      </div>

      {isExceeding && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg space-y-2">
          <div className="flex items-center gap-2 text-amber-800 text-xs md:text-sm font-semibold">
            <IconAlertTriangle className="w-4 h-4 shrink-0" />
            <span>Atenção: Esta compra fará o saldo do cliente ultrapassar o limite de crédito ({formatBRL(creditLimitCents)}).</span>
          </div>
          <label className="flex items-center gap-2 text-xs md:text-sm text-amber-900 font-medium cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={limitOverride}
              onChange={(e) => setLimitOverride(e.target.checked)}
              className="w-4 h-4 rounded text-[var(--ink-blue)] focus:ring-[var(--ink-blue)] border-amber-400"
            />
            <span>Autorizar compra mesmo ultrapassando o limite de crédito</span>
          </label>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting || (isExceeding && !limitOverride)}
          className="px-4 py-2.5 min-h-[44px] bg-[var(--ink-blue)] text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm"
        >
          {isSubmitting ? 'Salvando...' : 'Registrar Compra'}
        </button>
      </div>
    </form>
  );
}
