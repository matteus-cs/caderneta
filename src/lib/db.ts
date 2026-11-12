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

// Initialize schema if needed
const schema = fs.readFileSync(path.join(process.cwd(), 'src/lib/schema.sql'), 'utf-8');
db.exec(schema);

export default db;

export function getTestDb() {
  const testDb = new DatabaseSync(':memory:');
  testDb.exec('PRAGMA foreign_keys = ON;');
  const testSchema = fs.readFileSync(path.join(process.cwd(), 'src/lib/schema.sql'), 'utf-8');
  testDb.exec(testSchema);
  return testDb;
}
