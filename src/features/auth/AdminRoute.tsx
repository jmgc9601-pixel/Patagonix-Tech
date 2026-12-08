import type { PropsWithChildren } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { useAuth } from './useAuth';

/**
 * Route guard restricting access exclusively to users with the Firebase Auth `admin === true` claim.
 */
export function AdminRoute({ children }: PropsWithChildren) {
  const { user, isAuthenticated, isAdmin, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <AuthLoadingScreen message="Verificando permisos..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin || user?.isAdmin !== true) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
