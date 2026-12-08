import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getIdTokenResult,
  onIdTokenChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type Unsubscribe,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import {
  getFirebaseAuth,
  getFirebaseDb,
} from '../../services/firebase/firebaseConfig';
import type {
  AuthSessionResult,
  LoginCredentials,
  RegisterCredentials,
  User,
  UserProfile,
  UserRole,
} from './auth.types';

const USERS_COLLECTION = 'users';

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'El correo electrónico no tiene un formato válido.',
  'auth/user-disabled': 'Esta cuenta fue deshabilitada. Contacta al administrador.',
  'auth/user-not-found': 'Correo electrónico o contraseña incorrectos.',
  'auth/wrong-password': 'Correo electrónico o contraseña incorrectos.',
  'auth/invalid-credential': 'Correo electrónico o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ya existe una cuenta registrada con este correo electrónico.',
  'auth/weak-password': 'La contraseña es demasiado débil. Usa al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos fallidos. Intenta nuevamente en unos minutos.',
  'auth/network-request-failed': 'Error de conexión. Verifica tu acceso a internet e intenta nuevamente.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de completar el inicio de sesión.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana emergente de Google. Habilita los pop-ups e intenta nuevamente.',
  'auth/cancelled-popup-request': 'Se canceló la solicitud anterior de inicio de sesión con Google.',
  'auth/account-exists-with-different-credential': 'Ya existe una cuenta con ese correo usando otro método de acceso.',
  'auth/operation-not-allowed': 'Este método de inicio de sesión no está habilitado en Firebase.',
  'auth/unauthorized-domain': 'Este dominio no está autorizado para autenticación en Firebase.',
  'auth/not-configured': 'Firebase no está configurado. Completa las variables de entorno VITE_FIREBASE_*.',
  'permission-denied': 'No tienes permisos para realizar esta operación en la base de datos.',
};

interface FirebaseErrorLike {
  code: string;
  message?: string;
}

export interface SyncUserProfileOptions {
  overrideDisplayName?: string;
  forceRefreshToken?: boolean;
}

export class AuthConfigurationError extends Error {
  readonly code = 'auth/not-configured';

  constructor() {
    super(AUTH_ERROR_MESSAGES['auth/not-configured']);
    this.name = 'AuthConfigurationError';
  }
}

function isFirebaseErrorLike(error: unknown): error is FirebaseErrorLike {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  );
}

/**
 * Translates Firebase Auth/Firestore error codes into clear, user-facing Spanish messages.
 */
export function mapAuthError(error: unknown): string {
  if (isFirebaseErrorLike(error)) {
    const mapped = AUTH_ERROR_MESSAGES[error.code];
    if (mapped) {
      return mapped;
    }
  }

  return 'Ocurrió un error inesperado en la autenticación. Intenta nuevamente.';
}

function requireFirebaseServices(): { auth: Auth; db: Firestore } {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();

  if (!auth || !db) {
    throw new AuthConfigurationError();
  }

  return { auth, db };
}

async function ensureSessionPersistence(auth: Auth): Promise<void> {
  await setPersistence(auth, browserLocalPersistence);
}

async function resolveAdminClaim(
  firebaseUser: FirebaseUser,
  forceRefresh = false,
): Promise<boolean> {
  const tokenResult = await getIdTokenResult(firebaseUser, forceRefresh);
  return tokenResult.claims.admin === true;
}

function resolveAuthoritativeRole(isAdmin: boolean): UserRole {
  return isAdmin ? 'admin' : 'customer';
}

function isTimestampLike(value: unknown): value is { toDate: () => Date } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  );
}

