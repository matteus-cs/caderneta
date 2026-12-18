'use server';

import { redirect } from 'next/navigation';
import { authenticateAdmin, createAdminSession, clearAdminSession, getAdminFromSession, getAdminByUsername, verifyPassword, updateAdminPassword, createAdmin, requireAdmin } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export type LoginActionState = { error: string } | null;

export async function loginAction(_previousState: LoginActionState, formData: FormData): Promise<LoginActionState> {
  const username = formData.get('username');
  const password = formData.get('password');

  if (typeof username !== 'string' || !username || typeof password !== 'string' || !password) {
    return { error: 'Usuário e senha são obrigatórios' };
  }

  const admin = await authenticateAdmin(username, password);
  
  if (!admin) {
    return { error: 'Credenciais inválidas' };
  }

  await createAdminSession(admin.id);
  redirect('/');
}

export async function logoutAction() {
  await clearAdminSession();
  redirect('/admin/login');
}

export async function createAdminAction(formData: FormData) {
  await requireAdmin();
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  if (!username || !password) {
    throw new Error('Usuário e senha são obrigatórios');
  }

  if (password.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres');
  }

  // Check if admin already exists
  const existing = await getAdminByUsername(username);
  if (existing) {
    throw new Error('Administrador já existe');
  }

  await createAdmin(username, password);
  
  revalidatePath('/admin');
  revalidatePath('/admin/settings');
}

export async function changePasswordAction(formData: FormData) {
  const currentPassword = formData.get('currentPassword') as string;
  const newPassword = formData.get('newPassword') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (!currentPassword || !newPassword || !confirmPassword) {
    throw new Error('Todos os campos são obrigatórios');
  }

  if (newPassword !== confirmPassword) {
    throw new Error('As senhas não coincidem');
  }

  if (newPassword.length < 6) {
    throw new Error('A nova senha deve ter pelo menos 6 caracteres');
  }

  const admin = await getAdminFromSession();
  if (!admin) {
    throw new Error('Não autenticado');
  }

  const adminRecord = await getAdminByUsername(admin.username);
  if (!adminRecord || !verifyPassword(currentPassword, adminRecord.password_hash)) {
    throw new Error('Senha atual incorreta');
  }

  await updateAdminPassword(admin.id, newPassword);
}
