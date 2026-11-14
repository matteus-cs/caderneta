import { createClient } from '../src/lib/ledger';
import { createAdmin } from '../src/lib/auth';

console.log('Seeding data...');

try {
  // Create default admin if not exists
  const defaultAdminUsername = 'admin';
  const defaultAdminPassword = 'admin123';
  
  // We can't easily check if admin exists without importing db directly
  // For now, just try to create (will fail if exists)
  try {
    createAdmin(defaultAdminUsername, defaultAdminPassword);
    console.log('Default admin created successfully.');
  } catch {
    console.log('Default admin already exists or could not be created.');
  }

  // Seed clients - phone is now optional
  createClient('João Silva', '11999999999', 50000);
  createClient('Maria Souza', '11888888888', 100000);
  createClient('Carlos Santos', '', 25000); // client without phone
  console.log('Clients seeded successfully.');
} catch (e) {
  console.error('Failed to seed data:', e);
}