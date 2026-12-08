import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import {
  requireAdminRequest,
  sendJsonError,
  sendMethodNotAllowed,
} from '../lib/adminAuth.js';
import {
  mapAdminProduct,
  validateCreateProductBody,
} from '../lib/adminValidators.js';
import { adminDb } from '../lib/firebaseAdmin.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return sendMethodNotAllowed(res, ['GET', 'POST']);
  }

  const adminUser = await requireAdminRequest(req, res);
  if (!adminUser) {
    return;
  }

  try {
    if (req.method === 'GET') {
      const snapshot = await adminDb.collection('products').get();
      const products = snapshot.docs
        .map((doc) =>
          mapAdminProduct(doc.id, doc.data() as Record<string, unknown>),
        )
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));

      return res.status(200).json({ success: true, products });
    }

    const validation = validateCreateProductBody(req.body);
    if (!validation.ok) {
      return sendJsonError(res, 400, validation.message);
    }

    const docRef = await adminDb.collection('products').add({
      ...validation.data,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(201).json({
      success: true,
      message: 'Producto creado correctamente.',
      product: {
        id: docRef.id,
        ...validation.data,
      },
    });
  } catch {
    return sendJsonError(
      res,
      500,
      'Ocurrió un error interno al gestionar productos.',
    );
  }
}
