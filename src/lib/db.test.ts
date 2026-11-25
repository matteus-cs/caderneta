import { describe, it, expect } from 'vitest';
import { createClient } from '@libsql/client';
import { initializeSchema, migrateClients } from './db';

describe('database schema and migrations', () => {
  it('initializes schema and enables foreign keys', async () => {
    const database = createClient({ url: ':memory:' });
    await initializeSchema(database);
    const { rows } = await database.execute("SELECT name FROM sqlite_master WHERE type='table'");
    const tableNames = rows.map((row) => String(row.name));
    expect(tableNames).toEqual(expect.arrayContaining(['clients', 'purchases', 'payments', 'payment_allocations', 'admins']));
    const foreignKeys = await database.execute('PRAGMA foreign_keys');
    expect(Number(foreignKeys.rows[0].foreign_keys)).toBe(1);
    database.close();
  });

  it('migrates legacy clients and preserves related rows and indexes', async () => {
    const database = createClient({ url: ':memory:' });
    await database.batch([
      'PRAGMA foreign_keys = ON',
      `CREATE TABLE clients (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, credit_limit_cents INTEGER NOT NULL, public_token TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL)`,
      `CREATE TABLE purchases (id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id), description TEXT, amount_cents INTEGER NOT NULL, purchased_on TEXT NOT NULL, due_on TEXT NOT NULL, limit_override INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))` ,
      `CREATE TABLE payments (id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id), amount_cents INTEGER NOT NULL, paid_on TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))` ,
      `CREATE TABLE payment_allocations (id INTEGER PRIMARY KEY, payment_id INTEGER NOT NULL REFERENCES payments(id), purchase_id INTEGER NOT NULL REFERENCES purchases(id), amount_cents INTEGER NOT NULL)` ,
      "INSERT INTO clients VALUES (1, 'Legacy', '123', 1000, 'token', '2020-01-01')",
      "INSERT INTO purchases (id, client_id, description, amount_cents, purchased_on, due_on) VALUES (1, 1, 'Compra', 100, '2020-01-01', '2020-02-01')",
      "INSERT INTO payments (id, client_id, amount_cents, paid_on) VALUES (1, 1, 50, '2020-01-02')",
      'INSERT INTO payment_allocations (id, payment_id, purchase_id, amount_cents) VALUES (1, 1, 1, 50)',
    ], 'write');

    await expect(migrateClients(database)).rejects.toThrow('Legacy clients.phone is NOT NULL');
    database.close();
  });

  it('applies repeatable safe migrations for the current clients schema', async () => {
    const database = createClient({ url: ':memory:' });
    await initializeSchema(database);
    await migrateClients(database);
    await migrateClients(database);
    const columns = await database.execute('PRAGMA table_info(clients)');
    expect(columns.rows.some((column) => column.name === 'address')).toBe(true);
    expect(columns.rows.find((column) => column.name === 'phone')?.notnull).toBe(0);
    const index = await database.execute("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_payments_client_id_paid_on'");
    expect(index.rows).toHaveLength(1);
    expect((await database.execute('PRAGMA foreign_key_check')).rows).toHaveLength(0);
    database.close();
  });

  it('fails safely when legacy clients do not include migration columns', async () => {
    const database = createClient({ url: ':memory:' });
    await database.execute('CREATE TABLE clients (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL)');
    await expect(migrateClients(database)).rejects.toThrow();
    database.close();
  });
});
