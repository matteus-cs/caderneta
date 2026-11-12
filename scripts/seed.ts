import { createClient } from '../src/lib/ledger';

console.log('Seeding data...');

try {
  createClient('João Silva', '11999999999', 50000);
  createClient('Maria Souza', '11888888888', 100000);
  console.log('Clients seeded successfully.');
} catch (e) {
  console.error('Failed to seed data:', e);
}
