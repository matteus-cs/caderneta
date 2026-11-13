'use client';

import React, { useState } from 'react';
import { formatBRL } from '@/lib/money';
import { IconClock, IconShoppingBag, IconDollarSign } from '@/components/icons';

interface ClientHistoryProps {
  purchases: Array<{
    id: number;
    description: string;
    amount_cents: number;
    purchased_on: string;
    due_on: string;
    limit_override: number;
    allocated_cents: number;
    created_at: string;
  }>;
  payments: Array<{
    id: number;
    amount_cents: number;
    paid_on: string;
    created_at: string;
    allocations?: Array<{
      purchase_id: number;
      amount_cents: number;
      purchase_description?: string;
    }>;
  }>;
}

export function ClientHistory({ purchases, payments }: ClientHistoryProps) {
  const [filter, setFilter] = useState<'all' | 'purchases' | 'payments'>('all');

  // Combine purchases and payments into a unified timeline
  const timelineItems = [
    ...purchases.map(p => ({
      type: 'purchase' as const,
      date: p.purchased_on,
      createdAt: p.created_at,
      id: p.id,
      data: p,
    })),
    ...payments.map(py => ({
      type: 'payment' as const,
      date: py.paid_on,
      createdAt: py.created_at,
      id: py.id,
      data: py,
    })),
  ];

  // Sort reverse-chronologically (latest date first, then latest created_at / id)
  timelineItems.sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  const filteredItems = timelineItems.filter(item => {
    if (filter === 'purchases') return item.type === 'purchase';
    if (filter === 'payments') return item.type === 'payment';
    return true;
  });

  return (
    <div className="bg-white rounded-xl border border-[var(--notebook-line)] p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[var(--notebook-line)]">
        <h3 className="font-semibold text-[var(--ink-blue)] text-base flex items-center gap-2">
          <IconClock className="w-4 h-4" />
          <span>Histórico do Cliente</span>
        </h3>

        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs md:text-sm font-medium">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-2 min-h-[38px] rounded-md transition-colors ${filter === 'all' ? 'bg-white text-[var(--ink-blue)] shadow-2xs font-semibold' : 'text-gray-600 hover:text-[var(--ink-blue)]'}`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFilter('purchases')}
            className={`px-3.5 py-2 min-h-[38px] rounded-md transition-colors ${filter === 'purchases' ? 'bg-white text-[var(--ink-blue)] shadow-2xs font-semibold' : 'text-gray-600 hover:text-[var(--ink-blue)]'}`}
          >
            Compras
          </button>
          <button
            type="button"
            onClick={() => setFilter('payments')}
            className={`px-3.5 py-2 min-h-[38px] rounded-md transition-colors ${filter === 'payments' ? 'bg-white text-[var(--ink-blue)] shadow-2xs font-semibold' : 'text-gray-600 hover:text-[var(--ink-blue)]'}`}
          >
            Pagamentos
          </button>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="py-10 text-center text-sm text-gray-500">
          Nenhum registro encontrado no histórico.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            if (item.type === 'purchase') {
              const p = item.data;
              const remaining = p.amount_cents - p.allocated_cents;
              const isSettled = remaining <= 0;

              return (
                <div key={`purchase-${p.id}`} className="p-4 rounded-xl border border-blue-100 bg-blue-50/20 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="w-8 h-8 rounded-full bg-blue-100 text-[var(--ink-blue)] flex items-center justify-center text-xs md:text-sm font-bold shrink-0">
                        <IconShoppingBag className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="font-semibold text-[var(--ink-blue)] text-sm">{p.description}</h4>
                        <p className="text-[11px] md:text-xs text-gray-500">
                          Data: {p.purchased_on.split('-').reverse().join('/')} • Vencimento: {p.due_on.split('-').reverse().join('/')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <span className="font-mono font-bold text-base text-[var(--ink-blue)] tabular-nums">
                        {formatBRL(p.amount_cents)}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {p.limit_override === 1 && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded text-[10px] md:text-xs font-semibold">
                            Limite ultrapassado autorizado
                          </span>
                        )}
                        {isSettled ? (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[10px] md:text-xs font-semibold">
                            Quitada
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-blue-100 text-blue-950 border border-blue-500 rounded text-[10px] md:text-xs font-bold font-mono">
                            Saldo em aberto: {formatBRL(remaining)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            } else {
              const py = item.data;
              return (
                <div key={`payment-${py.id}`} className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/20 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs md:text-sm font-bold shrink-0">
                        <IconDollarSign className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="font-semibold text-emerald-900 text-sm">Pagamento Recebido</h4>
                        <p className="text-[11px] md:text-xs text-gray-500">
                          Data: {py.paid_on.split('-').reverse().join('/')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-base text-emerald-700 tabular-nums">
                        {formatBRL(py.amount_cents)}
                      </span>
                    </div>
                  </div>

                  {py.allocations && py.allocations.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-emerald-200/50 text-xs md:text-sm text-gray-600 space-y-1">
                      <p className="font-medium text-[11px] md:text-xs text-emerald-800 uppercase tracking-wider">Alocação do Pagamento:</p>
                      <ul className="list-disc list-inside space-y-0.5">
                        {py.allocations.map((alloc, idx) => (
                          <li key={idx} className="font-mono text-[11px] md:text-xs">
                            {alloc.purchase_description || `Compra #${alloc.purchase_id}`}: <strong className="tabular-nums">{formatBRL(alloc.amount_cents)}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            }
          })}
        </div>
      )}
    </div>
  );
}
