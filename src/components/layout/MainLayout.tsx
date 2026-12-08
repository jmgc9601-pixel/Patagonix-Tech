import {
  Cpu,
  LogOut,
  Package,
  Shield,
  ShoppingCart,
  User as UserIcon,
} from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth';
import { useCart } from '../../features/cart/useCart';

/**
 * Root application layout shell for Patagonix Tech.
 */
export function MainLayout() {
  const { user, isAuthenticated, isAdmin, initializing, loading, logout } =
    useAuth();
    const { totalItems } = useCart();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-slate-900 transition hover:text-indigo-600"
          >
            <Cpu className="h-6 w-6 text-indigo-600" aria-hidden="true" />
            <span className="text-lg font-semibold tracking-tight">
              Patagonix Tech
            </span>
          </Link>

          <Link
            to="/cart"
            aria-label={`Carrito, ${totalItems} artículos`}
            className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <ShoppingCart className="h-5 w-5" />
            <span>Carrito</span>
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
             {totalItems}
            </span>
          </Link>

          <nav
            aria-label="Navegación de cuenta"
            className="flex flex-wrap items-center gap-2 sm:gap-3"
          >
            {initializing ? (
              <span className="h-8 w-28 animate-pulse rounded-lg bg-slate-100" />
            ) : isAuthenticated && user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 sm:text-sm"
                  >
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}

                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <Package className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Mis pedidos</span>
                </Link>

                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <UserIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span className="max-w-32 truncate sm:max-w-44">
                    {user.displayName || user.email}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => void logout()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Salir</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10">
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
