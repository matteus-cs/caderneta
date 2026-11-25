import { describe, it, expect, beforeEach, vi } from 'vitest';
import { resetTestDatabase } from './db';

const cookieState = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: () => cookieState.value ? { value: cookieState.value } : undefined,
    set: (_name: string, value: string) => { cookieState.value = value; },
    delete: () => { cookieState.value = undefined; },
  }),
}));

import { createAdmin, verifyPassword, getAdminByUsername, updateAdminPassword, createAdminSession, getAdminFromSession } from './auth';

describe('Admin Authentication', () => {
  beforeEach(async () => { await resetTestDatabase(); cookieState.value = undefined; });

  it('creates a session that can be validated in a separate call', async () => {
    await createAdmin('session-admin', 'secret123');
    const admin = await getAdminByUsername('session-admin');
    await createAdminSession(admin!.id);
    await expect(getAdminFromSession()).resolves.toEqual({ id: admin!.id, username: admin!.username });
  });

  it('rejects malformed, modified, and orphaned sessions', async () => {
    cookieState.value = 'not-a-session';
    await expect(getAdminFromSession()).resolves.toBeNull();
    await createAdmin('session-admin', 'secret123');
    const admin = await getAdminByUsername('session-admin');
    await createAdminSession(admin!.id);
    cookieState.value = `${cookieState.value}tampered`;
    await expect(getAdminFromSession()).resolves.toBeNull();
    await createAdminSession(admin!.id);
    const db = (await import('./db')).default;
    await db.execute({ sql: 'DELETE FROM admins WHERE id = ?', args: [admin!.id] });
    await expect(getAdminFromSession()).resolves.toBeNull();
  });

  it('creates an admin and verifies passwords correctly', async () => {
    await createAdmin('superadmin', 'secret123');
    const admin = await getAdminByUsername('superadmin');
    expect(admin).toBeDefined();
    expect(admin?.username).toBe('superadmin');
    expect(admin?.password_hash).not.toBe('secret123');
    expect(verifyPassword('secret123', admin!.password_hash)).toBe(true);
    expect(verifyPassword('wrongpassword', admin!.password_hash)).toBe(false);
  });

  it('updates admin password successfully', async () => {
    await createAdmin('admin2', 'oldpass');
    const admin = await getAdminByUsername('admin2');
    expect(verifyPassword('oldpass', admin!.password_hash)).toBe(true);
    await updateAdminPassword(admin!.id, 'newpass');
    const updatedAdmin = await getAdminByUsername('admin2');
    expect(verifyPassword('oldpass', updatedAdmin!.password_hash)).toBe(false);
    expect(verifyPassword('newpass', updatedAdmin!.password_hash)).toBe(true);
  });
});
