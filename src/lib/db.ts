import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.NODE_ENV === 'test' ? ':memory:' : 'data/caderneta.db';

// Ensure data directory exists
if (process.env.NODE_ENV !== 'test') {
  if (!fs.existsSync('data')) {
    fs.mkdirSync('data');
  }
}

const db = new DatabaseSync(DB_PATH);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

// Initialize schema
const schema = fs.readFileSync(path.join(process.cwd(), 'src/lib/schema.sql'), 'utf-8');
db.exec(schema);

export function migrateClients(database: DatabaseSync): void {
  const columns = database.prepare('PRAGMA table_info(clients)').all() as Array<{ name: string; notnull: number }>;
  if (columns.length === 0) return;
  const hasAddress = columns.some((column) => column.name === 'address');
  const phoneColumn = columns.find((column) => column.name === 'phone');
  const rebuild = phoneColumn?.notnull === 1;

  // SQLite cannot change NOT NULL in place. Disable FK enforcement outside the
  // transaction while replacing the parent table, then validate all references.
  database.exec('PRAGMA foreign_keys = OFF');
  try {
    database.exec('BEGIN IMMEDIATE');
    if (!hasAddress) database.exec('ALTER TABLE clients ADD COLUMN address TEXT');
    if (rebuild) {
      database.exec(`
        CREATE TABLE clients_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          phone TEXT,
          address TEXT,
          credit_limit_cents INTEGER NOT NULL CHECK (credit_limit_cents >= 0),
          public_token TEXT NOT NULL UNIQUE,
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );
        INSERT INTO clients_new (id, name, phone, address, credit_limit_cents, public_token, created_at)
          SELECT id, name, phone, address, credit_limit_cents, public_token, created_at FROM clients;
        DROP TABLE clients;
        ALTER TABLE clients_new RENAME TO clients;
      `);
    }
    database.exec(`
      CREATE INDEX IF NOT EXISTS idx_purchases_client_id_purchased_on ON purchases(client_id, purchased_on);
      CREATE INDEX IF NOT EXISTS idx_purchases_client_id_due_on ON purchases(client_id, due_on);
      CREATE INDEX IF NOT EXISTS idx_payments_client_id_paid_on ON payments(client_id, paid_on);
      CREATE INDEX IF NOT EXISTS idx_payment_allocations_purchase_id ON payment_allocations(purchase_id);
    `);
    const violations = database.prepare('PRAGMA foreign_key_check').all();
    if (violations.length) throw new Error(`Client migration left ${violations.length} foreign key violation(s)`);
    database.exec('COMMIT');
  } catch (error) {
    try { database.exec('ROLLBACK'); } catch { /* transaction may not have started */ }
    throw error;
  } finally {
    database.exec('PRAGMA foreign_keys = ON');
  }
}

migrateClients(db);

export default db;

export function getTestDb() {
  const testDb = new DatabaseSync(':memory:');
  testDb.exec('PRAGMA foreign_keys = ON;');
  const testSchema = fs.readFileSync(path.join(process.cwd(), 'src/lib/schema.sql'), 'utf-8');
  testDb.exec(testSchema);
  return testDb;
}
