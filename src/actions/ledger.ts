'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { 
  createClient as dbCreateClient, 
  updateClient as dbUpdateClient, 
  addPurchase as dbAddPurchase, 
  addPayment as dbAddPayment 
} from '@/lib/ledger';

export async function createClientAction(formData: FormData) {
  const name = formData.get('name') as string;
  const phone = formData.get('phone') as string;
  const creditLimitCents = parseInt(formData.get('creditLimitCents') as string, 10);

  if (!name || !phone || isNaN(creditLimitCents)) {
    throw new Error('Campos obrigatórios faltando');
  }

  dbCreateClient(name, phone, creditLimitCents);
  revalidatePath('/');
  redirect('/');
}

export async function updateClientAction(clientId: number, formData: FormData) {
  const name = formData.get('name') as string;
  const phone = formData.get('phone') as string;
  const creditLimitCents = parseInt(formData.get('creditLimitCents') as string, 10);

  if (!name || !phone || isNaN(creditLimitCents)) {
    throw new Error('Campos obrigatórios faltando');
  }

  dbUpdateClient(clientId, name, phone, creditLimitCents);
  revalidatePath('/');
  revalidatePath(`/clientes/${clientId}`);
}

export async function addPurchaseAction(clientId: number, formData: FormData) {
  const description = formData.get('description') as string;
  const amountCents = parseInt(formData.get('amountCents') as string, 10);
  const limitOverride = formData.get('limitOverride') === 'true';
  const purchasedOn = formData.get('purchasedOn') as string || undefined;

  dbAddPurchase({
    clientId,
    description,
    amountCents,
    limitOverride,
    purchasedOn,
  });

  revalidatePath('/');
  revalidatePath(`/clientes/${clientId}`);
}

export async function addPaymentAction(clientId: number, formData: FormData) {
  const amountCents = parseInt(formData.get('amountCents') as string, 10);
  const paidOn = formData.get('paidOn') as string || undefined;

  dbAddPayment({
    clientId,
    amountCents,
    paidOn,
  });

  revalidatePath('/');
  revalidatePath(`/clientes/${clientId}`);
}
