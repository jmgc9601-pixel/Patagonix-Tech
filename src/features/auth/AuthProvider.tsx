import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AuthContext } from './AuthContext';
import {
  loginWithEmail,
  loginWithGoogle as signInWithGoogleService,
  logoutUser,
  mapAuthError,
  refreshAuthSession,
  registerWithEmail,
  subscribeToAuthState,
  syncUserProfile,
} from './auth.service';
import type {
  AuthContextValue,
  AuthSessionResult,
  LoginCredentials,
  RegisterCredentials,
  User,
  UserProfile,
} from './auth.types';

/**
 * Provides Firebase authentication state, custom-claim authorization (`admin === true`),
 * and auth actions to the application tree.
 */
export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const mutationInFlightRef = useRef<boolean>(false);
  const authSyncVersionRef = useRef<number>(0);

  const applySession = useCallback((session: AuthSessionResult | null) => {
    setUser(session?.user ?? null);
    setProfile(session?.profile ?? null);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = subscribeToAuthState(
      (firebaseUser) => {
        if (!isMounted || mutationInFlightRef.current) {
          return;
        }

        const currentVersion = ++authSyncVersionRef.current;

        if (!firebaseUser) {
          applySession(null);
          setInitializing(false);
          return;
        }

        void syncUserProfile(firebaseUser)
          .then((session) => {
            if (!isMounted || currentVersion !== authSyncVersionRef.current) {
              return;
            }
            applySession(session);
            setError(null);
          })
          .catch((syncError: unknown) => {
            if (!isMounted || currentVersion !== authSyncVersionRef.current) {
              return;
            }
            applySession(null);
            setError(mapAuthError(syncError));
          })
          .finally(() => {
            if (isMounted && currentVersion === authSyncVersionRef.current) {
              setInitializing(false);
            }
          });
      },
      (listenerError) => {
        if (!isMounted) {
          return;
        }
        applySession(null);
        setError(mapAuthError(listenerError));
        setInitializing(false);
      },
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [applySession]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const runAuthMutation = useCallback(
    async (
      action: () => Promise<AuthSessionResult | null>,
    ): Promise<User | null> => {
      setError(null);
      setLoading(true);
      mutationInFlightRef.current = true;
      authSyncVersionRef.current += 1;

      try {
        const session = await action();
        applySession(session);
        setInitializing(false);
        return session?.user ?? null;
      } catch (authError: unknown) {
        setError(mapAuthError(authError));
        return null;
      } finally {
        mutationInFlightRef.current = false;
        setLoading(false);
      }
    },
    [applySession],
  );

  const login = useCallback(
    (credentials: LoginCredentials) =>
      runAuthMutation(() => loginWithEmail(credentials)),
    [runAuthMutation],
  );

  const register = useCallback(
    (payload: RegisterCredentials) =>
      runAuthMutation(() => registerWithEmail(payload)),
    [runAuthMutation],
  );

  const loginWithGoogle = useCallback(
    () => runAuthMutation(() => signInWithGoogleService()),
    [runAuthMutation],
  );

  const refreshSession = useCallback(
    () => runAuthMutation(() => refreshAuthSession()),
    [runAuthMutation],
  );

  const logout = useCallback(async () => {
    setError(null);
    setLoading(true);
    mutationInFlightRef.current = true;
    authSyncVersionRef.current += 1;

    try {
      await logoutUser();
      applySession(null);
    } catch (logoutError: unknown) {
      setError(mapAuthError(logoutError));
    } finally {
      mutationInFlightRef.current = false;
      setLoading(false);
    }
  }, [applySession]);

  const isAdmin = user?.isAdmin === true;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      role: user ? (isAdmin ? 'admin' : 'customer') : null,
      isAuthenticated: user !== null,
      isAdmin,
      initializing,
      loading,
      error,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshSession,
      clearError,
    }),
    [
      user,
      profile,
      isAdmin,
      initializing,
      loading,
      error,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshSession,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
