import { S3Client } from '@aws-sdk/client-s3';

let s3Client: S3Client | undefined;

interface S3Configuration {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

function readS3Configuration(): S3Configuration {
  const configuration = {
    region: process.env.AWS_REGION,
    bucket: process.env.AWS_S3_BUCKET_NAME,
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  };

  const missing = Object.entries(configuration)
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno de S3: ${missing.join(', ')}`,
    );
  }

  return configuration as S3Configuration;
}

export function getS3BucketName(): string {
  return readS3Configuration().bucket;
}

export function getS3Client(): S3Client {
  if (!s3Client) {
    const configuration = readS3Configuration();

    s3Client = new S3Client({
      region: configuration.region,
      credentials: {
        accessKeyId: configuration.accessKeyId,
        secretAccessKey: configuration.secretAccessKey,
      },
    });
  }

  return s3Client;
}