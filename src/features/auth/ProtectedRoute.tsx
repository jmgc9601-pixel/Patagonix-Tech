import type { PropsWithChildren } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { useAuth } from './useAuth';

/**
 * Route guard that requires an authenticated session.
 */
export function ProtectedRoute({ children }: PropsWithChildren) {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
