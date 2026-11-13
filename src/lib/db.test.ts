import { describe, it, expect } from 'vitest';
import { getTestDb } from './db';

describe('Task 3: Database Schema and Connection', () => {
  it('should initialize schema correctly', () => {
    const db = getTestDb();
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const tableNames = tables.map((t) => (t as { name: string }).name);
    
    expect(tableNames).toContain('clients');
    expect(tableNames).toContain('purchases');
    expect(tableNames).toContain('payments');
    expect(tableNames).toContain('payment_allocations');
  });

  it('should have foreign key support', () => {
    const db = getTestDb();
    const result = db.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
    expect(result.foreign_keys).toBe(1);
  });
});
