import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { headers } from 'next/headers';
import db from '@/lib/db';
import { getClientWithStats } from '@/lib/ledger';
import { formatBRL } from '@/lib/money';
import { 
  IconArrowLeft, 
  IconPhone,
  IconMessageCircle,
} from '@/components/icons';
import { StatusBadgeOverdue, StatusBadgeAboveLimit, StatusBadgeSettled } from '@/components/badges';
import { CopyButton } from '@/components/copy-button';
import { PurchaseForm } from '@/components/purchase-form';
import { PaymentForm } from '@/components/payment-form';
import { ClientHistory } from '@/components/client-history';
import { EditClientModal } from '@/components/edit-client-modal';
import { DeleteClientForm } from '@/components/delete-client-form';
import { addPurchaseAction, addPaymentAction, updateClientAction, deleteClientAction } from '@/actions/ledger';
import { getAdminFromSession } from '@/lib/auth';

interface ClientDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientDetailPage({ params }: ClientDetailPageProps) {
  if (!await getAdminFromSession()) redirect('/admin/login');
  const resolvedParams = await params;
  const clientId = parseInt(resolvedParams.id, 10);

  if (isNaN(clientId)) {
    notFound();
  }

  const clientStats = await getClientWithStats(clientId);
  if (!clientStats) {
    notFound();
  }

  // Fetch payments with allocations
  const paymentResult = await db.execute({
    sql: 'SELECT * FROM payments WHERE client_id = ? ORDER BY paid_on DESC, created_at DESC, id DESC', args: [clientId],
  });
  const payments = JSON.parse(JSON.stringify(paymentResult.rows)) as Array<{
    id: number;
    client_id: number;
    amount_cents: number;
    paid_on: string;
    created_at: string;
  }>;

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
  const paymentsWithAllocations = JSON.parse(JSON.stringify(rawPaymentsWithAllocations));

  // Generate public link URL base
  // In server components, headers() can be used or fallback to relative/client-side copy
  const publicToken = clientStats.public_token;
  const publicUrlPath = `/c/${publicToken}`;

  // WhatsApp link format: https://wa.me/55...
  const rawPhone = clientStats.phone || '';
  const cleanPhone = rawPhone.replace(/\D/g, '');
  const whatsappNumber = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
  
  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const proto = headersList.get('x-forwarded-proto') || 'http';
  const publicLinkFull = `${proto}://${host}${publicUrlPath}`;

  const whatsappMessage = encodeURIComponent(
    `Olá ${clientStats.name}! Aqui está o link para ver o extrato atualizado da sua caderneta no mercadinho: ${publicLinkFull}`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  return (
    <div className="min-h-screen pb-16">
      {/* Top Navigation / Header */}
      <header className="border-b-2 border-[var(--notebook-line)] bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[var(--notebook-line)] bg-white px-4 py-2 text-sm font-semibold text-[var(--ink-blue)] shadow-2xs transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-blue)]"
          >
            <IconArrowLeft className="w-4 h-4" />
            <span>Voltar ao Início</span>
          </Link>

          <div className="flex w-full sm:w-auto items-center gap-2 flex-wrap justify-start sm:justify-end">
            <CopyButton textToCopy={publicLinkFull} label="Copiar link" />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-2xs"
            >
              <IconMessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
            <EditClientModal client={clientStats} action={updateClientAction} />
            <DeleteClientForm
              clientId={clientStats.id}
              clientName={clientStats.name}
              action={deleteClientAction}
            />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        {/* Client Profile Header Card */}
        <div className="bg-white rounded-xl border border-[var(--notebook-line)] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 text-[var(--ink-blue)] flex items-center justify-center font-bold text-2xl shrink-0">
                {clientStats.name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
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

            <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-4 sm:pt-0 border-gray-100">
              <div className="text-left sm:text-right">
                <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Limite de Crédito</p>
                <p className="text-lg font-semibold text-gray-700 font-mono tabular-nums">
                  {formatBRL(clientStats.credit_limit_cents)}
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Saldo Devedor</p>
                <p className={`text-2xl font-bold font-mono tabular-nums ${clientStats.balanceCents > 0 ? 'text-[var(--ink-blue)]' : 'text-gray-600'}`}>
                  {formatBRL(clientStats.balanceCents)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Forms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PurchaseForm
            clientId={clientStats.id}
            creditLimitCents={clientStats.credit_limit_cents}
            currentBalanceCents={clientStats.balanceCents}
            action={addPurchaseAction}
          />
          <PaymentForm
            clientId={clientStats.id}
            currentBalanceCents={clientStats.balanceCents}
            action={addPaymentAction}
          />
        </div>

        {/* History Timeline */}
        <ClientHistory
          purchases={clientStats.purchases}
          payments={paymentsWithAllocations}
        />
      </main>
    </div>
  );
}
