import db from './db';
import { getToday, getDueDate } from './dates';

export interface AddPurchaseParams {
  clientId: number;
  description: string;
  amountCents: number;
  limitOverride?: boolean;
  purchasedOn?: string;
}

export function createClient(name: string, phone: string, creditLimitCents: number) {
  const insert = db.prepare(
    'INSERT INTO clients (name, phone, credit_limit_cents, public_token) VALUES (?, ?, ?, lower(hex(randomblob(16))))'
  );
  return insert.run(name, phone, creditLimitCents);
}

export function updateClient(id: number, name: string, phone: string, creditLimitCents: number) {
  const update = db.prepare(
    'UPDATE clients SET name = ?, phone = ?, credit_limit_cents = ? WHERE id = ?'
  );
  return update.run(name, phone, creditLimitCents, id);
}

export function getClient(id: number) {
  return db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
}

export function addPurchase(params: AddPurchaseParams) {
  const { clientId, description, amountCents, limitOverride = false, purchasedOn } = params;

  if (!description || !description.trim()) {
    throw new Error('Descrição é obrigatória');
  }

  if (!amountCents || amountCents <= 0) {
    throw new Error('Valor deve ser maior que zero');
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const client = db.prepare('SELECT credit_limit_cents FROM clients WHERE id = ?').get(clientId) as { credit_limit_cents: number } | undefined;

    if (!client) {
      throw new Error('Cliente não encontrado');
    }

    const purchasesRow = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM purchases WHERE client_id = ?').get(clientId) as { total: number };
    const paymentsRow = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payments WHERE client_id = ?').get(clientId) as { total: number };

    const currentBalance = purchasesRow.total - paymentsRow.total;

    if (currentBalance + amountCents > client.credit_limit_cents && !limitOverride) {
      throw new Error('Limite de crédito excedido');
    }

    const pDate = purchasedOn || getToday();
    const dDate = getDueDate(pDate);
    const overrideVal = limitOverride ? 1 : 0;

    const result = db.prepare(
      'INSERT INTO purchases (client_id, description, amount_cents, purchased_on, due_on, limit_override) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(clientId, description.trim(), amountCents, pDate, dDate, overrideVal);

    const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(result.lastInsertRowid);
    db.exec('COMMIT');

    return purchase as {
      id: number;
      client_id: number;
      description: string;
      amount_cents: number;
      purchased_on: string;
      due_on: string;
      limit_override: number;
      created_at: string;
    };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
