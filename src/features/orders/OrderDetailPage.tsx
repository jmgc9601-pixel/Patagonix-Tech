import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CreditCard,
  Package,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { getOrderById } from './order.service';
import type { Order } from './order.types';
import {
  formatOrderCurrency,
  formatOrderDate,
  formatPaymentMethod,
  getOrderStatusMeta,
  getOrderTotalItems,
  getPaymentStatusMeta,
} from './orderFormatters';

/**
 * Displays read-only details for a single order owned by the authenticated user.
 */
export function OrderDetailPage() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async (id: string, uid: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await getOrderById(id, uid);
      setOrder(result);
    } catch (err: unknown) {
      setOrder(null);
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cargar el detalle del pedido.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialOrder() {
      if (!orderId) {
        if (!cancelled) {
          setOrder(null);
          setLoading(false);
        }
        return;
      }

      if (!user?.uid) {
        if (!cancelled) {
          setError('Debes iniciar sesión para consultar este pedido.');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const result = await getOrderById(orderId, user.uid);
        if (!cancelled) {
          setOrder(result);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setOrder(null);
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar el detalle del pedido.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitialOrder();

    return () => {
      cancelled = true;
    };
  }, [orderId, user?.uid]);

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Cargando detalle del pedido"
        className="space-y-4"
      >
        <div className="h-8 w-44 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-200" />
      </div>
    );
  }

  if (error) {
    const isPermissionError = error.toLowerCase().includes('permisos');

    return (
      <section
        role="alert"
        className="mx-auto w-full max-w-xl rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm sm:p-8"
      >
        {isPermissionError ? (
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" aria-hidden="true" />
        ) : (
          <AlertCircle className="mx-auto h-10 w-10 text-rose-600" aria-hidden="true" />
        )}
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          {isPermissionError
            ? 'Acceso no autorizado'
            : 'No pudimos cargar el pedido'}
        </h1>
        <p className="mt-2 text-sm text-rose-700">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a mis pedidos
          </Link>
          {!isPermissionError && orderId && user?.uid && (
            <button
              type="button"
              onClick={() => void loadOrder(orderId, user.uid)}
              className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reintentar
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <Package className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Pedido no encontrado
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          El pedido solicitado no existe o no pertenece a tu cuenta.
        </p>
        <Link
          to="/orders"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mis pedidos
        </Link>
      </section>
    );
  }

  const orderStatusMeta = getOrderStatusMeta(order.status);
  const paymentStatusMeta = getPaymentStatusMeta(order.paymentStatus);
  const totalItems = getOrderTotalItems(order.items);

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mis pedidos
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Detalle del pedido
            </p>
            <h1 className="mt-1 break-all font-mono text-2xl font-bold text-slate-900">
              Pedido #{order.id}
            </h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-500">
              <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
              {formatOrderDate(order.createdAt)}
            </p>
          </div>

          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${orderStatusMeta.className}`}
          >
            {orderStatusMeta.label}
          </span>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Productos comprados ({totalItems})
            </h2>

            <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {order.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full rounded-xl object-contain"
                      />
                    ) : (
                      <Package className="h-7 w-7 text-slate-400" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                      <span>
                        Precio unitario: {formatOrderCurrency(item.price)}
                      </span>
                      <span>Cantidad: {item.quantity}</span>
                    </div>
                  </div>

                  <p className="font-bold text-slate-900 sm:text-right">
                    {formatOrderCurrency(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <aside className="h-fit rounded-xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-base font-bold text-slate-900">
              Resumen de pago
            </h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-1.5 text-slate-600">
                  <CreditCard className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Método de pago
                </dt>
                <dd className="font-semibold text-slate-900">
                  {formatPaymentMethod(order.paymentMethod)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-600">Estado del pago</dt>
                <dd>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${paymentStatusMeta.className}`}
                  >
                    {paymentStatusMeta.label}
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <dt className="font-semibold text-slate-900">Total del pedido</dt>
                <dd className="text-xl font-bold text-indigo-600">
                  {formatOrderCurrency(order.total)}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </section>
  );
}
