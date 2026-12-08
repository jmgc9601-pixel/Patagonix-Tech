import type { Timestamp } from 'firebase/firestore';

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
}

export interface Order {
  id: string;
  userId: string;
  userEmail: string | null;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
