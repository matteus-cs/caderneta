'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { 
  createClient as dbCreateClient, 
  updateClient as dbUpdateClient, 
  addPurchase as dbAddPurchase, 
  addPayment as dbAddPayment,
  deleteClientIfSettled as dbDeleteClientIfSettled,
} from '@/lib/ledger';
import { validatePhone } from '@/lib/phone';
import { requireAdmin } from '@/lib/auth';

export async function createClientAction(formData: FormData) {
  await requireAdmin();
  const name = formData.get('name') as string;
  const rawPhone = (formData.get('phone') as string) || '';
  const address = (formData.get('address') as string) || '';
  const creditLimitCents = parseInt(formData.get('creditLimitCents') as string, 10);

  if (!name.trim() || isNaN(creditLimitCents)) {
    throw new Error('Campos obrigatórios faltando');
  }

  const phone = validatePhone(rawPhone);

  await dbCreateClient(name, phone, creditLimitCents, address || null);
  revalidatePath('/');
  redirect('/');
}

export async function updateClientAction(clientId: number, formData: FormData) {
  await requireAdmin();
  const name = formData.get('name') as string;
  const rawPhone = (formData.get('phone') as string) || '';
  const address = (formData.get('address') as string) || '';
  const creditLimitCents = parseInt(formData.get('creditLimitCents') as string, 10);

  if (!name.trim() || isNaN(creditLimitCents)) {
    throw new Error('Campos obrigatórios faltando');
  }

  const phone = validatePhone(rawPhone);

  await dbUpdateClient(clientId, name, phone, creditLimitCents, address || null);
  revalidatePath('/');
  revalidatePath(`/clientes/${clientId}`);
}

export async function addPurchaseAction(clientId: number, formData: FormData) {
  await requireAdmin();
  const description = formData.get('description') as string;
  const amountCents = parseInt(formData.get('amountCents') as string, 10);
  const limitOverride = formData.get('limitOverride') === 'true';
  const purchasedOn = formData.get('purchasedOn') as string || undefined;

  if (!amountCents || amountCents <= 0) {
    throw new Error('Valor deve ser maior que zero');
  }

  await dbAddPurchase({
    clientId,
    description: description.trim() || 'Compra',
    amountCents,
    limitOverride,
    purchasedOn,
  });

  revalidatePath('/');
  revalidatePath(`/clientes/${clientId}`);
}

export async function addPaymentAction(clientId: number, formData: FormData) {
  await requireAdmin();
  const amountCents = parseInt(formData.get('amountCents') as string, 10);
  const paidOn = formData.get('paidOn') as string || undefined;

  if (!amountCents || amountCents <= 0) {
    throw new Error('Valor deve ser maior que zero');
  }

  await dbAddPayment({
    clientId,
    amountCents,
    paidOn,
  });

  revalidatePath('/');
  revalidatePath(`/clientes/${clientId}`);
}

export type DeleteClientActionResult = { error: string } | null;

export async function deleteClientAction(
  _previousState: DeleteClientActionResult,
  formData: FormData,
): Promise<DeleteClientActionResult> {
  await requireAdmin();
  const rawClientId = formData.get('clientId');
  const clientId = typeof rawClientId === 'string' ? Number(rawClientId) : NaN;
  if (!Number.isSafeInteger(clientId) || clientId <= 0) {
    return { error: 'Cliente inválido.' };
  }

  try {
    await dbDeleteClientIfSettled(clientId);
  } catch (error) {
    if (error instanceof Error && (error.message === 'Cliente não encontrado' || error.message.startsWith('Não é possível excluir um cliente com saldo devedor'))) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath('/');
  redirect('/');
}
