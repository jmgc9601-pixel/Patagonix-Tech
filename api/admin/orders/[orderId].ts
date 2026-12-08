import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import {
  extractRouteParam,
  requireAdminRequest,
  sendJsonError,
  sendMethodNotAllowed,
} from '../../lib/adminAuth.js';
import {
  mapAdminOrder,
  validateOrderStatusBody,
} from '../../lib/adminValidators.js';
import { adminDb } from '../../lib/firebaseAdmin.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'GET' && req.method !== 'PATCH') {
    return sendMethodNotAllowed(res, ['GET', 'PATCH']);
  }

  const adminUser = await requireAdminRequest(req, res);
  if (!adminUser) {
    return;
  }

  const orderId = extractRouteParam(req.query.orderId);
  if (!orderId) {
    return sendJsonError(res, 400, 'Identificador de pedido inválido.');
  }

  try {
    const orderRef = adminDb.collection('orders').doc(orderId);
    const snapshot = await orderRef.get();

    if (!snapshot.exists) {
      return sendJsonError(res, 404, 'Pedido no encontrado.');
    }

    const currentData = (snapshot.data() ?? {}) as Record<string, unknown>;

    if (req.method === 'GET') {
      return res.status(200).json({
        success: true,
        order: mapAdminOrder(snapshot.id, currentData),
      });
    }

    const validation = validateOrderStatusBody(req.body);
    if (!validation.ok) {
      return sendJsonError(res, 400, validation.message);
    }

    const updatedTimestamp = new Date();
    await orderRef.update({
      status: validation.data,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      message: 'Estado del pedido actualizado correctamente.',
      order: mapAdminOrder(snapshot.id, {
        ...currentData,
        status: validation.data,
        updatedAt: updatedTimestamp,
      }),
    });
  } catch {
    return sendJsonError(
      res,
      500,
      'Ocurrió un error interno al gestionar el pedido.',
    );
  }
}
