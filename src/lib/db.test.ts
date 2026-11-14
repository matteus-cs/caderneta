import { describe, it, expect } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { getTestDb, migrateClients } from './db';

describe('Task 3: Database Schema and Connection', () => {
  it('should initialize schema correctly', () => {
    const db = getTestDb();
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const tableNames = tables.map((t) => (t as { name: string }).name);
    
    expect(tableNames).toContain('clients');
    expect(tableNames).toContain('purchases');
    expect(tableNames).toContain('payments');
    expect(tableNames).toContain('payment_allocations');
    expect(tableNames).toContain('admins');
  });

  it('should have foreign key support', () => {
    const db = getTestDb();
    const result = db.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
    expect(result.foreign_keys).toBe(1);
  });

  it('migrates legacy clients transactionally and preserves related ledger rows and indexes', () => {
    const db = new DatabaseSync(':memory:');
    db.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE clients (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
        credit_limit_cents INTEGER NOT NULL, public_token TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL);
      CREATE TABLE purchases (id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id),
        description TEXT, amount_cents INTEGER NOT NULL, purchased_on TEXT NOT NULL, due_on TEXT NOT NULL,
        limit_override INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT 'now');
      CREATE TABLE payments (id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id),
        amount_cents INTEGER NOT NULL, paid_on TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT 'now');
      CREATE TABLE payment_allocations (id INTEGER PRIMARY KEY, payment_id INTEGER NOT NULL REFERENCES payments(id),
        purchase_id INTEGER NOT NULL REFERENCES purchases(id), amount_cents INTEGER NOT NULL);
      INSERT INTO clients VALUES (1, 'Cliente', '11999999999', 50000, 'token', 'now');
      INSERT INTO purchases (id, client_id, description, amount_cents, purchased_on, due_on) VALUES (1, 1, 'Compra', 1000, '2026-01-01', '2026-01-15');
      INSERT INTO payments (id, client_id, amount_cents, paid_on) VALUES (1, 1, 1000, '2026-01-02');
      INSERT INTO payment_allocations (id, payment_id, purchase_id, amount_cents) VALUES (1, 1, 1, 1000);
    `);

    migrateClients(db);

    const columns = db.prepare('PRAGMA table_info(clients)').all() as Array<{ name: string; notnull: number }>;
    expect(columns.find((column) => column.name === 'phone')?.notnull).toBe(0);
    expect(columns.some((column) => column.name === 'address')).toBe(true);
    expect(db.prepare('SELECT count(*) AS count FROM purchases').get()).toMatchObject({ count: 1 });
    expect(db.prepare('SELECT count(*) AS count FROM payments').get()).toMatchObject({ count: 1 });
    expect(db.prepare('SELECT count(*) AS count FROM payment_allocations').get()).toMatchObject({ count: 1 });
    expect(db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_payments_client_id_paid_on'").get()).toBeTruthy();
    expect(db.prepare('PRAGMA foreign_key_check').all()).toHaveLength(0);
    db.close();
  });

  it('propagates migration errors and rolls back partial changes', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE TABLE clients (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL)');
    expect(() => migrateClients(db)).toThrow();
    expect(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='clients_new'").get()).toBeUndefined();
    db.close();
  });
});
