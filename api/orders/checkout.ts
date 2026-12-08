import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '../lib/firebaseAdmin.js';

interface CheckoutItem {
  productId: string;
  quantity: number;
}

interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
}

function sendError(
  res: VercelResponse,
  status: number,
  message: string,
) {
  return res.status(status).json({ success: false, message });
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendError(res, 405, 'Método no permitido.');
  }

  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      return sendError(res, 401, 'Autenticación requerida.');
    }

    const token = authorization.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(token);

    if (!decodedToken.uid) {
      return sendError(res, 401, 'Token inválido.');
    }

    const body = req.body as { items?: CheckoutItem[] };
    const items = body?.items;

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return sendError(res, 400, 'El carrito está vacío o no es válido.');
    }

    const productIds = new Set<string>();

    for (const item of items) {
      if (
        typeof item.productId !== 'string' ||
        item.productId.trim().length === 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100 ||
        productIds.has(item.productId)
      ) {
        return sendError(res, 400, 'Los productos o cantidades no son válidos.');
      }

      productIds.add(item.productId);
    }

    const orderRef = adminDb.collection('orders').doc();

    const result = await adminDb.runTransaction(async (transaction) => {
      const productRefs = items.map((item) =>
        adminDb.collection('products').doc(item.productId),
      );

      // Todas las lecturas se realizan antes de las escrituras.
      const productSnapshots = await Promise.all(
        productRefs.map((ref) => transaction.get(ref)),
      );

      const orderItems: OrderItem[] = [];
      let total = 0;

      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const snapshot = productSnapshots[index];

        if (!snapshot.exists) {
          throw new Error(`El producto ${item.productId} ya no existe.`);
        }

        const product = snapshot.data();

        if (
          !product ||
          product.active !== true ||
          typeof product.name !== 'string' ||
          typeof product.price !== 'number' ||
          !Number.isFinite(product.price) ||
          product.price < 0 ||
          !Number.isInteger(product.stock) ||
          product.stock < item.quantity
        ) {
          throw new Error(
            `El producto ${product?.name ?? item.productId} no está disponible o no tiene stock suficiente.`,
          );
        }

        orderItems.push({
          productId: snapshot.id,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          imageUrl:
            typeof product.imageUrl === 'string' ? product.imageUrl : null,
        });

        total += product.price * item.quantity;
      }

      if (!Number.isFinite(total) || total <= 0) {
        throw new Error('El total de la compra no es válido.');
      }

      for (let index = 0; index < items.length; index += 1) {
        transaction.update(productRefs[index], {
          stock: productSnapshots[index].data()!.stock - items[index].quantity,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      transaction.set(orderRef, {
        userId: decodedToken.uid,
        userEmail: decodedToken.email ?? null,
        items: orderItems,
        total,
        status: 'pending',
        paymentMethod: 'simulated',
        paymentStatus: 'pending',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return { orderId: orderRef.id, total };
    });

    return res.status(201).json({
      success: true,
      message: 'Orden creada correctamente.',
      order: result,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'No fue posible procesar la compra.';

    if (
      message.includes('no existe') ||
      message.includes('no está disponible') ||
      message.includes('no tiene stock') ||
      message.includes('total de la compra')
    ) {
      return sendError(res, 409, message);
    }

    console.error('Checkout error:', error);
    return sendError(res, 500, 'Ocurrió un error al procesar la compra.');
  }
}