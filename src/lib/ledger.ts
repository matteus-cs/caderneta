import db from './db';
import { getToday, getDueDate } from './dates';

export interface AddPurchaseParams {
  clientId: number;
  description: string;
  amountCents: number;
  limitOverride?: boolean;
  purchasedOn?: string;
}

export interface AddPaymentParams {
  clientId: number;
  amountCents: number;
  paidOn?: string;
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

export function addPayment(params: AddPaymentParams) {
  const { clientId, amountCents, paidOn } = params;

  if (!amountCents || amountCents <= 0) {
    throw new Error('Valor deve ser maior que zero');
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(clientId);

    if (!client) {
      throw new Error('Cliente não encontrado');
    }

    const purchasesRow = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM purchases WHERE client_id = ?').get(clientId) as { total: number };
    const paymentsRow = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payments WHERE client_id = ?').get(clientId) as { total: number };

    const currentBalance = purchasesRow.total - paymentsRow.total;

    if (amountCents > currentBalance) {
      throw new Error('Valor do pagamento excede o saldo devedor');
    }

    const pDate = paidOn || getToday();

    const paymentResult = db.prepare(
      'INSERT INTO payments (client_id, amount_cents, paid_on) VALUES (?, ?, ?)'
    ).run(clientId, amountCents, pDate);

    const paymentId = Number(paymentResult.lastInsertRowid);

    const openPurchases = db.prepare(`
      SELECT 
        p.id,
        p.amount_cents,
        COALESCE(SUM(pa.amount_cents), 0) AS total_allocated
      FROM purchases p
      LEFT JOIN payment_allocations pa ON p.id = pa.purchase_id
      WHERE p.client_id = ?
      GROUP BY p.id
      HAVING p.amount_cents > total_allocated
      ORDER BY p.purchased_on ASC, p.created_at ASC, p.id ASC
    `).all(clientId) as Array<{
      id: number;
      amount_cents: number;
      total_allocated: number;
    }>;

    let remainingPayment = amountCents;

    for (const pur of openPurchases) {
      if (remainingPayment <= 0) break;
      const remainingPurchase = pur.amount_cents - pur.total_allocated;
      const allocAmount = Math.min(remainingPayment, remainingPurchase);

      db.prepare(
        'INSERT INTO payment_allocations (payment_id, purchase_id, amount_cents) VALUES (?, ?, ?)'
      ).run(paymentId, pur.id, allocAmount);

      remainingPayment -= allocAmount;
    }

    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
    db.exec('COMMIT');

    return payment as {
      id: number;
      client_id: number;
      amount_cents: number;
      paid_on: string;
      created_at: string;
    };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
