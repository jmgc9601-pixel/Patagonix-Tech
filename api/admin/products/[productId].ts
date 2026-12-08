import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import {
  extractRouteParam,
  requireAdminRequest,
  sendJsonError,
  sendMethodNotAllowed,
} from '../../lib/adminAuth.js';
import {
  mapAdminProduct,
  validateUpdateProductBody,
} from '../../lib/adminValidators.js';
import { adminDb } from '../../lib/firebaseAdmin.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'PATCH' && req.method !== 'DELETE') {
    return sendMethodNotAllowed(res, ['PATCH', 'DELETE']);
  }

  const adminUser = await requireAdminRequest(req, res);
  if (!adminUser) {
    return;
  }

  const productId = extractRouteParam(req.query.productId);
  if (!productId) {
    return sendJsonError(res, 400, 'Identificador de producto inválido.');
  }

  try {
    const productRef = adminDb.collection('products').doc(productId);
    const snapshot = await productRef.get();

    if (!snapshot.exists) {
      return sendJsonError(res, 404, 'Producto no encontrado.');
    }

    const currentData = (snapshot.data() ?? {}) as Record<string, unknown>;

    if (req.method === 'DELETE') {
      await productRef.update({
        active: false,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.status(200).json({
        success: true,
        message: 'Producto desactivado correctamente.',
        product: mapAdminProduct(snapshot.id, {
          ...currentData,
          active: false,
        }),
      });
    }

    const validation = validateUpdateProductBody(req.body);
    if (!validation.ok) {
      return sendJsonError(res, 400, validation.message);
    }

    await productRef.update({
      ...validation.data,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      message: 'Producto actualizado correctamente.',
      product: mapAdminProduct(snapshot.id, {
        ...currentData,
        ...validation.data,
      }),
    });
  } catch {
    return sendJsonError(
      res,
      500,
      'Ocurrió un error interno al actualizar el producto.',
    );
  }
}
