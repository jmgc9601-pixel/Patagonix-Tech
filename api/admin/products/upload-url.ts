import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import {
  requireAdminRequest,
  sendJsonError,
  sendMethodNotAllowed,
} from '../../lib/adminAuth.js';
import { getS3BucketName, getS3Client } from '../../_lib/s3.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return sendMethodNotAllowed(res, ['POST']);
  }

  const admin = await requireAdminRequest(req, res);
  if (!admin) {
    return;
  }

  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJsonError(res, 400, 'Datos de solicitud inválidos.');
  }

  const { contentType, fileSize } = body as {
    contentType?: unknown;
    fileSize?: unknown;
  };

  if (
    typeof contentType !== 'string' ||
    !Object.prototype.hasOwnProperty.call(ALLOWED_IMAGE_TYPES, contentType)
  ) {
    return sendJsonError(
      res,
      400,
      'Formato no permitido. Usa JPEG, PNG o WebP.',
    );
  }

  if (
    typeof fileSize !== 'number' ||
    !Number.isInteger(fileSize) ||
    fileSize < 1 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return sendJsonError(
      res,
      400,
      'La imagen debe pesar entre 1 byte y 5 MB.',
    );
  }

  const extension = ALLOWED_IMAGE_TYPES[contentType];
  const key = `products/${randomUUID()}.${extension}`;

  try {
    const { url, fields } = await createPresignedPost(getS3Client(), {
      Bucket: getS3BucketName(),
      Key: key,
      Conditions: [
        ['content-length-range', 1, MAX_FILE_SIZE],
        ['eq', '$Content-Type', contentType],
      ],
      Fields: {
        'Content-Type': contentType,
      },
      Expires: 60,
    });

    return res.status(200).json({
      success: true,
      upload: {
        url,
        fields,
        key,
        imageUrl: `/api/images?key=${encodeURIComponent(key)}`,
      },
    });
  } catch {
    return sendJsonError(
      res,
      500,
      'No fue posible preparar la carga de la imagen.',
    );
  }
}