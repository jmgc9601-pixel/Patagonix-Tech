import type { Product } from '../../types/Product';
import type {
  OrderItem,
  OrderStatus,
  PaymentStatus,
} from '../orders/order.types';

export type ProductPayload = Omit<Product, 'id'>;
export type ProductUpdatePayload = Partial<ProductPayload>;

export interface AdminOrder {
  id: string;
  userId: string;
  userEmail: string | null;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus | string;
  createdAt: string | null;
  updatedAt: string | null;
}

export const ORDER_STATUS_OPTIONS: ReadonlyArray<{
  value: OrderStatus;
  label: string;
}> = [
  { value: 'pending', label: 'Pendiente' },
  { value: 'processing', label: 'En proceso' },
  { value: 'completed', label: 'Completado' },
  { value: 'cancelled', label: 'Cancelado' },
];
