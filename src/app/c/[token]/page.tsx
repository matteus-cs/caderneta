import React from 'react';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import db from '@/lib/db';
import { getClientByToken } from '@/lib/public-client';
import { formatBRL } from '@/lib/money';
import { IconPhone, IconMessageCircle, IconClock, IconShoppingBag, IconDollarSign } from '@/components/icons';
import { StatusBadgeOverdue, StatusBadgeAboveLimit, StatusBadgeSettled } from '@/components/badges';
import { CopyButton } from '@/components/copy-button';

interface PublicClientPageProps {
  params: Promise<{ token: string }>;
}

interface PaymentRow {
  id: number;
  client_id: number;
  amount_cents: number;
  paid_on: string;
  created_at: string;
}

interface PaymentWithAllocations extends PaymentRow {
  allocations: Array<{
    purchase_id: number;
    amount_cents: number;
    purchase_description: string;
  }>;
}

export default async function PublicClientPage({ params }: PublicClientPageProps) {
  const resolvedParams = await params;
  const token = resolvedParams.token;

  const clientStats = await getClientByToken(token);
  if (!clientStats) {
    notFound();
  }

  const clientId = clientStats.id;

  // Fetch payments with allocations
  const paymentResult = await db.execute({
    sql: 'SELECT * FROM payments WHERE client_id = ? ORDER BY paid_on DESC, created_at DESC, id DESC', args: [clientId],
  });
  const payments = JSON.parse(JSON.stringify(paymentResult.rows)) as PaymentRow[];

  const rawPaymentsWithAllocations = await Promise.all(payments.map(async py => {
    const { rows } = await db.execute({ sql: `
      SELECT 
        pa.purchase_id,
        pa.amount_cents,
        p.description AS purchase_description
      FROM payment_allocations pa
      JOIN purchases p ON pa.purchase_id = p.id
      WHERE pa.payment_id = ?
    `, args: [py.id] });
    const allocations = JSON.parse(JSON.stringify(rows)) as Array<{
      purchase_id: number;
      amount_cents: number;
      purchase_description: string;
    }>;

    return {
      ...py,
      allocations,
    };
  }));
  const paymentsWithAllocations: PaymentWithAllocations[] = JSON.parse(
    JSON.stringify(rawPaymentsWithAllocations)
  );

  // Combine purchases and payments into a unified timeline
  const purchases = clientStats.purchases || [];
  const timelineItems = [
    ...purchases.map((p) => ({
      type: 'purchase' as const,
      date: p.purchased_on,
      createdAt: p.created_at,
      id: p.id,
      data: p,
    })),
    ...paymentsWithAllocations.map((py) => ({
      type: 'payment' as const,
      date: py.paid_on,
      createdAt: py.created_at,
      id: py.id,
      data: py,
    })),
  ];

  timelineItems.sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  // Build full public URL using headers
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const proto = headersList.get('x-forwarded-proto') || 'http';
  const publicLinkFull = `${proto}://${host}/c/${token}`;

  const rawPhone = clientStats.phone || '';
  const cleanPhone = rawPhone.replace(/\D/g, '');
  const whatsappNumber = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
  const whatsappMessage = encodeURIComponent(
    `Olá ${clientStats.name}! Aqui está o link para ver o extrato atualizado da sua caderneta no mercadinho: ${publicLinkFull}`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Top Bar with Share / Copy */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-[var(--notebook-line)] p-4 shadow-xs">
        <div>
          <span className="text-xs md:text-sm font-semibold text-gray-600 uppercase tracking-wider block">Caderneta</span>
          <span className="text-sm font-bold text-[var(--ink-blue)]">Extrato do Cliente</span>
        </div>
        <div className="flex w-full sm:w-auto items-center justify-end gap-2">
          <CopyButton textToCopy={publicLinkFull} label="Copiar link" />
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-2xs"
          >
            <IconMessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Client Overview Card */}
      <div className="bg-white rounded-xl border border-[var(--notebook-line)] p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 text-[var(--ink-blue)] flex items-center justify-center font-bold text-2xl shrink-0">
              {clientStats.name.charAt(0).toUpperCase()}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-[var(--ink-blue)] tracking-tight">
                  {clientStats.name}
                </h1>
                {clientStats.isOverdue && (
                  <StatusBadgeOverdue days={clientStats.daysOverdue} />
                )}
                {clientStats.isAboveLimit && !clientStats.isOverdue && (
                  <StatusBadgeAboveLimit />
                )}
                {!clientStats.isOverdue && !clientStats.isAboveLimit && clientStats.balanceCents === 0 && (
                  <StatusBadgeSettled />
                )}
              </div>
              <div className="flex items-center gap-4 text-xs md:text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <IconPhone className="w-3.5 h-3.5 text-gray-400" />
                  <span>{clientStats.phone || 'Não informado'}</span>
                </span>
                <span>Cliente desde {clientStats.created_at?.split(' ')[0].split('-').reverse().join('/')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
          <div>
            <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Limite de Crédito</p>
            <p className="text-base font-semibold text-gray-700 font-mono tabular-nums mt-0.5">
              {formatBRL(clientStats.credit_limit_cents)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Saldo Devedor Atual</p>
            <p className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${clientStats.balanceCents > 0 ? 'text-[var(--ink-blue)]' : 'text-gray-600'}`}>
              {formatBRL(clientStats.balanceCents)}
            </p>
          </div>
        </div>
      </div>

      {/* History Timeline */}
      <div className="bg-white rounded-xl border border-[var(--notebook-line)] p-5 shadow-xs space-y-4">
        <h3 className="font-semibold text-[var(--ink-blue)] text-base flex items-center gap-2 pb-3 border-b border-[var(--notebook-line)]">
          <IconClock className="w-4 h-4" />
          <span>Histórico de Compras e Pagamentos</span>
        </h3>

        {timelineItems.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500">
            Nenhum registro encontrado no histórico.
          </div>
        ) : (
          <div className="space-y-4">
            {timelineItems.map((item) => {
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
    </div>
  );
}
