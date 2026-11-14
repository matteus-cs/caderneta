'use client';

import React, { useState } from 'react';
import { loginAction } from '@/actions/auth';
import { IconLock, IconUser } from '@/components/icons';

export default function AdminLoginPage() {
  const [loginError, setLoginError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setLoginError(null);
    try {
      await loginAction(formData);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Erro ao fazer login');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-[var(--notebook-line)] shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-xl bg-[var(--ink-blue)] text-white flex items-center justify-center mx-auto mb-4 font-bold text-2xl">
              C
            </div>
            <h1 className="text-2xl font-bold text-[var(--ink-blue)]">Caderneta Admin</h1>
            <p className="text-gray-500 mt-2">Área administrativa - Faça login para continuar</p>
          </div>

          {loginError && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {loginError}
            </div>
          )}

          <form action={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                Usuário
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <IconUser className="w-5 h-5" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  placeholder="admin"
                  className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Senha
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <IconLock className="w-5 h-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--ink-blue)] focus:border-transparent text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center py-3 px-4 rounded-xl text-white bg-[var(--ink-blue)] hover:bg-blue-900 font-medium text-sm transition-colors shadow-lg shadow-blue-900/10"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
