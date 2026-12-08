import { getFirebaseAuth } from '../../services/firebase/firebaseConfig';

interface CheckoutItem {
  productId: string;
  quantity: number;
}

interface CheckoutApiResponse {
  success: boolean;
  message: string;
  order?: {
    orderId: string;
    total: number;
  };
}

export interface CheckoutResult {
  orderId: string;
  total: number;
}

export async function createOrder(
  items: CheckoutItem[],
): Promise<CheckoutResult> {
  const auth = getFirebaseAuth();
  const currentUser = auth?.currentUser;

  if (!currentUser) {
    throw new Error('Tu sesión no está activa. Inicia sesión nuevamente.');
  }

  const token = await currentUser.getIdToken();

  const response = await fetch('/api/orders/checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items }),
  });

  const data = (await response.json()) as CheckoutApiResponse;

  if (!response.ok || !data.success || !data.order) {
    throw new Error(
      data.message || 'No fue posible completar tu compra.',
    );
  }

  return data.order;
}