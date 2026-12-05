import { useContext } from 'react';
import { AuthContext } from './AuthContext';
import type { AuthContextValue } from './auth.types';

/**
 * Returns the current authentication context. Must be called inside AuthProvider.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }

  return context;
}
