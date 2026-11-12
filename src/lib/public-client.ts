import db from './db';
import { getClientWithStats } from './ledger';

export function getClientByToken(token: string) {
  if (!token || typeof token !== 'string') return null;
  const client = db.prepare('SELECT id FROM clients WHERE public_token = ?').get(token.trim()) as { id: number } | undefined;
  if (!client) return null;
  return getClientWithStats(client.id);
}
