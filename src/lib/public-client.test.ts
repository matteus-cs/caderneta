import { expect, test, describe, beforeEach } from 'vitest';
import db, { resetTestDatabase } from './db';
import { createClient, addPurchase } from './ledger';
import { getClientByToken } from './public-client';

describe('getClientByToken', () => {
  beforeEach(resetTestDatabase);

  test('returns client with stats for valid public token', async () => {
    await createClient('João Silva', '11999998888', 10000);
    const { rows } = await db.execute({ sql: 'SELECT * FROM clients WHERE phone = ?', args: ['11999998888'] });
    const client = rows[0] as unknown as { id: number; public_token: string };
    const result = await getClientByToken(client.public_token);
    expect(result).not.toBeNull();
    expect(result?.id).toBe(client.id);
    expect(result?.name).toBe('João Silva');
    expect(result?.phone).toBe('11999998888');
    expect(result?.credit_limit_cents).toBe(10000);
    expect(result?.balanceCents).toBe(0);
    expect(result?.overdueCents).toBe(0);
    expect(Object.keys(result ?? {})).not.toContain('overdueCount');
  });

  test('returns client with purchases and balance', async () => {
    await createClient('Maria Souza', '11888888888', 20000);
    const { rows } = await db.execute({ sql: 'SELECT * FROM clients WHERE phone = ?', args: ['11888888888'] });
    const client = rows[0] as unknown as { id: number; public_token: string };
    await addPurchase({ clientId: client.id, description: 'Arroz', amountCents: 5000 });
    await addPurchase({ clientId: client.id, description: 'Feijão', amountCents: 3000 });
    const result = await getClientByToken(client.public_token);
    expect(result?.balanceCents).toBe(8000);
    expect(result?.purchases).toHaveLength(2);
  });

  test.each(['invalid-token-123', '', '   ', null, undefined])('returns null for invalid token %s', async (token) => {
    expect(await getClientByToken(token as string)).toBeNull();
  });

  test('trims whitespace from token before lookup', async () => {
    await createClient('Test User', '11777777777', 5000);
    const { rows } = await db.execute({ sql: 'SELECT * FROM clients WHERE phone = ?', args: ['11777777777'] });
    const client = rows[0] as unknown as { id: number; public_token: string };
    const result = await getClientByToken(`  ${client.public_token}  `);
    expect(result?.id).toBe(client.id);
  });
});
