import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getDashboardStats, listClients } from '@/lib/ledger';
import { formatBRL } from '@/lib/money';
import { 
  IconSearch, 
  IconPlus, 
  IconUser, 
  IconPhone, 
  IconArrowRight, 
  IconShoppingBag, 
  IconDollarSign,
  IconSettings,
} from '@/components/icons';
import { StatusBadgeOverdue, StatusBadgeAboveLimit, StatusBadgeSettled } from '@/components/badges';
import { getAdminFromSession } from '@/lib/auth';

interface DashboardPageProps {
  searchParams?: Promise<{ q?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const admin = await getAdminFromSession();
  if (!admin) {
    redirect('/admin/login');
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const searchQuery = resolvedParams.q || '';

  const [stats, clients] = await Promise.all([getDashboardStats(), listClients(searchQuery)]);

  return (
    <div className="min-h-screen pb-16">
      {/* Top Header / Notebook Header */}
      <header className="border-b-2 border-[var(--notebook-line)] bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[var(--ink-blue)] text-white flex items-center justify-center font-bold text-xl shadow-sm">
              C
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-blue)]">Caderneta</h1>
              <p className="text-xs md:text-sm text-gray-500">Controle de fiado local e caderno digital</p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-2 border border-[var(--notebook-line)] bg-white text-[var(--ink-blue)] px-4 py-2 rounded-lg font-medium text-sm hover:bg-blue-50 transition-colors"
            >
              <IconSettings className="w-4 h-4" />
              <span>Configurações</span>
            </Link>
            <Link
              href="/clientes/novo"
              className="inline-flex items-center gap-2 bg-[var(--ink-blue)] text-white px-4 py-2 rounded-lg font-medium text-sm shadow-sm hover:bg-blue-900 transition-colors"
            >
              <IconPlus className="w-4 h-4" />
              <span>Novo Cliente</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        {/* Dashboard Stats Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-5 border border-[var(--notebook-line)] shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-[var(--ink-blue)] flex items-center justify-center">
              <IconDollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Total em Fiado</p>
              <p className="text-2xl font-bold text-[var(--ink-blue)] font-mono tabular-nums">
                {formatBRL(stats.totalDebtCents)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-[var(--notebook-line)] shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center">
              <IconShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Total Vencido</p>
              <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums">
                {formatBRL(stats.totalOverdueCents)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-[var(--notebook-line)] shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center">
              <IconUser className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs md:text-sm font-medium text-gray-500 uppercase tracking-wider">Clientes em Atraso</p>
              <p className="text-2xl font-bold text-rose-700 font-mono tabular-nums">
                {stats.overdueClientsCount}
              </p>
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-4 justify-between">
          <form method="GET" className="w-full sm:w-96 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <IconSearch className="w-4 h-4" />
            </div>
            <input
              type="text"
              name="q"
              defaultValue={searchQuery}
              placeholder="Buscar por nome ou telefone..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-[var(--notebook-line)] rounded-lg text-sm text-[var(--ink-blue)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent shadow-2xs"
            />
          </form>

          <div className="text-sm text-gray-500 self-start sm:self-center font-medium">
            Mostrando {clients.length} {clients.length === 1 ? 'cliente' : 'clientes'}
          </div>
        </div>

        {/* Clients List / Table */}
        <div className="bg-white rounded-xl border border-[var(--notebook-line)] shadow-xs overflow-hidden">
          {clients.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
                <IconUser className="w-8 h-8" />
              </div>
              <p className="text-gray-600 font-medium">Nenhum cliente encontrado</p>
              <p className="text-xs md:text-sm text-gray-600 max-w-sm mx-auto">
                {searchQuery ? 'Tente buscar por outro termo ou nome.' : 'Cadastre seu primeiro cliente para começar a controlar o fiado.'}
              </p>
              {!searchQuery && (
                <div className="pt-2">
                  <Link
                    href="/clientes/novo"
                    className="inline-flex items-center gap-2 bg-[var(--ink-blue)] text-white px-4 py-2 rounded-lg font-medium text-sm shadow-sm hover:bg-blue-900 transition-colors"
                  >
                    <IconPlus className="w-4 h-4" />
                    <span>Cadastrar Cliente</span>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--notebook-line)]">
              {clients.map((client) => {
                return (
                  <Link
                    key={client.id}
                    href={`/clientes/${client.id}`}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 hover:bg-blue-50/40 transition-colors gap-4 group"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-blue-100 text-[var(--ink-blue)] flex items-center justify-center font-bold text-base shrink-0 group-hover:bg-blue-200 transition-colors">
                        {client.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-[var(--ink-blue)] text-base truncate group-hover:underline">
                            {client.name}
                          </h3>
                          {client.isOverdue && (
                            <StatusBadgeOverdue days={client.daysOverdue} />
                          )}
                          {client.isAboveLimit && !client.isOverdue && (
                            <StatusBadgeAboveLimit />
                          )}
                          {!client.isOverdue && !client.isAboveLimit && client.balanceCents === 0 && (
                            <StatusBadgeSettled />
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs md:text-sm text-gray-500 mt-1">
                          <span className="flex items-center gap-1">
                            <IconPhone className="w-3.5 h-3.5 text-gray-400" />
                            <span>{client.phone}</span>
                          </span>
                          <span>Limite: {formatBRL(client.credit_limit_cents)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                      <div className="text-right">
                        <p className="text-xs md:text-sm text-gray-500 font-medium">Saldo Devedor</p>
                        <p className={`text-lg font-bold font-mono tabular-nums ${client.balanceCents > 0 ? 'text-[var(--ink-blue)]' : 'text-gray-600'}`}>
                          {formatBRL(client.balanceCents)}
                        </p>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-[var(--ink-blue)] group-hover:text-white transition-colors shrink-0">
                        <IconArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
