import type { PropsWithChildren } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { useAuth } from './useAuth';

/**
 * Route guard restricting access exclusively to users with the 'admin' role.
 */
export function AdminRoute({ children }: PropsWithChildren) {
  const { isAuthenticated, isAdmin, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <AuthLoadingScreen message="Verificando permisos..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
