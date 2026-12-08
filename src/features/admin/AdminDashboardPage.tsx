import { Package, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { AdminOrdersSection } from './components/AdminOrdersSection';
import { AdminProductsSection } from './components/AdminProductsSection';

type AdminTab = 'products' | 'orders';

/**
 * Administrative dashboard with product catalog management and order management sections.
 */
export function AdminDashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('products');

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Panel de administración
              </h1>
              <p className="text-sm text-slate-600">
                Sesión verificada para{' '}
                <strong className="text-slate-900">{user?.email}</strong>
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Secciones administrativas"
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              onClick={() => setActiveTab('products')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'products'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              Productos
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'orders'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Pedidos
            </button>
          </div>
        </div>
      </header>

      <div role="tabpanel">
        {activeTab === 'products' ? (
          <AdminProductsSection />
        ) : (
          <AdminOrdersSection />
        )}
      </div>
    </section>
  );
}
