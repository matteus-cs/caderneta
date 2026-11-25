import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { cookies } from 'next/headers';
import db from './db';

const SESSION_COOKIE_NAME = 'caderneta_admin_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV !== 'test') throw new Error('SESSION_SECRET must be configured to use administrator sessions');
  return secret || 'test-session-secret';
}

function signSession(adminId: number, sessionToken: string): string {
  return createHmac('sha256', sessionSecret()).update(`${adminId}.${sessionToken}`).digest('hex');
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  const expected = Buffer.from(hash, 'hex');
  const actual = Buffer.from(scryptSync(password, salt, 64).toString('hex'), 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function createAdminSession(adminId: number): Promise<void> {
  const cookieStore = await cookies();
  const sessionToken = randomBytes(32).toString('hex');
  cookieStore.set(SESSION_COOKIE_NAME, `${adminId}.${sessionToken}.${signSession(adminId, sessionToken)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: SESSION_MAX_AGE, path: '/',
  });
}

export async function getAdminFromSession(): Promise<{ id: number; username: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [adminIdStr, sessionToken, signature] = parts;
  const adminId = Number(adminIdStr);
  if (!Number.isSafeInteger(adminId) || adminId <= 0 || !/^[a-f0-9]{64}$/.test(signature) || !/^[a-f0-9]{64}$/.test(sessionToken)) return null;
  const expected = Buffer.from(signSession(adminId, sessionToken), 'hex');
  if (!timingSafeEqual(Buffer.from(signature, 'hex'), expected)) return null;
  const { rows } = await db.execute({ sql: 'SELECT id, username FROM admins WHERE id = ?', args: [adminId] });
  return rows[0] ? JSON.parse(JSON.stringify(rows[0])) as { id: number; username: string } : null;
}

export async function requireAdmin(): Promise<{ id: number; username: string }> {
  const admin = await getAdminFromSession();
  if (!admin) throw new Error('Não autenticado');
  return admin;
}

export async function clearAdminSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE_NAME);
}

export async function createAdmin(username: string, passwordPlain: string) {
  return db.execute({ sql: 'INSERT INTO admins (username, password_hash) VALUES (?, ?)', args: [username, hashPassword(passwordPlain)] });
}

export async function listAdmins() {
  const { rows } = await db.execute('SELECT id, username, created_at FROM admins ORDER BY username');
  return JSON.parse(JSON.stringify(rows)) as Array<{ id: number; username: string; created_at: string }>;
}

export async function updateAdminPassword(id: number, newPasswordPlain: string) {
  return db.execute({ sql: 'UPDATE admins SET password_hash = ? WHERE id = ?', args: [hashPassword(newPasswordPlain), id] });
}

export async function getAdminByUsername(username: string) {
  const { rows } = await db.execute({ sql: 'SELECT * FROM admins WHERE username = ?', args: [username] });
  return rows[0] ? JSON.parse(JSON.stringify(rows[0])) as { id: number; username: string; password_hash: string; created_at: string } : null;
}

export async function authenticateAdmin(username: string, password: string): Promise<{ id: number; username: string } | null> {
  const admin = await getAdminByUsername(username);
  if (!admin || !verifyPassword(password, admin.password_hash)) return null;
  return { id: admin.id, username: admin.username };
}
