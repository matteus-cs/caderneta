import db from './db';
import { getToday, getDueDate, getOverdueDays } from './dates';

export interface AddPurchaseParams { clientId: number; description: string; amountCents: number; limitOverride?: boolean; purchasedOn?: string }
export interface AddPaymentParams { clientId: number; amountCents: number; paidOn?: string }

function normalizeString(str: string): string {
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function record<T>(row: unknown): T | null {
  return row ? JSON.parse(JSON.stringify(row)) as T : null;
}

export async function createClient(name: string, phone: string | null | undefined, creditLimitCents: number, address?: string | null) {
  return db.execute({
    sql: 'INSERT INTO clients (name, phone, address, credit_limit_cents, public_token) VALUES (?, ?, ?, ?, lower(hex(randomblob(16))))',
    args: [name, phone || null, address || null, creditLimitCents],
  });
}

export async function updateClient(id: number, name: string, phone: string | null | undefined, creditLimitCents: number, address?: string | null) {
  return db.execute({
    sql: 'UPDATE clients SET name = ?, phone = ?, address = ?, credit_limit_cents = ? WHERE id = ?',
    args: [name, phone || null, address || null, creditLimitCents, id],
  });
}

interface ClientRecord {
  id: number; name: string; phone: string | null; address: string | null;
  credit_limit_cents: number; public_token: string; created_at: string;
}

export interface PurchaseRecord {
  id: number; client_id: number; description: string; amount_cents: number;
  purchased_on: string; due_on: string; limit_override: number; created_at: string; allocated_cents: number;
}

export interface ClientWithStats extends ClientRecord {
  balanceCents: number; overdueCents: number; isAboveLimit: boolean; isOverdue: boolean;
  daysOverdue: number; oldestUnpaidPurchasedOn: string | null; purchases: PurchaseRecord[];
}

export async function getClient(id: number): Promise<ClientRecord | null> {
  const { rows } = await db.execute({ sql: 'SELECT * FROM clients WHERE id = ?', args: [id] });
  return record<ClientRecord>(rows[0]);
}

export async function getClientWithStats(clientId: number): Promise<ClientWithStats | null> {
  const client = await getClient(clientId);
  if (!client) return null;

  const today = getToday();
  const { rows } = await db.execute({
    sql: `SELECT p.*, COALESCE(SUM(pa.amount_cents), 0) AS allocated_cents
      FROM purchases p LEFT JOIN payment_allocations pa ON p.id = pa.purchase_id
      WHERE p.client_id = ? GROUP BY p.id ORDER BY p.purchased_on ASC, p.created_at ASC, p.id ASC`,
    args: [clientId],
  });
  const purchases = JSON.parse(JSON.stringify(rows)) as unknown as PurchaseRecord[];

  let balanceCents = 0;
  let overdueCents = 0;
  let oldestUnpaidPurchasedOn: string | null = null;
  let oldestOverdueDueOn: string | null = null;
  for (const purchase of purchases) {
    const remaining = purchase.amount_cents - purchase.allocated_cents;
    if (remaining <= 0) continue;
    balanceCents += remaining;
    oldestUnpaidPurchasedOn ??= purchase.purchased_on;
    if (purchase.due_on < today) {
      overdueCents += remaining;
      if (!oldestOverdueDueOn || purchase.due_on < oldestOverdueDueOn) oldestOverdueDueOn = purchase.due_on;
    }
  }

  return {
    ...client,
    balanceCents,
    overdueCents,
    isAboveLimit: balanceCents > client.credit_limit_cents,
    isOverdue: overdueCents > 0,
    daysOverdue: oldestOverdueDueOn ? getOverdueDays(oldestOverdueDueOn, today) : 0,
    oldestUnpaidPurchasedOn,
    purchases,
  };
}

export async function deleteClientIfSettled(clientId: number): Promise<void> {
  const tx = await db.transaction('write');
  try {
    const { rows: clients } = await tx.execute({ sql: 'SELECT id FROM clients WHERE id = ?', args: [clientId] });
    if (!clients[0]) throw new Error('Cliente não encontrado');

    const { rows: purchases } = await tx.execute({
      sql: `SELECT p.amount_cents, COALESCE(SUM(pa.amount_cents), 0) AS allocated_cents
        FROM purchases p LEFT JOIN payment_allocations pa ON p.id = pa.purchase_id
        WHERE p.client_id = ? GROUP BY p.id`,
      args: [clientId],
    });
    const balanceCents = (purchases as unknown as Array<{ amount_cents: number; allocated_cents: number }>)
      .reduce((balance, purchase) => balance + Number(purchase.amount_cents) - Number(purchase.allocated_cents), 0);
    if (balanceCents > 0) throw new Error('Não é possível excluir um cliente com saldo devedor. Quite a dívida antes de excluir.');

    await tx.execute({ sql: 'DELETE FROM clients WHERE id = ?', args: [clientId] });
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}

export async function addPurchase(params: AddPurchaseParams) {
  const { clientId, description, amountCents, limitOverride = false, purchasedOn } = params;
  if (!amountCents || amountCents <= 0) throw new Error('Valor deve ser maior que zero');
  const finalDescription = description?.trim() || 'Compra';
  const tx = await db.transaction('write');
  try {
    const { rows: clients } = await tx.execute({ sql: 'SELECT credit_limit_cents FROM clients WHERE id = ?', args: [clientId] });
    const client = clients[0] as unknown as { credit_limit_cents: number } | undefined;
    if (!client) throw new Error('Cliente não encontrado');

    const { rows: purchases } = await tx.execute({ sql: 'SELECT COALESCE(SUM(amount_cents), 0) AS total FROM purchases WHERE client_id = ?', args: [clientId] });
    const { rows: payments } = await tx.execute({ sql: 'SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payments WHERE client_id = ?', args: [clientId] });
    const currentBalance = Number((purchases[0] as unknown as { total: number }).total) - Number((payments[0] as unknown as { total: number }).total);
    if (currentBalance + amountCents > Number(client.credit_limit_cents) && !limitOverride) throw new Error('Limite de crédito excedido');

    const pDate = purchasedOn || getToday();
    const { lastInsertRowid } = await tx.execute({
      sql: 'INSERT INTO purchases (client_id, description, amount_cents, purchased_on, due_on, limit_override) VALUES (?, ?, ?, ?, ?, ?)',
      args: [clientId, finalDescription, amountCents, pDate, getDueDate(pDate), limitOverride ? 1 : 0],
    });
    const { rows } = await tx.execute({ sql: 'SELECT * FROM purchases WHERE id = ?', args: [Number(lastInsertRowid)] });
    await tx.commit();
    return record(rows[0]);
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}

export async function addPayment(params: AddPaymentParams) {
  const { clientId, amountCents, paidOn } = params;
  if (!amountCents || amountCents <= 0) throw new Error('Valor deve ser maior que zero');
  const tx = await db.transaction('write');
  try {
    const { rows: clients } = await tx.execute({ sql: 'SELECT id FROM clients WHERE id = ?', args: [clientId] });
    if (!clients[0]) throw new Error('Cliente não encontrado');
    const { rows: purchases } = await tx.execute({ sql: 'SELECT COALESCE(SUM(amount_cents), 0) AS total FROM purchases WHERE client_id = ?', args: [clientId] });
    const { rows: payments } = await tx.execute({ sql: 'SELECT COALESCE(SUM(amount_cents), 0) AS total FROM payments WHERE client_id = ?', args: [clientId] });
    const currentBalance = Number((purchases[0] as unknown as { total: number }).total) - Number((payments[0] as unknown as { total: number }).total);
    if (amountCents > currentBalance) throw new Error('Valor do pagamento excede o saldo devedor');

    const paymentResult = await tx.execute({ sql: 'INSERT INTO payments (client_id, amount_cents, paid_on) VALUES (?, ?, ?)', args: [clientId, amountCents, paidOn || getToday()] });
    const paymentId = Number(paymentResult.lastInsertRowid);
    const { rows: openPurchases } = await tx.execute({
      sql: `SELECT p.id, p.amount_cents, COALESCE(SUM(pa.amount_cents), 0) AS total_allocated
        FROM purchases p LEFT JOIN payment_allocations pa ON p.id = pa.purchase_id
        WHERE p.client_id = ? GROUP BY p.id HAVING p.amount_cents > total_allocated
        ORDER BY p.purchased_on ASC, p.created_at ASC, p.id ASC`,
      args: [clientId],
    });
    let remainingPayment = amountCents;
    for (const purchase of openPurchases as unknown as Array<{ id: number; amount_cents: number; total_allocated: number }>) {
      if (remainingPayment <= 0) break;
      const allocation = Math.min(remainingPayment, Number(purchase.amount_cents) - Number(purchase.total_allocated));
      await tx.execute({ sql: 'INSERT INTO payment_allocations (payment_id, purchase_id, amount_cents) VALUES (?, ?, ?)', args: [paymentId, purchase.id, allocation] });
      remainingPayment -= allocation;
    }
    const { rows } = await tx.execute({ sql: 'SELECT * FROM payments WHERE id = ?', args: [paymentId] });
    await tx.commit();
    return record(rows[0]);
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}

export async function getDashboardStats() {
  const { rows } = await db.execute('SELECT id FROM clients');
  let totalDebtCents = 0;
  let totalOverdueCents = 0;
  let overdueClientsCount = 0;
  for (const client of rows as unknown as Array<{ id: number }>) {
    const stats = await getClientWithStats(client.id);
    if (!stats) continue;
    totalDebtCents += stats.balanceCents;
    if (stats.overdueCents > 0) { totalOverdueCents += stats.overdueCents; overdueClientsCount += 1; }
  }
  return { totalDebtCents, totalOverdueCents, overdueClientsCount };
}

export async function listClients(search?: string) {
  const { rows } = await db.execute('SELECT id FROM clients');
  const clientStats = (await Promise.all((rows as unknown as Array<{ id: number }>).map((client) => getClientWithStats(client.id))))
    .filter((client): client is ClientWithStats => client !== null);
  let filtered = clientStats;
  if (search?.trim()) {
    const query = normalizeString(search.trim());
    filtered = clientStats.filter((client) => normalizeString(client.name).includes(query) || normalizeString(client.phone || '').includes(query));
  }
  return filtered.sort((a, b) => {
    const aHasDebt = a.balanceCents > 0;
    const bHasDebt = b.balanceCents > 0;
    if (aHasDebt !== bHasDebt) return aHasDebt ? -1 : 1;
    if (aHasDebt && bHasDebt && a.oldestUnpaidPurchasedOn && b.oldestUnpaidPurchasedOn && a.oldestUnpaidPurchasedOn !== b.oldestUnpaidPurchasedOn) {
      return a.oldestUnpaidPurchasedOn.localeCompare(b.oldestUnpaidPurchasedOn);
    }
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}
