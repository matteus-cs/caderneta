'use client';

import React, { useState } from 'react';
import { CentsInput } from './cents-input';
import { IconEdit, IconX } from './icons';

interface EditClientModalProps {
  client: {
    id: number;
    name: string;
    phone: string;
    credit_limit_cents: number;
  };
  action: (clientId: number, formData: FormData) => Promise<void>;
}

export function EditClientModal({ client, action }: EditClientModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(client.name);
  const [phone, setPhone] = useState(client.phone);
  const [creditLimitCents, setCreditLimitCents] = useState(client.credit_limit_cents);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || creditLimitCents < 0) {
      setError('Preencha todos os campos corretamente.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('phone', phone);
      formData.append('creditLimitCents', creditLimitCents.toString());

      await action(client.id, formData);
      setIsOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar cliente');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md border border-[var(--ink-border)] bg-white text-[var(--ink)] hover:bg-[var(--notebook-line)] transition-colors cursor-pointer"
      >
        <IconEdit className="w-4 h-4" />
        <span>Editar Cliente</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[var(--notebook-line)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--notebook-line)] pb-3">
              <h3 className="font-bold text-[var(--ink-blue)] text-lg">Editar Cliente</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Telefone / WhatsApp</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Limite de Crédito (R$)</label>
                <CentsInput
                  value={creditLimitCents}
                  onChange={setCreditLimitCents}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--notebook-line)]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-[var(--ink-blue)] text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
