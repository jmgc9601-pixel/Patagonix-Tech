import { act, renderHook, waitFor } from '@testing-library/react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  loginWithEmail: vi.fn(),
  registerWithEmail: vi.fn(),
  loginWithGoogle: vi.fn(),
  logoutUser: vi.fn(),
  subscribeToAuthState: vi.fn(),
  syncUserProfile: vi.fn(),
}));

vi.mock('../features/auth/auth.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../features/auth/auth.service')>();
  return {
    ...actual,
    loginWithEmail: serviceMocks.loginWithEmail,
    registerWithEmail: serviceMocks.registerWithEmail,
    loginWithGoogle: serviceMocks.loginWithGoogle,
    logoutUser: serviceMocks.logoutUser,
    subscribeToAuthState: serviceMocks.subscribeToAuthState,
    syncUserProfile: serviceMocks.syncUserProfile,
  };
});

import { AuthProvider } from '../features/auth/AuthProvider';
import { useAuth } from '../features/auth/useAuth';
import type { AuthSessionResult, User } from '../features/auth/auth.types';

function wrapper({ children }: PropsWithChildren) {
  return <AuthProvider>{children}</AuthProvider>;
}

function createSession(role: 'customer' | 'admin' = 'customer'): AuthSessionResult {
  const user: User = {
    uid: 'user-1',
    email: 'user@patagonix.tech',
    displayName: 'Usuario Prueba',
    photoURL: null,
    role,
  };

  return {
    user,
    profile: {
      ...user,
      createdAt: '2026-12-04T15:00:00.000Z',
      updatedAt: '2026-12-04T15:00:00.000Z',
    },
  };
}

describe('AuthContext & useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws an explicit error when useAuth is used outside AuthProvider', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth debe utilizarse dentro de un AuthProvider.',
    );

    consoleErrorSpy.mockRestore();
  });

  it('restores persisted Firebase session on mount and resolves initializing state', async () => {
    let authCallback: ((user: FirebaseUser | null) => void) | undefined;

    serviceMocks.subscribeToAuthState.mockImplementation((cb) => {
      authCallback = cb;
      return vi.fn();
    });
    serviceMocks.syncUserProfile.mockResolvedValue(createSession('admin'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.initializing).toBe(true);
    expect(result.current.isAuthenticated).toBe(false);

    await act(async () => {
      authCallback?.({ uid: 'user-1' } as unknown as FirebaseUser);
    });

    await waitFor(() => {
      expect(result.current.initializing).toBe(false);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(true);
    expect(result.current.role).toBe('admin');
    expect(result.current.user?.email).toBe('user@patagonix.tech');
  });

  it('handles login, error mapping, clearError, and logout states cleanly', async () => {
    serviceMocks.subscribeToAuthState.mockImplementation((cb) => {
      cb(null);
      return vi.fn();
    });
    serviceMocks.loginWithEmail
      .mockRejectedValueOnce({ code: 'auth/invalid-credential' })
      .mockResolvedValueOnce(createSession('customer'));
    serviceMocks.logoutUser.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.initializing).toBe(false);
    });

    let loggedUser: User | null = null;
    await act(async () => {
      loggedUser = await result.current.login({
        email: 'user@patagonix.tech',
        password: 'wrong-password',
      });
    });

    expect(loggedUser).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.error).toBe(
      'Correo electrónico o contraseña incorrectos.',
    );

    act(() => {
      result.current.clearError();
    });
    expect(result.current.error).toBeNull();

    await act(async () => {
      loggedUser = await result.current.login({
        email: 'user@patagonix.tech',
        password: 'correct-password',
      });
    });

    expect(loggedUser).not.toBeNull();
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.role).toBe('customer');

    await act(async () => {
      await result.current.logout();
    });

    expect(serviceMocks.logoutUser).toHaveBeenCalledTimes(1);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('registers a customer and supports Google sign-in via context actions', async () => {
    serviceMocks.subscribeToAuthState.mockImplementation((cb) => {
      cb(null);
      return vi.fn();
    });
    serviceMocks.registerWithEmail.mockResolvedValue(createSession('customer'));
    serviceMocks.loginWithGoogle.mockResolvedValue(createSession('customer'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.initializing).toBe(false);
    });

    await act(async () => {
      await result.current.register({
        displayName: 'Usuario Prueba',
        email: 'user@patagonix.tech',
        password: 'Password123',
      });
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.role).toBe('customer');

    await act(async () => {
      await result.current.loginWithGoogle();
    });

    expect(serviceMocks.loginWithGoogle).toHaveBeenCalledTimes(1);
    expect(result.current.isAuthenticated).toBe(true);
  });
});
