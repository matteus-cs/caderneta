import { expect, test, describe, beforeEach } from 'vitest';
import db from './db';
import { createClient, addPurchase, addPayment } from './ledger';

describe('addPurchase', () => {
  let clientId: number;

  beforeEach(() => {
    db.exec('DELETE FROM payment_allocations');
    db.exec('DELETE FROM payments');
    db.exec('DELETE FROM purchases');
    db.exec('DELETE FROM clients');

    createClient('João Silva', '11999998888', 10000); // R$ 100,00 limit
    const client = db.prepare('SELECT id FROM clients WHERE phone = ?').get('11999998888') as { id: number };
    clientId = client.id;
  });

  test('creates purchase within credit limit', () => {
    const purchase = addPurchase({
      clientId,
      description: 'Arroz e feijão',
      amountCents: 3000,
    });

    expect(purchase.id).toBeDefined();
    expect(purchase.client_id).toBe(clientId);
    expect(purchase.description).toBe('Arroz e feijão');
    expect(purchase.amount_cents).toBe(3000);
    expect(purchase.limit_override).toBe(0);
    expect(purchase.purchased_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(purchase.due_on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('blocks purchase when exceeding limit without override', () => {
    expect(() => {
      addPurchase({
        clientId,
        description: 'Compra grande',
        amountCents: 15000, // exceeds R$ 100,00 limit
      });
    }).toThrow('Limite de crédito excedido');
  });

  test('allows purchase exceeding limit with override', () => {
    const purchase = addPurchase({
      clientId,
      description: 'Compra grande autorizada',
      amountCents: 15000,
      limitOverride: true,
    });

    expect(purchase.id).toBeDefined();
    expect(purchase.amount_cents).toBe(15000);
    expect(purchase.limit_override).toBe(1);
  });

  test('calculates balance correctly with multiple purchases', () => {
    addPurchase({ clientId, description: 'Item 1', amountCents: 6000 });

    // 6000 + 5000 = 11000 > 10000 limit -> should block without override
    expect(() => {
      addPurchase({ clientId, description: 'Item 2', amountCents: 5000 });
    }).toThrow('Limite de crédito excedido');

    // 6000 + 4000 = 10000 == 10000 limit -> should allow exact limit
    const item2 = addPurchase({ clientId, description: 'Item 2 exact', amountCents: 4000 });
    expect(item2.id).toBeDefined();
  });

  test('validates description and amount', () => {
    expect(() => {
      addPurchase({ clientId, description: '', amountCents: 1000 });
    }).toThrow('Descrição é obrigatória');

    expect(() => {
      addPurchase({ clientId, description: 'Item', amountCents: 0 });
    }).toThrow('Valor deve ser maior que zero');

    expect(() => {
      addPurchase({ clientId, description: 'Item', amountCents: -500 });
    }).toThrow('Valor deve ser maior que zero');
  });

  test('throws when client does not exist', () => {
    expect(() => {
      addPurchase({ clientId: 999999, description: 'Item', amountCents: 1000 });
    }).toThrow('Cliente não encontrado');
  });
});

describe('addPayment', () => {
  let clientId: number;

  beforeEach(() => {
    db.exec('DELETE FROM payment_allocations');
    db.exec('DELETE FROM payments');
    db.exec('DELETE FROM purchases');
    db.exec('DELETE FROM clients');

    createClient('Maria Souza', '11888888888', 20000); // R$ 200,00 limit
    const client = db.prepare('SELECT id FROM clients WHERE phone = ?').get('11888888888') as { id: number };
    clientId = client.id;
  });

  test('registers payment and allocates FIFO across purchases', () => {
    const p1 = addPurchase({ clientId, description: 'Compra antiga', amountCents: 4000, purchasedOn: '2026-05-01' });
    const p2 = addPurchase({ clientId, description: 'Compra nova', amountCents: 6000, purchasedOn: '2026-05-10' });

    const payment = addPayment({
      clientId,
      amountCents: 5000,
      paidOn: '2026-05-15',
    });

    expect(payment.id).toBeDefined();
    expect(payment.amount_cents).toBe(5000);
    expect(payment.paid_on).toBe('2026-05-15');

    const allocations = db.prepare('SELECT * FROM payment_allocations WHERE payment_id = ? ORDER BY purchase_id').all(payment.id) as Array<{ purchase_id: number; amount_cents: number }>;
    
    expect(allocations).toHaveLength(2);
    expect(allocations[0].purchase_id).toBe(p1.id);
    expect(allocations[0].amount_cents).toBe(4000);
    expect(allocations[1].purchase_id).toBe(p2.id);
    expect(allocations[1].amount_cents).toBe(1000);
  });

  test('rejects payment exceeding total open balance', () => {
    addPurchase({ clientId, description: 'Compra 1', amountCents: 3000 });

    expect(() => {
      addPayment({
        clientId,
        amountCents: 5000,
      });
    }).toThrow('Valor do pagamento excede o saldo devedor');
  });

  test('validates payment amount and client existence', () => {
    expect(() => {
      addPayment({ clientId, amountCents: 0 });
    }).toThrow('Valor deve ser maior que zero');

    expect(() => {
      addPayment({ clientId, amountCents: -100 });
    }).toThrow('Valor deve ser maior que zero');

    expect(() => {
      addPayment({ clientId: 999999, amountCents: 1000 });
    }).toThrow('Cliente não encontrado');
  });
});
