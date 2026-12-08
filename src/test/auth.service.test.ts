import type {
  Auth,
  IdTokenResult,
  User as FirebaseUser,
  UserCredential,
} from 'firebase/auth';
import type {
  DocumentReference,
  DocumentSnapshot,
  Firestore,
} from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const authMocks = vi.hoisted(() => ({
  browserLocalPersistence: { type: 'LOCAL' },
  createUserWithEmailAndPassword: vi.fn(),
  getIdTokenResult: vi.fn(),
  onIdTokenChanged: vi.fn(),
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  setCustomParameters: vi.fn(),
}));

const firestoreMocks = vi.hoisted(() => ({
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'MOCK_SERVER_TIMESTAMP'),
}));

const configMocks = vi.hoisted(() => ({
  getFirebaseAuth: vi.fn(),
  getFirebaseDb: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  browserLocalPersistence: authMocks.browserLocalPersistence,
  createUserWithEmailAndPassword: authMocks.createUserWithEmailAndPassword,
  getIdTokenResult: authMocks.getIdTokenResult,
  onIdTokenChanged: authMocks.onIdTokenChanged,
  setPersistence: authMocks.setPersistence,
  signInWithEmailAndPassword: authMocks.signInWithEmailAndPassword,
  signInWithPopup: authMocks.signInWithPopup,
  signOut: authMocks.signOut,
  updateProfile: authMocks.updateProfile,
  GoogleAuthProvider: class MockGoogleAuthProvider {
    setCustomParameters = authMocks.setCustomParameters;
  },
}));

vi.mock('firebase/firestore', () => ({
  doc: firestoreMocks.doc,
  getDoc: firestoreMocks.getDoc,
  setDoc: firestoreMocks.setDoc,
  serverTimestamp: firestoreMocks.serverTimestamp,
}));

vi.mock('../services/firebase/firebaseConfig', () => ({
  getFirebaseAuth: configMocks.getFirebaseAuth,
  getFirebaseDb: configMocks.getFirebaseDb,
}));

import {
  AuthConfigurationError,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  mapAuthError,
  refreshAuthSession,
  registerWithEmail,
  subscribeToAuthState,
} from '../features/auth/auth.service';

const mockAuth = { name: 'mock-auth', currentUser: null } as unknown as Auth;
const mockDb = { type: 'firestore' } as unknown as Firestore;
const mockDocRef = { id: 'uid-123' } as unknown as DocumentReference;

function createMockFirebaseUser(
  overrides?: Partial<FirebaseUser>,
): FirebaseUser {
  return {
    uid: 'uid-123',
    email: 'cliente@patagonix.tech',
    displayName: 'Cliente Demo',
    photoURL: null,
    ...overrides,
  } as unknown as FirebaseUser;
}

function createCredential(user: FirebaseUser): UserCredential {
  return { user } as unknown as UserCredential;
}

function createSnapshot(
  exists: boolean,
  data?: Record<string, unknown>,
): DocumentSnapshot {
  return {
    exists: () => exists,
    data: () => data,
  } as unknown as DocumentSnapshot;
}

function createTokenResult(claims: Record<string, unknown> = {}): IdTokenResult {
  return { claims } as unknown as IdTokenResult;
}

