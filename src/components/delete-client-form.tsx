'use client';

import { useActionState } from 'react';
import type { DeleteClientActionResult } from '@/actions/ledger';

interface DeleteClientFormProps {
  clientId: number;
  clientName: string;
  action: (
    previousState: DeleteClientActionResult,
    formData: FormData,
  ) => Promise<DeleteClientActionResult>;
}

export function DeleteClientForm({ clientId, clientName, action }: DeleteClientFormProps) {
  const [state, formAction, isPending] = useActionState(action, null);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(`Excluir o cliente ${clientName}? Esta ação não pode ser desfeita.`)) {
          event.preventDefault();
        }
      }}
      className="space-y-2"
    >
      <input type="hidden" name="clientId" value={clientId} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-11 items-center rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? 'Excluindo…' : 'Excluir cliente'}
      </button>
      {state?.error && (
        <p role="alert" className="max-w-sm text-sm text-red-700">
          {state.error}. Quite o saldo devedor antes de excluir este cliente.
        </p>
      )}
    </form>
  );
}
