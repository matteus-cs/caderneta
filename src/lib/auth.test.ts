import { describe, it, expect, beforeEach, vi } from 'vitest';
import db from './db';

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
  beforeEach(() => {
    db.exec('DELETE FROM admins');
    cookieState.value = undefined;
  });

  it('creates a session that can be validated in a separate call', async () => {
    createAdmin('session-admin', 'secret123');
    const admin = getAdminByUsername('session-admin')!;
    await createAdminSession(admin.id);

    await expect(getAdminFromSession()).resolves.toEqual({ id: admin.id, username: admin.username });
  });

  it('rejects malformed, modified, and orphaned sessions', async () => {
    cookieState.value = 'not-a-session';
    await expect(getAdminFromSession()).resolves.toBeNull();

    createAdmin('session-admin', 'secret123');
    const admin = getAdminByUsername('session-admin')!;
    await createAdminSession(admin.id);
    cookieState.value = `${cookieState.value}tampered`;
    await expect(getAdminFromSession()).resolves.toBeNull();

    await createAdminSession(admin.id);
    db.prepare('DELETE FROM admins WHERE id = ?').run(admin.id);
    await expect(getAdminFromSession()).resolves.toBeNull();
  });

  it('should create an admin and verify password correctly', () => {
    createAdmin('superadmin', 'secret123');
    const admin = getAdminByUsername('superadmin');
    
    expect(admin).toBeDefined();
    expect(admin?.username).toBe('superadmin');
    expect(admin?.password_hash).not.toBe('secret123');

    const isValid = verifyPassword('secret123', admin!.password_hash);
    expect(isValid).toBe(true);

    const isInvalid = verifyPassword('wrongpassword', admin!.password_hash);
    expect(isInvalid).toBe(false);
  });

  it('should update admin password successfully', () => {
    createAdmin('admin2', 'oldpass');
    const admin = getAdminByUsername('admin2');

    expect(verifyPassword('oldpass', admin!.password_hash)).toBe(true);

    updateAdminPassword(admin!.id, 'newpass');
    const updatedAdmin = getAdminByUsername('admin2');

    expect(verifyPassword('oldpass', updatedAdmin!.password_hash)).toBe(false);
    expect(verifyPassword('newpass', updatedAdmin!.password_hash)).toBe(true);
  });
});
