import { getFirebaseAuth } from '../../services/firebase/firebaseConfig';
import type { Product } from '../../types/Product';
import type { OrderStatus } from '../orders/order.types';
import type {
  AdminOrder,
  ProductPayload,
  ProductUpdatePayload,
} from './admin.types';

interface ApiErrorPayload {
  success?: boolean;
  message?: string;
}

interface ProductsListResponse {
  success: boolean;
  products?: Product[];
  message?: string;
}

interface ProductMutationResponse {
  success: boolean;
  product?: Product;
  message?: string;
}

interface OrdersListResponse {
  success: boolean;
  orders?: AdminOrder[];
  message?: string;
}

interface OrderMutationResponse {
  success: boolean;
  order?: AdminOrder;
  message?: string;
}

async function getAdminBearerToken(): Promise<string> {
  const auth = getFirebaseAuth();
  const currentUser = auth?.currentUser;

  if (!currentUser) {
    throw new Error('Tu sesión no está activa. Inicia sesión nuevamente.');
  }

  return currentUser.getIdToken();
}

async function requestAdminApi<T extends ApiErrorPayload>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAdminBearerToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  let payload: T;
  try {
    payload = (await response.json()) as T;
  } catch {
    throw new Error('La respuesta del servidor no tiene un formato válido.');
  }

  if (!response.ok || payload.success === false) {
    throw new Error(
      payload.message || 'No fue posible completar la operación administrativa.',
    );
  }

  return payload;
}

export async function getAdminProducts(): Promise<Product[]> {
  const data = await requestAdminApi<ProductsListResponse>(
    '/api/admin/products',
  );
  return data.products ?? [];
}

export async function createAdminProduct(
  payload: ProductPayload,
): Promise<Product> {
  const data = await requestAdminApi<ProductMutationResponse>(
    '/api/admin/products',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );

  if (!data.product) {
    throw new Error('El servidor no devolvió el producto creado.');
  }

  return data.product;
}

export async function updateAdminProduct(
  productId: string,
  payload: ProductUpdatePayload,
): Promise<Product> {
  const data = await requestAdminApi<ProductMutationResponse>(
    `/api/admin/products/${encodeURIComponent(productId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );

  if (!data.product) {
    throw new Error('El servidor no devolvió el producto actualizado.');
  }

  return data.product;
}

export async function deactivateAdminProduct(
  productId: string,
): Promise<Product> {
  const data = await requestAdminApi<ProductMutationResponse>(
    `/api/admin/products/${encodeURIComponent(productId)}`,
    {
      method: 'DELETE',
    },
  );

  if (!data.product) {
    throw new Error('El servidor no devolvió el producto desactivado.');
  }

  return data.product;
}

export async function getAdminOrders(): Promise<AdminOrder[]> {
  const data = await requestAdminApi<OrdersListResponse>('/api/admin/orders');
  return data.orders ?? [];
}

export async function getAdminOrderById(orderId: string): Promise<AdminOrder> {
  const data = await requestAdminApi<OrderMutationResponse>(
    `/api/admin/orders/${encodeURIComponent(orderId)}`,
  );

  if (!data.order) {
    throw new Error('No fue posible obtener el detalle del pedido.');
  }

  return data.order;
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<AdminOrder> {
  const data = await requestAdminApi<OrderMutationResponse>(
    `/api/admin/orders/${encodeURIComponent(orderId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );

  if (!data.order) {
    throw new Error('El servidor no devolvió el pedido actualizado.');
  }

  return data.order;
}
