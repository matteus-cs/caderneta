import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { IconArrowLeft } from '@/components/icons';
import { NewClientForm } from '@/components/new-client-form';
import { createClientAction } from '@/actions/ledger';
import { getAdminFromSession } from '@/lib/auth';

export const metadata: Metadata = { title: 'Novo Cliente — Caderneta' };

export default async function NewClientPage() {
  if (!await getAdminFromSession()) redirect('/admin/login');
  return (
    <div className="min-h-screen pb-16">
      <header className="border-b-2 border-[var(--notebook-line)] bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink-blue)] hover:underline"
          >
            <IconArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </Link>
          <h1 className="text-lg font-bold text-[var(--ink-blue)]">Novo Cliente</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <p className="text-sm text-gray-600">
          Informe nome, telefone e limite de fiado. O limite pode ser ajustado depois.
        </p>
        <NewClientForm action={createClientAction} />
      </main>
    </div>
  );
}
