'use client';

import React, { useState } from 'react';
import { CentsInput } from './cents-input';

interface NewClientFormProps {
  action: (formData: FormData) => Promise<void>;
}

export function NewClientForm({ action }: NewClientFormProps) {
  const [creditLimitCents, setCreditLimitCents] = useState(0);

  return (
    <form action={action} className="bg-white rounded-xl border border-[var(--notebook-line)] p-5 shadow-xs space-y-4">
      <input type="hidden" name="creditLimitCents" value={creditLimitCents} />

      <div>
        <label htmlFor="name" className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          placeholder="Ex: Maria Souza"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Telefone / WhatsApp <span className="text-gray-400">(opcional)</span></label>
        <input
          id="phone"
          name="phone"
          type="tel"
          placeholder="11999998888"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
        />
      </div>

      <div>
        <label htmlFor="address" className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Endereço <span className="text-gray-400">(opcional)</span></label>
        <textarea
          id="address"
          name="address"
          rows={2}
          placeholder="Rua, número, bairro, cidade..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] resize-none"
        />
      </div>

      <div>
        <label htmlFor="creditLimitCents" className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Limite de Crédito (R$)</label>
        <CentsInput
          id="creditLimitCents"
          value={creditLimitCents}
          onChange={setCreditLimitCents}
          required
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
        />
      </div>

      <div className="flex justify-end pt-4 border-t border-[var(--notebook-line)]">
        <button
          type="submit"
          className="px-4 py-2.5 min-h-[44px] bg-[var(--ink-blue)] text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors shadow-sm"
        >
          Cadastrar Cliente
        </button>
      </div>
    </form>
  );
}