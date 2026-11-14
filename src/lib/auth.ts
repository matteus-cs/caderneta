import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { cookies } from 'next/headers';
import db from './db';

const SESSION_COOKIE_NAME = 'caderneta_admin_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV !== 'test') {
    throw new Error('SESSION_SECRET must be configured to use administrator sessions');
  }
  return secret || 'test-session-secret';
}

function signSession(adminId: number, sessionToken: string): string {
  return createHmac('sha256', sessionSecret()).update(`${adminId}.${sessionToken}`).digest('hex');
}

/**
 * Generates a secure hash for a password using scrypt.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verifies a password against a stored hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  const hashedInput = scryptSync(password, salt, 64).toString('hex');
  return timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(hashedInput, 'hex'));
}

/**
 * Creates a session token and stores it in a secure httpOnly cookie.
 */
export async function createAdminSession(adminId: number): Promise<void> {
  const cookieStore = await cookies();
  const sessionToken = randomBytes(32).toString('hex');
  
  // Store session in database (simplified - in production, use a sessions table)
  // For simplicity, we'll encode adminId in the token with a signature
  const signature = signSession(adminId, sessionToken);
  const token = `${adminId}.${sessionToken}.${signature}`;
  
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
}

/**
 * Validates the session cookie and returns admin info if valid.
 */
export async function getAdminFromSession(): Promise<{ id: number; username: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  
  if (!token) return null;
  
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  
  const [adminIdStr, sessionToken, signature] = parts;
  const adminId = Number(adminIdStr);
  
  if (!Number.isSafeInteger(adminId) || adminId <= 0 || !/^[a-f0-9]{64}$/.test(signature) || !/^[a-f0-9]{64}$/.test(sessionToken)) return null;

  const expectedSignature = signSession(adminId, sessionToken);
  if (!timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSignature, 'hex'))) return null;
  
  const admin = db.prepare('SELECT id, username, password_hash FROM admins WHERE id = ?').get(adminId) as {
    id: number;
    username: string;
    password_hash: string;
  } | undefined;
  
  if (!admin) return null;
  
  return { id: admin.id, username: admin.username };
}

export async function requireAdmin(): Promise<{ id: number; username: string }> {
  const admin = await getAdminFromSession();
  if (!admin) throw new Error('Não autenticado');
  return admin;
}

/**
 * Clears the admin session cookie.
 */
export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Creates a new administrator.
 */
export function createAdmin(username: string, passwordPlain: string) {
  const passwordHash = hashPassword(passwordPlain);
  const insert = db.prepare(
    'INSERT INTO admins (username, password_hash) VALUES (?, ?)'
  );
  return insert.run(username, passwordHash);
}

/**
 * Lists all administrators.
 */
export function listAdmins() {
  return db.prepare('SELECT id, username, created_at FROM admins ORDER BY username').all() as Array<{
    id: number;
    username: string;
    created_at: string;
  }>;
}

/**
 * Updates an administrator's password.
 */
export function updateAdminPassword(id: number, newPasswordPlain: string) {
  const passwordHash = hashPassword(newPasswordPlain);
  const update = db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?');
  return update.run(passwordHash, id);
}

/**
 * Retrieves an administrator by username.
 */
export function getAdminByUsername(username: string) {
  return db.prepare('SELECT * FROM admins WHERE username = ?').get(username) as {
    id: number;
    username: string;
    password_hash: string;
    created_at: string;
  } | undefined;
}

/**
 * Authenticates an admin with username and password.
 * Returns admin info if successful, null otherwise.
 */
export function authenticateAdmin(username: string, password: string): { id: number; username: string } | null {
  const admin = getAdminByUsername(username);
  if (!admin) return null;
  
  if (verifyPassword(password, admin.password_hash)) {
    return { id: admin.id, username: admin.username };
  }
  return null;
}
