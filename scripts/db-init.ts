import { initializeDatabase } from '../src/lib/db';

try {
  await initializeDatabase();
  console.log('Database schema initialized successfully.');
} catch (error) {
  console.error('Database schema initialization failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
