import { createClient } from '../src/lib/ledger';
import { createAdmin, getAdminByUsername } from '../src/lib/auth';
import { initializeDatabase } from '../src/lib/db';

async function seed() {
  console.log('Seeding data...');

  try {
    await initializeDatabase();

    const defaultAdminUsername = 'admin';
    const defaultAdminPassword = 'admin123';

    if (await getAdminByUsername(defaultAdminUsername)) {
      console.log('Default admin already exists.');
    } else {
      await createAdmin(defaultAdminUsername, defaultAdminPassword);
      console.log('Default admin created successfully.');
    }

    await createClient('João Silva', '11999999999', 50000);
    await createClient('Maria Souza', '11888888888', 100000);
    await createClient('Carlos Santos', '', 25000);
    console.log('Clients seeded successfully.');
  } catch (error) {
    console.error('Failed to seed data:', error);
    process.exitCode = 1;
  }
}

void seed();
