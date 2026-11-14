'use client';

import React, { useState, useEffect } from 'react';
import { createAdminAction, changePasswordAction } from '@/actions/auth';
import { IconUserPlus, IconLock, IconTrash2, IconEye, IconEyeOff } from '@/components/icons';

interface AdminItem {
  id: number;
  username: string;
  created_at: string;
}

export default function AdminSettingsPage() {
  const [admins, setAdmins] = useState<AdminItem[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState<number | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const [changePasswordSuccess, setChangePasswordSuccess] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    fetch('/api/admin/list')
      .then(res => res.json())
      .then(data => setAdmins(data));
  }, []);

  async function handleCreateAdmin(formData: FormData) {
    setCreateError(null);
    setCreateSuccess(false);
    setIsCreating(true);
    try {
      await createAdminAction(formData);
      setCreateSuccess(true);
      // Refresh admin list
      const res = await fetch('/api/admin/list');
      const data = await res.json();
      setAdmins(data);
      setTimeout(() => {
        setShowCreateModal(false);
        setCreateSuccess(false);
      }, 1500);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Erro ao criar administrador');
    } finally {
      setIsCreating(false);
    }
  }

  async function handleChangePassword(formData: FormData) {
    setChangePasswordError(null);
    setChangePasswordSuccess(false);
    setIsChangingPassword(true);
    try {
      await changePasswordAction(formData);
      setChangePasswordSuccess(true);
      setTimeout(() => {
        setShowPasswordModal(null);
        setChangePasswordSuccess(false);
      }, 1500);
    } catch (err) {
      setChangePasswordError(err instanceof Error ? err.message : 'Erro ao alterar senha');
    } finally {
      setIsChangingPassword(false);
    }
  }

  async function handleDeleteAdmin(adminId: number) {
    if (!confirm('Tem certeza que deseja remover este administrador?')) return;
    
    const res = await fetch('/api/admin/delete', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: adminId }),
    });
    
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || 'Erro ao remover administrador');
      return;
    }
    
    // Refresh admin list
    const listRes = await fetch('/api/admin/list');
    const data = await listRes.json();
    setAdmins(data);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink-blue)]">Gerenciar Administradores</h1>
          <p className="text-gray-500 mt-1">Adicionar, remover ou alterar senhas de administradores</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-[var(--ink-blue)] text-white px-4 py-2 rounded-lg font-medium text-sm shadow-sm hover:bg-blue-900 transition-colors"
        >
          <IconUserPlus className="w-4 h-4" />
          <span>Novo Administrador</span>
        </button>
      </div>

      {/* Current Admin Password Change */}
      <div className="bg-white rounded-xl border border-[var(--notebook-line)] shadow-xs p-6">
        <h2 className="font-semibold text-[var(--ink-blue)] mb-4 flex items-center gap-2">
          <IconLock className="w-5 h-5" />
          <span>Alterar Minha Senha</span>
        </h2>
        
        <form onSubmit={(e) => { e.preventDefault(); handleChangePassword(new FormData(e.currentTarget)); }} className="max-w-md space-y-4">
          {changePasswordError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
              {changePasswordError}
            </div>
          )}
          {changePasswordSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-lg">
              Senha alterada com sucesso!
            </div>
          )}
          
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-1">
              Senha Atual
            </label>
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
            />
          </div>
          
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
              Nova Senha
            </label>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              required
              autoComplete="new-password"
              minLength={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
            />
          </div>
          
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
              Confirmar Nova Senha
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
            />
          </div>
          
          <button
            type="submit"
            disabled={isChangingPassword || changePasswordSuccess}
            className="bg-[var(--ink-blue)] text-white px-4 py-2 rounded-lg font-medium text-sm hover:bg-blue-900 transition-colors disabled:opacity-50"
          >
            {isChangingPassword ? 'Alterando...' : changePasswordSuccess ? 'Senha Alterada!' : 'Alterar Senha'}
          </button>
        </form>
      </div>

      {/* Admins List */}
      <div className="bg-white rounded-xl border border-[var(--notebook-line)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--notebook-line)]">
          <h2 className="font-semibold text-[var(--ink-blue)]">Lista de Administradores</h2>
        </div>
        <div className="divide-y divide-[var(--notebook-line)]">
          {admins.map((admin) => (
            <div key={admin.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 gap-4">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-blue-100 text-[var(--ink-blue)] flex items-center justify-center font-bold text-base">
                  {admin.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-[var(--ink-blue)]">{admin.username}</h3>
                  <p className="text-sm text-gray-500">
                    Criado em: {new Date(admin.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={() => setShowPasswordModal(admin.id)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <IconLock className="w-4 h-4" />
                  <span>Alterar Senha</span>
                </button>
                <button
                  onClick={() => handleDeleteAdmin(admin.id)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-rose-300 text-rose-700 text-sm font-medium rounded-lg hover:bg-rose-50 transition-colors"
                >
                  <IconTrash2 className="w-4 h-4" />
                  <span>Remover</span>
                </button>
              </div>
            </div>
          ))}
          
          {admins.length === 0 && (
            <div className="py-12 text-center text-gray-500">
              Nenhum administrador encontrado.
            </div>
          )}
        </div>
      </div>

      {/* Create Admin Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl border border-[var(--notebook-line)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--notebook-line)] px-6 py-4">
              <h3 className="font-bold text-[var(--ink-blue)] text-lg">Novo Administrador</h3>
              <button onClick={() => { setShowCreateModal(false); setCreateError(null); }} className="text-gray-600 hover:text-gray-900 font-bold text-lg">
                ×
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleCreateAdmin(new FormData(e.currentTarget)); }} className="p-6 space-y-4">
              {createError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
                  {createError}
                </div>
              )}
              {createSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-lg">
                  Administrador criado com sucesso!
                </div>
              )}
              
              <div>
                <label htmlFor="createUsername" className="block text-sm font-medium text-gray-700 mb-1">
                  Nome de Usuário
                </label>
                <input
                  id="createUsername"
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
                />
              </div>
              
              <div>
                <label htmlFor="createPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Senha
                </label>
                <input
                  id="createPassword"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--notebook-line)]">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setCreateError(null); }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreating || createSuccess}
                  className="px-4 py-2 bg-[var(--ink-blue)] text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-50"
                >
                  {isCreating ? 'Criando...' : createSuccess ? 'Criado!' : 'Criar Administrador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => { setShowPasswordModal(null); setChangePasswordError(null); }}>
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl border border-[var(--notebook-line)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--notebook-line)] px-6 py-4">
              <h3 className="font-bold text-[var(--ink-blue)] text-lg">Alterar Senha</h3>
              <button onClick={() => { setShowPasswordModal(null); setChangePasswordError(null); }} className="text-gray-600 hover:text-gray-900 font-bold text-lg">
                ×
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleChangePassword(new FormData(e.currentTarget)); }} className="p-6 space-y-4">
              <input type="hidden" name="adminId" value={showPasswordModal.toString()} />
              
              <div>
                <label htmlFor="modalCurrentPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Senha Atual
                </label>
                <input
                  id="modalCurrentPassword"
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
                />
              </div>
              
              <div>
                <label htmlFor="modalNewPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Nova Senha
                </label>
                <input
                  id="modalNewPassword"
                  name="newPassword"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
                />
              </div>
              
              <div>
                <label htmlFor="modalConfirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar Nova Senha
                </label>
                <input
                  id="modalConfirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  autoComplete="new-password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent"
                />
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--notebook-line)]">
                <button
                  type="button"
                  onClick={() => { setShowPasswordModal(null); setChangePasswordError(null); }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-4 py-2 bg-[var(--ink-blue)] text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-50"
                >
                  {isChangingPassword ? 'Alterando...' : 'Alterar Senha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}