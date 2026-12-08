import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from '../../services/firebase/firebaseConfig';
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
} from './order.types';

const ORDERS_COLLECTION = 'orders';

const VALID_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'pending',
  'processing',
  'completed',
  'cancelled',
]);

const VALID_PAYMENT_STATUSES: ReadonlySet<PaymentStatus> = new Set([
  'pending',
  'paid',
  'failed',
  'refunded',
]);

interface FirestoreErrorLike {
  code: string;
  message?: string;
}

function isFirestoreErrorLike(error: unknown): error is FirestoreErrorLike {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  );
}

function mapOrderError(error: unknown, fallbackMessage: string): Error {
  if (isFirestoreErrorLike(error)) {
    switch (error.code) {
      case 'permission-denied':
        return new Error('No tienes permisos para acceder a este pedido.');
      case 'failed-precondition':
        return new Error(
          'La consulta de pedidos requiere un índice compuesto en Firestore (userId + createdAt). Revisa la consola de Firebase para crearlo.',
        );
      case 'unavailable':
      case 'network-request-failed':
        return new Error(
          'No fue posible conectar con Firestore. Verifica tu conexión e intenta nuevamente.',
        );
      case 'not-found':
        return new Error('El pedido solicitado no existe.');
      default:
        break;
    }
  }

  return error instanceof Error ? error : new Error(fallbackMessage);
}

function isTimestampLike(value: unknown): value is Timestamp {
  return (
    value instanceof Timestamp ||
    (typeof value === 'object' &&
      value !== null &&
      'toDate' in value &&
      typeof value.toDate === 'function')
  );
}

function parseTimestamp(value: unknown, fieldName: string, orderId: string): Timestamp | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (isTimestampLike(value)) {
    return value;
  }

  throw new Error(`El campo ${fieldName} del pedido ${orderId} es inválido.`);
}

function parseOrderStatus(value: unknown, orderId: string): OrderStatus {
  if (
    typeof value === 'string' &&
    VALID_ORDER_STATUSES.has(value as OrderStatus)
  ) {
    return value as OrderStatus;
  }

  throw new Error(`El estado del pedido ${orderId} es inválido.`);
}

function parsePaymentStatus(value: unknown, orderId: string): PaymentStatus {
  if (
    typeof value === 'string' &&
    VALID_PAYMENT_STATUSES.has(value as PaymentStatus)
  ) {
    return value as PaymentStatus;
  }

  throw new Error(`El estado de pago del pedido ${orderId} es inválido.`);
}

function parseOrderItem(
  rawItem: unknown,
  index: number,
  orderId: string,
): OrderItem {
  if (typeof rawItem !== 'object' || rawItem === null) {
    throw new Error(
      `El producto #${index + 1} del pedido ${orderId} tiene un formato inválido.`,
    );
  }

  const item = rawItem as Record<string, unknown>;

  if (
    typeof item.productId !== 'string' ||
    item.productId.trim().length === 0 ||
    typeof item.name !== 'string' ||
    item.name.trim().length === 0 ||
    typeof item.price !== 'number' ||
    !Number.isFinite(item.price) ||
    item.price < 0 ||
    typeof item.quantity !== 'number' ||
    !Number.isInteger(item.quantity) ||
    item.quantity <= 0 ||
    (item.imageUrl !== null &&
      item.imageUrl !== undefined &&
      typeof item.imageUrl !== 'string')
  ) {
    throw new Error(
      `El producto #${index + 1} del pedido ${orderId} contiene datos inválidos.`,
    );
  }

  return {
    productId: item.productId,
    name: item.name,
    price: item.price,
    quantity: item.quantity,
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : null,
  };
}

function mapOrder(id: string, data: Record<string, unknown>): Order {
  if (
    typeof data.userId !== 'string' ||
    data.userId.trim().length === 0 ||
    (data.userEmail !== null &&
      data.userEmail !== undefined &&
      typeof data.userEmail !== 'string') ||
    !Array.isArray(data.items) ||
    typeof data.total !== 'number' ||
    !Number.isFinite(data.total) ||
    data.total < 0 ||
    typeof data.paymentMethod !== 'string' ||
    data.paymentMethod.trim().length === 0
  ) {
    throw new Error(`El pedido ${id} tiene datos inválidos.`);
  }

  const items = data.items.map((item, index) =>
    parseOrderItem(item, index, id),
  );

  return {
    id,
    userId: data.userId,
    userEmail: typeof data.userEmail === 'string' ? data.userEmail : null,
    items,
    total: data.total,
    status: parseOrderStatus(data.status, id),
    paymentMethod: data.paymentMethod,
    paymentStatus: parsePaymentStatus(data.paymentStatus, id),
    createdAt: parseTimestamp(data.createdAt, 'createdAt', id),
    updatedAt: parseTimestamp(data.updatedAt, 'updatedAt', id),
  };
}

function requireFirestoreDb() {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase no está configurado correctamente.');
  }
  return db;
}

/**
 * Fetches all orders belonging to the authenticated user, ordered newest first.
 */
export async function getUserOrders(uid: string): Promise<Order[]> {
  const normalizedUid = uid.trim();
  if (!normalizedUid) {
    throw new Error('Debes iniciar sesión para consultar tus pedidos.');
  }

  const db = requireFirestoreDb();

  try {
    const ordersQuery = query(
      collection(db, ORDERS_COLLECTION),
      where('userId', '==', normalizedUid),
      orderBy('createdAt', 'desc'),
    );

    const snapshot = await getDocs(ordersQuery);

    return snapshot.docs.map((document) =>
      mapOrder(document.id, document.data() as Record<string, unknown>),
    );
  } catch (error: unknown) {
    throw mapOrderError(error, 'No fue posible cargar tus pedidos.');
  }
}

/**
 * Fetches a single order by ID and enforces client-side ownership validation.
 * Returns null if the order does not exist or belongs to another user.
 */
export async function getOrderById(
  orderId: string,
  uid: string,
): Promise<Order | null> {
  const normalizedUid = uid.trim();
  if (!normalizedUid) {
    throw new Error('Debes iniciar sesión para consultar este pedido.');
  }

  const normalizedOrderId = orderId.trim();
  if (!normalizedOrderId) {
    return null;
  }

  const db = requireFirestoreDb();

  try {
    const snapshot = await getDoc(
      doc(db, ORDERS_COLLECTION, normalizedOrderId),
    );

    if (!snapshot.exists()) {
      return null;
    }

    const order = mapOrder(
      snapshot.id,
      snapshot.data() as Record<string, unknown>,
    );

    if (order.userId !== normalizedUid) {
      return null;
    }

    return order;
  } catch (error: unknown) {
    throw mapOrderError(error, 'No fue posible cargar el detalle del pedido.');
  }
}
