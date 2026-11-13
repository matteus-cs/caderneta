import type { Metadata } from 'next';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function PublicClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--notebook-bg)] text-gray-900 font-sans selection:bg-blue-100 flex flex-col">
      <div className="flex-1">
        {children}
      </div>
      <footer className="py-6 text-center text-xs md:text-sm text-gray-500 border-t border-[var(--notebook-line)] bg-white/50">
        Caderneta do mercadinho
      </footer>
    </div>
  );
}
