import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Package,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { getUserOrders } from './order.service';
import type { Order } from './order.types';
import {
  formatOrderCurrency,
  formatOrderDate,
  getOrderStatusMeta,
  getOrderTotalItems,
} from './orderFormatters';

/**
 * Displays the authenticated user's purchase history ordered by newest first.
 */
export function OrderHistoryPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async (uid: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await getUserOrders(uid);
      setOrders(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cargar tus pedidos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialOrders() {
      if (!user?.uid) {
        if (!cancelled) {
          setError('Debes iniciar sesión para consultar tus pedidos.');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const result = await getUserOrders(user.uid);
        if (!cancelled) {
          setOrders(result);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar tus pedidos.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialOrders();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  return (
    <section>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          Historial de compras
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Mis pedidos
        </h1>
        <p className="mt-2 text-slate-600">
          Consulta el estado y detalle de todas tus compras realizadas.
        </p>
      </div>

      {loading && (
        <div
          role="status"
          aria-label="Cargando tus pedidos"
          className="space-y-4"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-slate-200"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center"
        >
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" aria-hidden="true" />
          <h2 className="mt-3 font-semibold text-rose-900">
            No pudimos cargar tus pedidos
          </h2>
          <p className="mt-2 text-sm text-rose-700">{error}</p>
          {user?.uid && (
            <button
              type="button"
              onClick={() => void fetchOrders(user.uid)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reintentar
            </button>
          )}
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Aún no tienes pedidos
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Cuando realices tu primera compra en Patagonix Tech aparecerá aquí.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Ir al catálogo
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const totalItems = getOrderTotalItems(order.items);

            return (
              <article
                key={order.id}
                className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      Pedido #{order.id}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      {formatOrderDate(order.createdAt)}
                    </span>
                    <span>
                      {totalItems} {totalItems === 1 ? 'producto' : 'productos'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Total pagado
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-slate-900">
                      {formatOrderCurrency(order.total)}
                    </p>
                  </div>

                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                  >
                    <span>Ver detalle</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
