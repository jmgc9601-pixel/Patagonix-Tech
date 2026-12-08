import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getS3BucketName, getS3Client } from './_lib/s3.js';

const IMAGE_KEY_PATTERN =
  /^products\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({
      success: false,
      message: 'Método no permitido.',
    });
  }

  const key = req.query.key;

  if (typeof key !== 'string' || !IMAGE_KEY_PATTERN.test(key)) {
    return res.status(400).json({
      success: false,
      message: 'Identificador de imagen inválido.',
    });
  }

  try {
    const command = new GetObjectCommand({
      Bucket: getS3BucketName(),
      Key: key,
    });

    const signedUrl = await getSignedUrl(getS3Client(), command, {
      expiresIn: 300,
    });

    res.setHeader('Cache-Control', 'private, max-age=240');
    res.setHeader('Location', signedUrl);

    return res.status(302).end();
  } catch {
    return res.status(500).json({
      success: false,
      message: 'No fue posible obtener la imagen.',
    });
  }
}