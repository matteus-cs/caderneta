import { createClient } from '@libsql/client';
import fs from 'node:fs/promises';
import path from 'node:path';

const isTest = process.env.NODE_ENV === 'test';
const isLocal = process.env.NODE_ENV === 'development' || isTest;
const localUrl = process.env.LOCAL_DATABASE_URL || 'file:data/caderneta.db';

function createDatabaseClient() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (url && authToken) return createClient({ url, authToken });
  if (url || authToken) {
    throw new Error('Configure TURSO_DATABASE_URL e TURSO_AUTH_TOKEN juntos.');
  }
  if (!isLocal) {
    throw new Error('Configure TURSO_DATABASE_URL e TURSO_AUTH_TOKEN para usar o banco em produção.');
  }

  const testWorker = process.env.VITEST_POOL_ID || 'worker';
  return createClient({ url: isTest ? `file:/tmp/cadernate-tests-${testWorker}.db` : localUrl });
}

const db = createDatabaseClient();

if (typeof window !== 'undefined') {
  throw new Error('The database client can only be used by server-side code.');
}

const testDatabaseReady = isTest
  ? (async () => {
  const schemaPath = path.join(process.cwd(), 'src/lib/schema.sql');
  const schema = await fs.readFile(schemaPath, 'utf-8');
  await db.batch(schema.split(';').map((statement) => statement.trim()).filter(Boolean), 'write');
  })()
  : Promise.resolve();

export default db;

export async function initializeSchema(database = db): Promise<void> {
  const schemaPath = path.join(process.cwd(), 'src/lib/schema.sql');
  const schema = await fs.readFile(schemaPath, 'utf-8');
  const statements = schema
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

  await database.batch(statements, 'write');
}

export async function migrateClients(database = db): Promise<void> {
  const { rows } = await database.execute('PRAGMA table_info(clients)');
  if (rows.length === 0) return;

  const columns = rows as unknown as Array<{ name: string; notnull: number }>;
  const hasAddress = columns.some((column) => column.name === 'address');
  const phoneColumn = columns.find((column) => column.name === 'phone');
  const rebuild = phoneColumn?.notnull === 1;
  if (rebuild) {
    throw new Error('Legacy clients.phone is NOT NULL. Export and migrate this database with a reviewed migration before deployment.');
  }
  const tx = await database.transaction('write');
  try {
    if (!hasAddress) await tx.execute('ALTER TABLE clients ADD COLUMN address TEXT');
    await tx.execute('CREATE INDEX IF NOT EXISTS idx_purchases_client_id_purchased_on ON purchases(client_id, purchased_on)');
    await tx.execute('CREATE INDEX IF NOT EXISTS idx_purchases_client_id_due_on ON purchases(client_id, due_on)');
    await tx.execute('CREATE INDEX IF NOT EXISTS idx_payments_client_id_paid_on ON payments(client_id, paid_on)');
    await tx.execute('CREATE INDEX IF NOT EXISTS idx_payment_allocations_purchase_id ON payment_allocations(purchase_id)');
    const violations = await tx.execute('PRAGMA foreign_key_check');
    if (violations.rows.length) throw new Error(`Client migration left ${violations.rows.length} foreign key violation(s)`);
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  } finally {
    tx.close();
  }
}

export async function initializeDatabase(database = db): Promise<void> {
  await testDatabaseReady;
  await initializeSchema(database);
  await migrateClients(database);
}

export async function getTestDb() {
  return db;
}

export async function resetTestDatabase(): Promise<void> {
  await db.batch([
    'DELETE FROM payment_allocations',
    'DELETE FROM payments',
    'DELETE FROM purchases',
    'DELETE FROM clients',
    'DELETE FROM admins',
  ], 'write');
}
