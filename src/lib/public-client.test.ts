import { expect, test, describe, beforeEach } from 'vitest';
import db from './db';
import { createClient, addPurchase } from './ledger';
import { getClientByToken } from './public-client';

describe('getClientByToken', () => {
  beforeEach(() => {
    db.exec('DELETE FROM payment_allocations');
    db.exec('DELETE FROM payments');
    db.exec('DELETE FROM purchases');
    db.exec('DELETE FROM clients');
  });

  test('returns client with stats for valid public token', () => {
    createClient('João Silva', '11999998888', 10000);
    const client = db.prepare('SELECT * FROM clients WHERE phone = ?').get('11999998888') as { id: number; public_token: string };

    const result = getClientByToken(client.public_token);

    expect(result).not.toBeNull();
    expect(result?.id).toBe(client.id);
    expect(result?.name).toBe('João Silva');
    expect(result?.phone).toBe('11999998888');
    expect(result?.credit_limit_cents).toBe(10000);
    expect(result?.balanceCents).toBe(0);
    expect(result?.overdueCents).toBe(0);
    expect(Object.keys(result ?? {})).not.toContain('overdueCount'); // getClientWithStats returns isOverdue, not overdueCount
  });

  test('returns client with purchases and balance', () => {
    createClient('Maria Souza', '11888888888', 20000);
    const client = db.prepare('SELECT * FROM clients WHERE phone = ?').get('11888888888') as { id: number; public_token: string };

    addPurchase({ clientId: client.id, description: 'Arroz', amountCents: 5000 });
    addPurchase({ clientId: client.id, description: 'Feijão', amountCents: 3000 });

    const result = getClientByToken(client.public_token);

    expect(result).not.toBeNull();
    expect(result?.balanceCents).toBe(8000);
    expect(result?.purchases).toHaveLength(2);
  });

  test('returns null for invalid token', () => {
    const result = getClientByToken('invalid-token-123');
    expect(result).toBeNull();
  });

  test('returns null for empty string token', () => {
    const result = getClientByToken('');
    expect(result).toBeNull();
  });

  test('returns null for whitespace-only token', () => {
    const result = getClientByToken('   ');
    expect(result).toBeNull();
  });

  test('returns null for null token', () => {
    const result = getClientByToken(null as unknown as string);
    expect(result).toBeNull();
  });

  test('returns null for undefined token', () => {
    const result = getClientByToken(undefined as unknown as string);
    expect(result).toBeNull();
  });

  test('trims whitespace from token before lookup', () => {
    createClient('Test User', '11777777777', 5000);
    const client = db.prepare('SELECT * FROM clients WHERE phone = ?').get('11777777777') as { id: number; public_token: string };

    const result = getClientByToken(`  ${client.public_token}  `);

    expect(result).not.toBeNull();
    expect(result?.id).toBe(client.id);
  });
});