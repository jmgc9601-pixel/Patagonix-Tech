import { CreditCard, Loader2, Package, X } from 'lucide-react';
import { useState } from 'react';
import type { OrderStatus } from '../../orders/order.types';
import {
  formatOrderCurrency,
  formatOrderDate,
  formatPaymentMethod,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../../orders/orderFormatters';
import { ORDER_STATUS_OPTIONS, type AdminOrder } from '../admin.types';

interface AdminOrderDetailPanelProps {
  order: AdminOrder;
  loadingDetail: boolean;
  updatingStatus: boolean;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

/**
 * Displays full administrative order details with controlled status update.
 */
export function AdminOrderDetailPanel({
  order,
  loadingDetail,
  updatingStatus,
  onClose,
  onUpdateStatus,
}: AdminOrderDetailPanelProps) {
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(
    order.status,
  );

  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentStatusMeta(
    order.paymentStatus as 'pending' | 'paid' | 'failed' | 'refunded',
  );

  return (
    <section
      aria-label={`Detalle del pedido ${order.id}`}
      className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Detalle administrativo
          </p>
          <h3 className="mt-1 break-all font-mono text-lg font-bold text-slate-900">
            Pedido #{order.id}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Cliente: {order.userEmail ?? order.userId} &middot;{' '}
            {formatOrderDate(order.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del pedido"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {loadingDetail ? (
        <div
          role="status"
          aria-label="Cargando detalle del pedido"
          className="flex items-center gap-2 py-8 text-sm text-slate-600"
        >
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
          <span>Cargando detalle actualizado...</span>
        </div>
      ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_280px]">
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {order.items.map((item) => (
              <li
                key={item.productId}
                className="flex items-center gap-3 p-3.5 text-sm"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full rounded-lg object-contain"
                    />
                  ) : (
                    <Package
                      className="h-5 w-5 text-slate-400"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatOrderCurrency(item.price)} &times; {item.quantity}
                  </p>
                </div>

                <p className="font-bold text-slate-900">
                  {formatOrderCurrency(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <CreditCard className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Método
              </span>
              <span className="font-semibold text-slate-900">
                {formatPaymentMethod(order.paymentMethod)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-600">Estado de pago</span>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  paymentMeta?.className ?? 'bg-slate-100 text-slate-700'
                }`}
              >
                {paymentMeta?.label ?? order.paymentStatus}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="font-semibold text-slate-900">Total</span>
              <span className="text-lg font-bold text-indigo-600">
                {formatOrderCurrency(order.total)}
              </span>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <label
                htmlFor="admin-detail-order-status"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Actualizar estado
              </label>
              <div className="mt-2 flex gap-2">
                <select
                  id="admin-detail-order-status"
                  value={selectedStatus}
                  disabled={updatingStatus}
                  onChange={(event) =>
                    setSelectedStatus(event.target.value as OrderStatus)
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                >
                  {ORDER_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={updatingStatus || selectedStatus === order.status}
                  onClick={() => void onUpdateStatus(order.id, selectedStatus)}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingStatus ? 'Guardando...' : 'Aplicar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