describe('auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (mockAuth as unknown as { currentUser: FirebaseUser | null }).currentUser =
      null;
    configMocks.getFirebaseAuth.mockReturnValue(mockAuth);
    configMocks.getFirebaseDb.mockReturnValue(mockDb);
    authMocks.setPersistence.mockResolvedValue(undefined);
    authMocks.updateProfile.mockResolvedValue(undefined);
    authMocks.signOut.mockResolvedValue(undefined);
    authMocks.getIdTokenResult.mockResolvedValue(createTokenResult({}));
    firestoreMocks.doc.mockReturnValue(mockDocRef);
    firestoreMocks.setDoc.mockResolvedValue(undefined);
  });

  it('registers with email/password, sets persistence, and creates a customer profile in users/{uid}', async () => {
    const firebaseUser = createMockFirebaseUser({
      uid: 'new-user-1',
      email: 'ana@patagonix.tech',
      displayName: null,
    });
    authMocks.createUserWithEmailAndPassword.mockResolvedValue(
      createCredential(firebaseUser),
    );

    const session = await registerWithEmail({
      displayName: 'Ana Pérez',
      email: 'ana@patagonix.tech',
      password: 'Password123',
    });

    expect(authMocks.setPersistence).toHaveBeenCalledWith(
      mockAuth,
      authMocks.browserLocalPersistence,
    );
    expect(authMocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      mockAuth,
      'ana@patagonix.tech',
      'Password123',
    );
    expect(authMocks.updateProfile).toHaveBeenCalledWith(firebaseUser, {
      displayName: 'Ana Pérez',
    });
    expect(authMocks.getIdTokenResult).toHaveBeenCalledWith(
      firebaseUser,
      false,
    );
    expect(firestoreMocks.setDoc).toHaveBeenCalledWith(mockDocRef, {
      uid: 'new-user-1',
      email: 'ana@patagonix.tech',
      displayName: 'Ana Pérez',
      photoURL: null,
      role: 'customer',
      createdAt: 'MOCK_SERVER_TIMESTAMP',
      updatedAt: 'MOCK_SERVER_TIMESTAMP',
    });
    expect(session.user.isAdmin).toBe(false);
    expect(session.user.role).toBe('customer');
  });

  it('grants admin authorization ONLY when custom claim admin === true via getIdTokenResult', async () => {
    const firebaseUser = createMockFirebaseUser({
      uid: 'admin-1',
      email: 'jmgc.9601@gmail.com',
      displayName: 'Admin Patagonix',
    });
    authMocks.signInWithEmailAndPassword.mockResolvedValue(
      createCredential(firebaseUser),
    );
    authMocks.getIdTokenResult.mockResolvedValue(
      createTokenResult({ admin: true }),
    );
    firestoreMocks.getDoc.mockResolvedValue(
      createSnapshot(true, {
        uid: 'admin-1',
        email: 'jmgc.9601@gmail.com',
        displayName: 'Admin Patagonix',
        photoURL: null,
        role: 'customer',
        createdAt: { toDate: () => new Date('2026-12-04T12:00:00.000Z') },
        updatedAt: { toDate: () => new Date('2026-12-04T12:00:00.000Z') },
      }),
    );

    const session = await loginWithEmail({
      email: 'jmgc.9601@gmail.com',
      password: 'SecretPassword',
    });

    expect(authMocks.getIdTokenResult).toHaveBeenCalledWith(
      firebaseUser,
      false,
    );
    expect(session.user.isAdmin).toBe(true);
    expect(session.user.role).toBe('admin');
  });

  it('ignores tampered role: "admin" in Firestore when token claim admin is not true', async () => {
    const firebaseUser = createMockFirebaseUser({
      uid: 'attacker-1',
      email: 'attacker@patagonix.tech',
    });
    authMocks.signInWithEmailAndPassword.mockResolvedValue(
      createCredential(firebaseUser),
    );
    authMocks.getIdTokenResult.mockResolvedValue(createTokenResult({}));
    firestoreMocks.getDoc.mockResolvedValue(
      createSnapshot(true, {
        uid: 'attacker-1',
        email: 'attacker@patagonix.tech',
        displayName: 'Attacker',
        photoURL: null,
        role: 'admin',
      }),
    );

    const session = await loginWithEmail({
      email: 'attacker@patagonix.tech',
      password: 'Password123',
    });

    expect(session.user.isAdmin).toBe(false);
    expect(session.user.role).toBe('customer');
  });

  it('assigns customer role on first Google login and preserves token claim authorization', async () => {
    const googleUser = createMockFirebaseUser({
      uid: 'google-1',
      email: 'google@patagonix.tech',
      displayName: 'Google User',
      photoURL: 'https://example.com/avatar.png',
    });
    authMocks.signInWithPopup.mockResolvedValue(createCredential(googleUser));
    firestoreMocks.getDoc.mockResolvedValueOnce(createSnapshot(false));

    const firstLogin = await loginWithGoogle();

    expect(authMocks.setCustomParameters).toHaveBeenCalledWith({
      prompt: 'select_account',
    });
    expect(firestoreMocks.setDoc).toHaveBeenCalledWith(mockDocRef, {
      uid: 'google-1',
      email: 'google@patagonix.tech',
      displayName: 'Google User',
      photoURL: 'https://example.com/avatar.png',
      role: 'customer',
      createdAt: 'MOCK_SERVER_TIMESTAMP',
      updatedAt: 'MOCK_SERVER_TIMESTAMP',
    });
    expect(firstLogin.user.isAdmin).toBe(false);
    expect(firstLogin.user.role).toBe('customer');
  });

  it('forces token refresh in refreshAuthSession to pick up new custom claims', async () => {
    const currentUser = createMockFirebaseUser({
      uid: 'admin-1',
      email: 'jmgc.9601@gmail.com',
    });
    (mockAuth as unknown as { currentUser: FirebaseUser | null }).currentUser =
      currentUser;
    authMocks.getIdTokenResult.mockResolvedValue(
      createTokenResult({ admin: true }),
    );
    firestoreMocks.getDoc.mockResolvedValue(
      createSnapshot(true, {
        uid: 'admin-1',
        email: 'jmgc.9601@gmail.com',
        role: 'customer',
      }),
    );

    const refreshed = await refreshAuthSession();

    expect(authMocks.getIdTokenResult).toHaveBeenCalledWith(currentUser, true);
    expect(refreshed?.user.isAdmin).toBe(true);
    expect(refreshed?.user.role).toBe('admin');
  });

  it('logs out through Firebase Auth signOut', async () => {
    await logoutUser();
    expect(authMocks.signOut).toHaveBeenCalledWith(mockAuth);
  });

  it('throws AuthConfigurationError when Firebase is not configured', async () => {
    configMocks.getFirebaseAuth.mockReturnValue(null);
    configMocks.getFirebaseDb.mockReturnValue(null);

    await expect(
      loginWithEmail({ email: 'test@test.com', password: 'password' }),
    ).rejects.toBeInstanceOf(AuthConfigurationError);
  });

  it('subscribes via onIdTokenChanged so token refreshes update session state', () => {
    configMocks.getFirebaseAuth.mockReturnValueOnce(null);
    const onUser = vi.fn();
    const unsubUnconfigured = subscribeToAuthState(onUser);
    expect(onUser).toHaveBeenCalledWith(null);
    unsubUnconfigured();

    const mockUnsub = vi.fn();
    configMocks.getFirebaseAuth.mockReturnValueOnce(mockAuth);
    authMocks.onIdTokenChanged.mockReturnValueOnce(mockUnsub);
    const unsubConfigured = subscribeToAuthState(onUser);
    expect(authMocks.onIdTokenChanged).toHaveBeenCalledWith(
      mockAuth,
      onUser,
      undefined,
    );
    unsubConfigured();
    expect(mockUnsub).toHaveBeenCalled();
  });

  it('maps Firebase error codes into understandable Spanish messages', () => {
    expect(mapAuthError({ code: 'auth/invalid-credential' })).toBe(
      'Correo electrónico o contraseña incorrectos.',
    );
    expect(mapAuthError({ code: 'auth/email-already-in-use' })).toBe(
      'Ya existe una cuenta registrada con este correo electrónico.',
    );
    expect(mapAuthError(new Error('unknown'))).toBe(
      'Ocurrió un error inesperado en la autenticación. Intenta nuevamente.',
    );
  });
});
