import { Eye, Search, ShoppingBag } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { OrderStatus } from '../../orders/order.types';
import {
  formatOrderCurrency,
  formatOrderDate,
  getOrderStatusMeta,
} from '../../orders/orderFormatters';
import {
  getAdminOrderById,
  getAdminOrders,
  updateAdminOrderStatus,
} from '../admin.service';
import { ORDER_STATUS_OPTIONS, type AdminOrder } from '../admin.types';
import { AdminFeedbackBanner } from './AdminFeedbackBanner';
import { AdminOrderDetailPanel } from './AdminOrderDetailPanel';

type StatusFilter = 'all' | OrderStatus;

/**
 * Administrative orders management section supporting listing, detail inspection,
 * and controlled order status updates.
 */
export function AdminOrdersSection() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getAdminOrders();
      setOrders(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cargar los pedidos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialOrders() {
      try {
        const result = await getAdminOrders();
        if (!cancelled) {
          setOrders(result);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar los pedidos.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitialOrders();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const queryText = search.trim().toLocaleLowerCase();

    return orders.filter((order) => {
      const matchesQuery =
        queryText.length === 0 ||
        order.id.toLocaleLowerCase().includes(queryText) ||
        (order.userEmail ?? '').toLocaleLowerCase().includes(queryText) ||
        order.userId.toLocaleLowerCase().includes(queryText);

      const matchesStatus =
        statusFilter === 'all' || order.status === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  async function handleOpenDetail(order: AdminOrder) {
    setSelectedOrder(order);
    setLoadingDetail(true);
    setError(null);

    try {
      const freshOrder = await getAdminOrderById(order.id);
      setSelectedOrder(freshOrder);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cargar el detalle del pedido.',
      );
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setUpdatingOrderId(orderId);
    setError(null);
    setSuccessMessage(null);

    try {
      const updated = await updateAdminOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedOrder((prev) => (prev?.id === updated.id ? updated : prev));

      const label =
        ORDER_STATUS_OPTIONS.find((option) => option.value === updated.status)
          ?.label ?? updated.status;
      setSuccessMessage(
        `Estado del pedido #${updated.id} actualizado a "${label}".`,
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible actualizar el estado del pedido.',
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Gestión de pedidos</h2>
        <p className="text-sm text-slate-600">
          {orders.length}{' '}
          {orders.length === 1 ? 'pedido registrado' : 'pedidos registrados'}
        </p>
      </div>

      {error && (
        <AdminFeedbackBanner
          type="error"
          message={error}
          onRetry={() => void loadOrders()}
          onDismiss={() => setError(null)}
        />
      )}

      {successMessage && (
        <AdminFeedbackBanner
          type="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      )}

      {selectedOrder && (
        <AdminOrderDetailPanel
          key={`${selectedOrder.id}-${selectedOrder.status}`}
          order={selectedOrder}
          loadingDetail={loadingDetail}
          updatingStatus={updatingOrderId === selectedOrder.id}
          onClose={() => setSelectedOrder(null)}
          onUpdateStatus={handleStatusChange}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por número de pedido o cliente..."
            aria-label="Buscar pedidos administrativos"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-9 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          aria-label="Filtrar estado de pedidos"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">Todos los estados</option>
          {ORDER_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div
          role="status"
          aria-label="Cargando pedidos administrativos"
          className="space-y-3"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-200"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <ShoppingBag
            className="mx-auto h-10 w-10 text-slate-400"
            aria-hidden="true"
          />
          <p className="mt-3 font-semibold text-slate-800">
            No hay pedidos que coincidan con el filtro actual
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const isUpdating = updatingOrderId === order.id;

            return (
              <article
                key={order.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      Pedido #{order.id}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600">
                    Cliente:{' '}
                    <span className="font-medium text-slate-900">
                      {order.userEmail ?? order.userId}
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{formatOrderDate(order.createdAt)}</span>
                    <span className="font-semibold text-slate-800">
                      {formatOrderCurrency(order.total)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label={`Estado del pedido ${order.id}`}
                    value={order.status}
                    disabled={isUpdating}
                    onChange={(event) =>
                      void handleStatusChange(
                        order.id,
                        event.target.value as OrderStatus,
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 disabled:opacity-50"
                  >
                    {ORDER_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void handleOpenDetail(order)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver detalle
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
