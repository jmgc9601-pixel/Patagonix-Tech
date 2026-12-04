import { Cpu } from 'lucide-react';
import { Outlet } from 'react-router-dom';

/**
 * Root application layout shell for Patagonix Tech.
 */
export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <Cpu className="h-6 w-6 text-indigo-600" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            Patagonix Tech
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 text-sm text-slate-500 sm:px-6">
          Patagonix Tech &mdash; Proyecto académico e-commerce
        </div>
      </footer>
    </div>
  );
}