function normalizeTimestamp(value: unknown): string {
  if (isTimestampLike(value)) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function toUserSummary(profile: UserProfile, isAdmin: boolean): User {
  return {
    uid: profile.uid,
    email: profile.email,
    displayName: profile.displayName,
    photoURL: profile.photoURL,
    role: resolveAuthoritativeRole(isAdmin),
    isAdmin,
  };
}

function buildProfileFromSnapshot(
  firebaseUser: FirebaseUser,
  data: Record<string, unknown>,
  isAdmin: boolean,
): UserProfile {
  return {
    uid: firebaseUser.uid,
    email:
      typeof data.email === 'string' && data.email.length > 0
        ? data.email
        : firebaseUser.email ?? '',
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : firebaseUser.displayName,
    photoURL:
      typeof data.photoURL === 'string' ? data.photoURL : firebaseUser.photoURL,
    role: resolveAuthoritativeRole(isAdmin),
    isAdmin,
    createdAt: normalizeTimestamp(data.createdAt),
    updatedAt: normalizeTimestamp(data.updatedAt),
  };
}

async function createCustomerProfile(
  db: Firestore,
  firebaseUser: FirebaseUser,
  isAdmin: boolean,
  overrideDisplayName?: string,
): Promise<UserProfile> {
  const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
  const displayName =
    overrideDisplayName?.trim() || firebaseUser.displayName || null;
  const email = firebaseUser.email ?? '';
  const photoURL = firebaseUser.photoURL ?? null;

  await setDoc(userRef, {
    uid: firebaseUser.uid,
    email,
    displayName,
    photoURL,
    role: 'customer',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const nowIso = new Date().toISOString();
  return {
    uid: firebaseUser.uid,
    email,
    displayName,
    photoURL,
    role: resolveAuthoritativeRole(isAdmin),
    isAdmin,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Retrieves or creates the Firestore user profile while computing admin authorization
 * exclusively from the Firebase Auth ID token custom claim (`admin === true`).
 */
export async function syncUserProfile(
  firebaseUser: FirebaseUser,
  options: SyncUserProfileOptions = {},
): Promise<AuthSessionResult> {
  const { db } = requireFirebaseServices();
  const [isAdmin, snapshot] = await Promise.all([
    resolveAdminClaim(firebaseUser, options.forceRefreshToken ?? false),
    getDoc(doc(db, USERS_COLLECTION, firebaseUser.uid)),
  ]);

  const profile = snapshot.exists()
    ? buildProfileFromSnapshot(
        firebaseUser,
        snapshot.data() as Record<string, unknown>,
        isAdmin,
      )
    : await createCustomerProfile(
        db,
        firebaseUser,
        isAdmin,
        options.overrideDisplayName,
      );

  return {
    user: toUserSummary(profile, isAdmin),
    profile,
  };
}

/**
 * Registers a new account with email/password and creates its Firestore profile with role 'customer'.
 */
export async function registerWithEmail({
  displayName,
  email,
  password,
}: RegisterCredentials): Promise<AuthSessionResult> {
  const { auth, db } = requireFirebaseServices();
  const normalizedName = displayName.trim();
  const normalizedEmail = email.trim();

  await ensureSessionPersistence(auth);
  const credential = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    password,
  );

  await updateProfile(credential.user, { displayName: normalizedName });

  const isAdmin = await resolveAdminClaim(credential.user);
  const profile = await createCustomerProfile(
    db,
    credential.user,
    isAdmin,
    normalizedName,
  );

  return {
    user: toUserSummary(profile, isAdmin),
    profile,
  };
}

/**
 * Signs in with email and password while preserving persistent session state.
 */
export async function loginWithEmail({
  email,
  password,
}: LoginCredentials): Promise<AuthSessionResult> {
  const { auth } = requireFirebaseServices();
  await ensureSessionPersistence(auth);
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );

  return syncUserProfile(credential.user);
}

/**
 * Signs in using Google OAuth popup and assigns 'customer' role on first login.
 */
export async function loginWithGoogle(): Promise<AuthSessionResult> {
  const { auth } = requireFirebaseServices();
  await ensureSessionPersistence(auth);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const credential = await signInWithPopup(auth, provider);
  return syncUserProfile(credential.user);
}

/**
 * Forces an ID token refresh for the current user and returns updated session & claims.
 */
export async function refreshAuthSession(): Promise<AuthSessionResult | null> {
  const auth = getFirebaseAuth();
  const currentUser = auth?.currentUser;

  if (!currentUser) {
    return null;
  }

  return syncUserProfile(currentUser, { forceRefreshToken: true });
}

/**
 * Signs out the currently authenticated user.
 */
export async function logoutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    return;
  }

  await signOut(auth);
}

/**
 * Subscribes to Firebase Auth ID token and session changes, ensuring custom claims stay in sync.
 */
export function subscribeToAuthState(
  onUserChange: (firebaseUser: FirebaseUser | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const auth = getFirebaseAuth();
  if (!auth) {
    onUserChange(null);
    return () => {};
  }

  return onIdTokenChanged(auth, onUserChange, onError);
}
