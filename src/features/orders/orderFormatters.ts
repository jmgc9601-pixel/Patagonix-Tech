import type { Timestamp } from 'firebase/firestore';
import type { OrderItem, OrderStatus, PaymentStatus } from './order.types';

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export interface BadgeMeta {
  label: string;
  className: string;
}

const ORDER_STATUS_META: Record<OrderStatus, BadgeMeta> = {
  pending: {
    label: 'Pendiente',
    className: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  },
  processing: {
    label: 'En proceso',
    className: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  },
  completed: {
    label: 'Completado',
    className: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
  },
};

const PAYMENT_STATUS_META: Record<PaymentStatus, BadgeMeta> = {
  pending: {
    label: 'Pendiente',
    className: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  },
  paid: {
    label: 'Pagado',
    className: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  },
  failed: {
    label: 'Fallido',
    className: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
  },
  refunded: {
    label: 'Reembolsado',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  },
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  simulated: 'Pago simulado',
};

export function formatOrderCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

export function formatOrderDate(timestamp: Timestamp | string | null): string {
  if (!timestamp) {
    return 'Fecha en proceso';
  }

  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    return Number.isNaN(parsed.getTime())
      ? 'Fecha en proceso'
      : dateFormatter.format(parsed);
  }

  return dateFormatter.format(timestamp.toDate());
}

export function getOrderStatusMeta(status: OrderStatus): BadgeMeta {
  return ORDER_STATUS_META[status];
}

export function getPaymentStatusMeta(paymentStatus: PaymentStatus): BadgeMeta {
  return PAYMENT_STATUS_META[paymentStatus];
}

export function formatPaymentMethod(method: string): string {
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export function getOrderTotalItems(items: ReadonlyArray<OrderItem>): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}
