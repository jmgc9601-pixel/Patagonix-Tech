import type { Auth, User as FirebaseUser, UserCredential } from 'firebase/auth';
import type { DocumentReference, DocumentSnapshot, Firestore } from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const authMocks = vi.hoisted(() => ({
  browserLocalPersistence: { type: 'LOCAL' },
  createUserWithEmailAndPassword: vi.fn(),
  onAuthStateChanged: vi.fn(),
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
  onAuthStateChanged: authMocks.onAuthStateChanged,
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
  registerWithEmail,
  subscribeToAuthState,
} from '../features/auth/auth.service';

const mockAuth = { name: 'mock-auth' } as unknown as Auth;
const mockDb = { type: 'firestore' } as unknown as Firestore;
const mockDocRef = { id: 'uid-123' } as unknown as DocumentReference;

function createMockFirebaseUser(overrides?: Partial<FirebaseUser>): FirebaseUser {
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

describe('auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    configMocks.getFirebaseAuth.mockReturnValue(mockAuth);
    configMocks.getFirebaseDb.mockReturnValue(mockDb);
    authMocks.setPersistence.mockResolvedValue(undefined);
    authMocks.updateProfile.mockResolvedValue(undefined);
    authMocks.signOut.mockResolvedValue(undefined);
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
    expect(firestoreMocks.doc).toHaveBeenCalledWith(
      mockDb,
      'users',
      'new-user-1',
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
    expect(session.user.role).toBe('customer');
    expect(session.profile.displayName).toBe('Ana Pérez');
  });

  it('logs in with email/password and preserves existing admin role from Firestore', async () => {
    const firebaseUser = createMockFirebaseUser({
      uid: 'admin-1',
      email: 'admin@patagonix.tech',
      displayName: 'Admin Patagonix',
    });
    authMocks.signInWithEmailAndPassword.mockResolvedValue(
      createCredential(firebaseUser),
    );
    firestoreMocks.getDoc.mockResolvedValue(
      createSnapshot(true, {
        uid: 'admin-1',
        email: 'admin@patagonix.tech',
        displayName: 'Admin Patagonix',
        photoURL: null,
        role: 'admin',
        createdAt: { toDate: () => new Date('2026-12-04T12:00:00.000Z') },
        updatedAt: { toDate: () => new Date('2026-12-04T12:00:00.000Z') },
      }),
    );

    const session = await loginWithEmail({
      email: 'admin@patagonix.tech',
      password: 'SecretPassword',
    });

    expect(authMocks.setPersistence).toHaveBeenCalledWith(
      mockAuth,
      authMocks.browserLocalPersistence,
    );
    expect(authMocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
      mockAuth,
      'admin@patagonix.tech',
      'SecretPassword',
    );
    expect(firestoreMocks.setDoc).not.toHaveBeenCalled();
    expect(session.user.role).toBe('admin');
    expect(session.profile.createdAt).toBe('2026-12-04T12:00:00.000Z');
  });

  it('assigns customer role on first Google login and keeps existing role on subsequent logins', async () => {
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
    expect(firstLogin.user.role).toBe('customer');

    vi.clearAllMocks();
    configMocks.getFirebaseAuth.mockReturnValue(mockAuth);
    configMocks.getFirebaseDb.mockReturnValue(mockDb);
    authMocks.setPersistence.mockResolvedValue(undefined);
    authMocks.signInWithPopup.mockResolvedValue(createCredential(googleUser));
    firestoreMocks.doc.mockReturnValue(mockDocRef);
    firestoreMocks.getDoc.mockResolvedValueOnce(
      createSnapshot(true, {
        uid: 'google-1',
        email: 'google@patagonix.tech',
        displayName: 'Google User',
        photoURL: 'https://example.com/avatar.png',
        role: 'admin',
      }),
    );

    const secondLogin = await loginWithGoogle();
    expect(firestoreMocks.setDoc).not.toHaveBeenCalled();
    expect(secondLogin.user.role).toBe('admin');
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

  it('handles subscribeToAuthState cleanly when unconfigured or configured', () => {
    configMocks.getFirebaseAuth.mockReturnValueOnce(null);
    const onUser = vi.fn();
    const unsubUnconfigured = subscribeToAuthState(onUser);
    expect(onUser).toHaveBeenCalledWith(null);
    unsubUnconfigured();

    const mockUnsub = vi.fn();
    configMocks.getFirebaseAuth.mockReturnValueOnce(mockAuth);
    authMocks.onAuthStateChanged.mockReturnValueOnce(mockUnsub);
    const unsubConfigured = subscribeToAuthState(onUser);
    expect(authMocks.onAuthStateChanged).toHaveBeenCalledWith(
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
