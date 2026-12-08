import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export const AUTHORIZED_ADMIN_EMAIL = 'jmgc.9601@gmail.com';

function loadEnvFileIfPresent(filePath) {
  if (!existsSync(filePath)) {
    return;
  }

  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function ensureLocalServerEnv() {
  const cwd = process.cwd();
  loadEnvFileIfPresent(resolve(cwd, '.env.local'));
  loadEnvFileIfPresent(resolve(cwd, '.env'));
}

function getAdminAuthInstance() {
  ensureLocalServerEnv();

  if (getApps().length > 0) {
    return getAuth(getApp());
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  const missing = [
    !projectId && 'FIREBASE_PROJECT_ID',
    !clientEmail && 'FIREBASE_CLIENT_EMAIL',
    !privateKey && 'FIREBASE_PRIVATE_KEY',
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno de servidor requeridas: ${missing.join(', ')}.`,
    );
  }

  const app = initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });

  return getAuth(app);
}

/**
 * Verifies the email matches the authorized initial administrator, confirms existence in
 * Firebase Auth, preserves existing custom claims, and assigns `admin: true`.
 */
export async function assignAdminClaim(rawEmail, authInstance = getAdminAuthInstance()) {
  const normalizedEmail = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

  if (!normalizedEmail) {
    throw new Error(
      'Debes indicar el correo electrónico como argumento. Uso: node scripts/setAdminClaim.mjs <email>',
    );
  }

  if (normalizedEmail !== AUTHORIZED_ADMIN_EMAIL) {
    throw new Error(
      `Correo no autorizado (${normalizedEmail}). Este script solo permite asignar admin a ${AUTHORIZED_ADMIN_EMAIL}.`,
    );
  }

  let userRecord;
  try {
    userRecord = await authInstance.getUserByEmail(normalizedEmail);
  } catch (error) {
    const errorCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? error.code
        : undefined;

    if (errorCode === 'auth/user-not-found') {
      throw new Error(
        `El usuario ${normalizedEmail} no existe en Firebase Authentication. Debe registrarse o iniciar sesión antes de asignar el permiso.`,
      );
    }

    throw new Error('No fue posible consultar el usuario en Firebase Authentication.');
  }

  const existingClaims = userRecord.customClaims ?? {};
  const nextClaims = {
    ...existingClaims,
    admin: true,
  };

  await authInstance.setCustomUserClaims(userRecord.uid, nextClaims);

  return {
    uid: userRecord.uid,
    email: userRecord.email ?? normalizedEmail,
    claimKeys: Object.keys(nextClaims),
    admin: true,
  };
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectExecution) {
  assignAdminClaim(process.argv[2])
    .then((result) => {
      console.log('Custom claim de administrador asignado correctamente.');
      console.log(`UID: ${result.uid}`);
      console.log(`Cuenta: ${result.email}`);
      console.log(`Claims activos: ${result.claimKeys.join(', ')}`);
      console.log(
        'Para aplicar los cambios en el navegador, cierra sesión e inicia sesión nuevamente o fuerza la renovación del token.',
      );
    })
    .catch((error) => {
      console.error(
        error instanceof Error
          ? error.message
          : 'Error inesperado al asignar el custom claim de administrador.',
      );
      process.exitCode = 1;
    });
}
