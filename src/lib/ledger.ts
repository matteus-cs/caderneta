import db from './db';
import { getToday, getDueDate, getOverdueDays } from './dates';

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

function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function createClient(name: string, phone: string | null | undefined, creditLimitCents: number, address?: string | null) {
  const insert = db.prepare(
    'INSERT INTO clients (name, phone, address, credit_limit_cents, public_token) VALUES (?, ?, ?, ?, lower(hex(randomblob(16))))'
  );
  return insert.run(name, phone || null, address || null, creditLimitCents);
}

export function updateClient(id: number, name: string, phone: string | null | undefined, creditLimitCents: number, address?: string | null) {
  const update = db.prepare(
    'UPDATE clients SET name = ?, phone = ?, address = ?, credit_limit_cents = ? WHERE id = ?'
  );
  return update.run(name, phone || null, address || null, creditLimitCents, id);
}

interface ClientRecord {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  credit_limit_cents: number;
  public_token: string;
  created_at: string;
}

export interface PurchaseRecord {
  id: number;
  client_id: number;
  description: string;
  amount_cents: number;
  purchased_on: string;
  due_on: string;
  limit_override: number;
  created_at: string;
  allocated_cents: number;
}

export interface ClientWithStats extends ClientRecord {
  balanceCents: number;
  overdueCents: number;
  isAboveLimit: boolean;
  isOverdue: boolean;
  daysOverdue: number;
  oldestUnpaidPurchasedOn: string | null;
  purchases: PurchaseRecord[];
}

export function getClient(id: number): ClientRecord | null {
  const row = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
  return row ? JSON.parse(JSON.stringify(row)) : null;
}

export function getClientWithStats(clientId: number): ClientWithStats | null {
  const client = getClient(clientId);
  if (!client) return null;

  const today = getToday();

  const purchases = db.prepare(`
    SELECT 
      p.*,
      COALESCE(SUM(pa.amount_cents), 0) AS allocated_cents
    FROM purchases p
    LEFT JOIN payment_allocations pa ON p.id = pa.purchase_id
    WHERE p.client_id = ?
    GROUP BY p.id
    ORDER BY p.purchased_on ASC, p.created_at ASC, p.id ASC
  `).all(clientId) as unknown as PurchaseRecord[];

  let balanceCents = 0;
  let overdueCents = 0;
  let oldestUnpaidPurchasedOn: string | null = null;
  let oldestOverdueDueOn: string | null = null;

  for (const p of purchases) {
    const remaining = p.amount_cents - p.allocated_cents;
    if (remaining > 0) {
      balanceCents += remaining;
      if (!oldestUnpaidPurchasedOn) {
        oldestUnpaidPurchasedOn = p.purchased_on;
      }
      if (p.due_on < today) {
        overdueCents += remaining;
        if (!oldestOverdueDueOn || p.due_on < oldestOverdueDueOn) {
          oldestOverdueDueOn = p.due_on;
        }
      }
    }
  }

  const clientRecord = client as { credit_limit_cents: number };
  const isAboveLimit = balanceCents > clientRecord.credit_limit_cents;
  const isOverdue = overdueCents > 0;
  const daysOverdue = oldestOverdueDueOn ? getOverdueDays(oldestOverdueDueOn, today) : 0;

  return JSON.parse(JSON.stringify({
    ...client,
    balanceCents,
    overdueCents,
    isAboveLimit,
    isOverdue,
    daysOverdue,
    oldestUnpaidPurchasedOn,
    purchases,
  })) as ClientWithStats;
}

export function addPurchase(params: AddPurchaseParams) {
  const { clientId, description, amountCents, limitOverride = false, purchasedOn } = params;

  if (!amountCents || amountCents <= 0) {
    throw new Error('Valor deve ser maior que zero');
  }

  const finalDescription = description?.trim() || 'Compra';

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
    ).run(clientId, finalDescription, amountCents, pDate, dDate, overrideVal);

    const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(result.lastInsertRowid);
    db.exec('COMMIT');

    return JSON.parse(JSON.stringify(purchase)) as {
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

    return JSON.parse(JSON.stringify(payment)) as {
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

export function getDashboardStats() {
  const clients = db.prepare('SELECT id FROM clients').all() as Array<{ id: number }>;
  let totalDebtCents = 0;
  let totalOverdueCents = 0;
  let overdueClientsCount = 0;

  for (const c of clients) {
    const stats = getClientWithStats(c.id);
    if (stats) {
      totalDebtCents += stats.balanceCents;
      if (stats.overdueCents > 0) {
        totalOverdueCents += stats.overdueCents;
        overdueClientsCount += 1;
      }
    }
  }

  return {
    totalDebtCents,
    totalOverdueCents,
    overdueClientsCount,
  };
}

export function listClients(search?: string) {
  const clients = db.prepare('SELECT id FROM clients').all() as Array<{ id: number }>;
  const clientStats = clients
    .map(c => getClientWithStats(c.id))
    .filter((c): c is ClientWithStats => c !== null);

  let filtered = clientStats;
  if (search && search.trim()) {
    const q = normalizeString(search.trim());
    filtered = clientStats.filter(c => {
      const normName = normalizeString(c.name);
      const normPhone = c.phone ? normalizeString(c.phone) : '';
      return normName.includes(q) || normPhone.includes(q);
    });
  }

  filtered.sort((a, b) => {
    const aHasDebt = a.balanceCents > 0;
    const bHasDebt = b.balanceCents > 0;

    if (aHasDebt && !bHasDebt) return -1;
    if (!aHasDebt && bHasDebt) return 1;

    if (aHasDebt && bHasDebt) {
      if (a.oldestUnpaidPurchasedOn && b.oldestUnpaidPurchasedOn) {
        if (a.oldestUnpaidPurchasedOn !== b.oldestUnpaidPurchasedOn) {
          return a.oldestUnpaidPurchasedOn.localeCompare(b.oldestUnpaidPurchasedOn);
        }
      }
    }

    return a.name.localeCompare(b.name, 'pt-BR');
  });

  return filtered;
}
