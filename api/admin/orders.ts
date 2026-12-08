import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  requireAdminRequest,
  sendJsonError,
  sendMethodNotAllowed,
} from '../lib/adminAuth';
import { mapAdminOrder } from '../lib/adminValidators';
import { adminDb } from '../lib/firebaseAdmin';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'GET') {
    return sendMethodNotAllowed(res, ['GET']);
  }

  const adminUser = await requireAdminRequest(req, res);
  if (!adminUser) {
    return;
  }

  try {
    const snapshot = await adminDb
      .collection('orders')
      .orderBy('createdAt', 'desc')
      .get();

    const orders = snapshot.docs.map((doc) =>
      mapAdminOrder(doc.id, doc.data() as Record<string, unknown>),
    );

    return res.status(200).json({ success: true, orders });
  } catch {
    return sendJsonError(
      res,
      500,
      'Ocurrió un error interno al consultar los pedidos.',
    );
  }
}
