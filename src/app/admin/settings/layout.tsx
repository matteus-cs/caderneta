import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminFromSession } from '@/lib/auth';
import { logoutAction } from '@/actions/auth';
import { IconSettings, IconArrowLeft, IconLogOut } from '@/components/icons';

interface AdminSettingsLayoutProps {
  children: React.ReactNode;
}

export default async function AdminSettingsLayout({ children }: AdminSettingsLayoutProps) {
  const admin = await getAdminFromSession();

  if (!admin) {
    redirect('/admin/login');
  }

  const navItems = [
    { href: '/', label: 'Painel Principal', icon: IconArrowLeft },
    { href: '/admin/settings', label: 'Configurações', icon: IconSettings },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-[var(--notebook-line)] sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2 text-[var(--ink-blue)] font-bold text-xl">
                <span className="w-8 h-8 rounded-lg bg-[var(--ink-blue)] text-white flex items-center justify-center">C</span>
                <span>Caderneta Admin</span>
              </Link>
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-[var(--ink-blue)] hover:bg-blue-50 transition-colors"
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500 hidden sm:block">Logado como: <strong>{admin.username}</strong></span>
              <form action={logoutAction} className="inline">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <IconLogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}
