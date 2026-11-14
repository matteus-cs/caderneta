'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CentsInput } from './cents-input';
import { IconEdit, IconX } from './icons';

interface EditClientModalProps {
  client: {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    credit_limit_cents: number;
  };
  action: (clientId: number, formData: FormData) => Promise<void>;
}

export function EditClientModal({ client, action }: EditClientModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(client.name);
  const [phone, setPhone] = useState(client.phone || '');
  const [address, setAddress] = useState(client.address || '');
  const [creditLimitCents, setCreditLimitCents] = useState(client.credit_limit_cents);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);

  // Keep the page behind the modal still and move focus into the dialog.
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current?.focus();

    const currentButton = openButtonRef.current;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      currentButton?.focus();
    };
  }, [isOpen]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || creditLimitCents < 0) {
      setError('Preencha todos os campos corretamente.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('phone', phone);
      formData.append('address', address);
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
        ref={openButtonRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-md border border-[var(--ink-border)] bg-white text-[var(--ink)] hover:bg-[var(--notebook-line)] transition-colors cursor-pointer"
      >
        <IconEdit className="w-4 h-4" />
        <span>Editar Cliente</span>
      </button>

      {isOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-client-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
        >
          <div
            ref={modalRef}
            tabIndex={-1}
            className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] min-h-0 flex flex-col shadow-xl border border-[var(--notebook-line)] my-auto"
          >
            {/* Sticky/Fixed Header */}
            <div className="flex items-center justify-between border-b border-[var(--notebook-line)] px-6 py-4 shrink-0 bg-white rounded-t-2xl">
              <h3 id="edit-client-title" className="font-bold text-[var(--ink-blue)] text-lg">Editar Cliente</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-600 hover:text-gray-900 font-bold text-lg cursor-pointer"
                aria-label="Fechar"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 min-h-0 overflow-y-auto overscroll-contain space-y-4 flex-1">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs md:text-sm rounded-lg">
                  {error}
                </div>
              )}

              <form id="edit-client-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Telefone / WhatsApp <span className="text-gray-400">(opcional)</span></label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Endereço <span className="text-gray-400">(opcional)</span></label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1">Limite de Crédito (R$)</label>
                  <CentsInput
                    value={creditLimitCents}
                    onChange={setCreditLimitCents}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)]"
                  />
                </div>
              </form>
            </div>

            {/* Sticky/Fixed Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-[var(--notebook-line)] shrink-0 bg-white rounded-b-2xl">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2.5 min-h-[44px] border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="edit-client-form"
                disabled={isSubmitting}
                className="px-4 py-2.5 min-h-[44px] bg-[var(--ink-blue)] text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}