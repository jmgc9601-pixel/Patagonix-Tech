import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from './firebaseAdmin.js';

export function sendJsonError(
  res: VercelResponse,
  status: number,
  message: string,
) {
  return res.status(status).json({ success: false, message });
}

export function sendMethodNotAllowed(
  res: VercelResponse,
  allowedMethods: ReadonlyArray<string>,
) {
  res.setHeader('Allow', allowedMethods.join(', '));
  return sendJsonError(res, 405, 'Método no permitido.');
}

export function extractRouteParam(
  value: string | string[] | undefined,
): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string') {
    return null;
  }

  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Verifies the Bearer ID token via Firebase Admin SDK and checks `decodedToken.admin === true`.
 */
export async function requireAdminRequest(
  req: VercelRequest,
  res: VercelResponse,
): Promise<DecodedIdToken | null> {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    sendJsonError(res, 401, 'Autenticación requerida.');
    return null;
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    sendJsonError(res, 401, 'Token de sesión inválido.');
    return null;
  }

  let decodedToken: DecodedIdToken;
  try {
    decodedToken = await adminAuth.verifyIdToken(token);
  } catch {
    sendJsonError(res, 401, 'Token de sesión inválido o expirado.');
    return null;
  }

  if (!decodedToken.uid) {
    sendJsonError(res, 401, 'Token de sesión inválido.');
    return null;
  }

  if (decodedToken.admin !== true) {
    sendJsonError(res, 403, 'Acceso restringido a administradores.');
    return null;
  }

  return decodedToken;
}
