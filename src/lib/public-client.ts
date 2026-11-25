import db from './db';
import { getClientWithStats } from './ledger';

export async function getClientByToken(token: string) {
  if (!token || typeof token !== 'string') return null;
  const { rows } = await db.execute({ sql: 'SELECT id FROM clients WHERE public_token = ?', args: [token.trim()] });
  if (!rows[0]) return null;
  return getClientWithStats(Number((rows[0] as unknown as { id: number }).id));
}
