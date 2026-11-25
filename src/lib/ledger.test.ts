import { expect, test, describe, beforeEach } from 'vitest';
import db, { resetTestDatabase } from './db';
import { createClient, addPurchase, addPayment, deleteClientIfSettled, getDashboardStats, listClients } from './ledger';

async function clientId(phone: string) {
  const { rows } = await db.execute({ sql: 'SELECT id FROM clients WHERE phone = ?', args: [phone] });
  return Number(rows[0].id);
}

describe('ledger operations', () => {
  let id: number;
  beforeEach(async () => { await resetTestDatabase(); await createClient('João Silva', '111', 10000); id = await clientId('111'); });

  test('creates purchases and enforces credit limits', async () => {
    const purchase = await addPurchase({ clientId: id, description: 'Arroz', amountCents: 6000 }) as Record<string, unknown>;
    expect(purchase.description).toBe('Arroz');
    await expect(addPurchase({ clientId: id, description: 'Feijão', amountCents: 5000 })).rejects.toThrow('Limite de crédito excedido');
    const override = await addPurchase({ clientId: id, description: '', amountCents: 5000, limitOverride: true }) as Record<string, unknown>;
    expect(override.description).toBe('Compra'); expect(override.limit_override).toBe(1);
  });

  test('rolls back invalid purchase and payment operations', async () => {
    await expect(addPurchase({ clientId: id, description: 'x', amountCents: 0 })).rejects.toThrow('Valor deve ser maior que zero');
    await expect(addPurchase({ clientId: 9999, description: 'x', amountCents: 100 })).rejects.toThrow('Cliente não encontrado');
    await expect(addPayment({ clientId: id, amountCents: 100 })).rejects.toThrow('Valor do pagamento excede o saldo devedor');
    await expect(addPayment({ clientId: 9999, amountCents: 100 })).rejects.toThrow('Cliente não encontrado');
  });

  test('deletes clients without purchases and cascades related records', async () => {
    await deleteClientIfSettled(id);
    expect(await db.execute({ sql: 'SELECT id FROM clients WHERE id = ?', args: [id] })).toMatchObject({ rows: [] });

    await createClient('Cliente quitado', '222', 10000);
    const settledId = await clientId('222');
    const purchase = await addPurchase({ clientId: settledId, description: 'Compra quitada', amountCents: 1000 }) as Record<string, unknown>;
    const payment = await addPayment({ clientId: settledId, amountCents: 1000 }) as Record<string, unknown>;
    await deleteClientIfSettled(settledId);

    for (const [table, column, value] of [
      ['clients', 'id', settledId], ['purchases', 'client_id', settledId], ['payments', 'client_id', settledId],
      ['payment_allocations', 'payment_id', payment.id], ['payment_allocations', 'purchase_id', purchase.id],
    ] as const) {
      const result = await db.execute({ sql: `SELECT * FROM ${table} WHERE ${column} = ?`, args: [value as number] });
      expect(result.rows).toHaveLength(0);
    }
  });

  test('rejects deletion with a remaining debt and for a missing client', async () => {
    await addPurchase({ clientId: id, description: 'Compra parcialmente paga', amountCents: 1000 });
    await addPayment({ clientId: id, amountCents: 400 });

    await expect(deleteClientIfSettled(id)).rejects.toThrow('saldo devedor');
    expect(await db.execute({ sql: 'SELECT id FROM clients WHERE id = ?', args: [id] })).toMatchObject({ rows: [{ id }] });
    expect(await db.execute({ sql: 'SELECT id FROM purchases WHERE client_id = ?', args: [id] })).toMatchObject({ rows: [{ id: expect.any(Number) }] });
    expect(await db.execute({ sql: 'SELECT id FROM payments WHERE client_id = ?', args: [id] })).toMatchObject({ rows: [{ id: expect.any(Number) }] });

    await expect(deleteClientIfSettled(9999)).rejects.toThrow('Cliente não encontrado');
  });

  test('allocates payments FIFO and calculates dashboard statistics', async () => {
    const old = await addPurchase({ clientId: id, description: 'Old', amountCents: 4000, purchasedOn: '2020-01-01' }) as Record<string, unknown>;
    await addPurchase({ clientId: id, description: 'New', amountCents: 6000, purchasedOn: '2020-01-10' });
    const payment = await addPayment({ clientId: id, amountCents: 5000 }) as Record<string, unknown>;
    const { rows } = await db.execute({ sql: 'SELECT purchase_id, amount_cents FROM payment_allocations WHERE payment_id = ? ORDER BY purchase_id', args: [payment.id as number] });
    expect(rows.map((row) => Number(row.purchase_id))).toEqual([Number(old.id), Number(old.id) + 1]);
    expect(rows.map((row) => Number(row.amount_cents))).toEqual([4000, 1000]);
    expect(await getDashboardStats()).toEqual({ totalDebtCents: 5000, totalOverdueCents: 5000, overdueClientsCount: 1 });
  });

  test('sorts clients by oldest debt and searches accents and phone', async () => {
    await createClient('José da Silva', '11988887777', 10000);
    await addPurchase({ clientId: id, description: 'Compra', amountCents: 500, purchasedOn: '2020-01-01' });
    expect((await listClients()).map((client) => client.name)[0]).toBe('João Silva');
    expect((await listClients('jose')).map((client) => client.name)).toEqual(['José da Silva']);
    expect((await listClients('8888')).map((client) => client.name)).toEqual(['José da Silva']);
  });
});
