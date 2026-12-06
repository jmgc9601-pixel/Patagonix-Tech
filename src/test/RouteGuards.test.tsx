import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../app/routes/AppRoutes';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import { CartProvider } from '../features/cart/CartProvider';

function renderRoutesWithAuth(
  initialRoute: string,
  overrides?: Partial<AuthContextValue>,
) {
  const defaultValue: AuthContextValue = {
    user: null,
    profile: null,
    role: null,
    isAuthenticated: false,
    isAdmin: false,
    initializing: false,
    loading: false,
    error: null,
    login: vi.fn().mockResolvedValue(null),
    register: vi.fn().mockResolvedValue(null),
    loginWithGoogle: vi.fn().mockResolvedValue(null),
    logout: vi.fn().mockResolvedValue(undefined),
    clearError: vi.fn(),
    ...overrides,
  };

  return render(
    <AuthContext.Provider value={defaultValue}>
      <CartProvider>
       <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
       </MemoryRouter>
      </CartProvider>
    </AuthContext.Provider>,
  );
}

const customerUser: User = {
  uid: 'cust-1',
  email: 'cliente@patagonix.tech',
  displayName: 'Cliente Demo',
  photoURL: null,
  role: 'customer',
};

const adminUser: User = {
  uid: 'admin-1',
  email: 'admin@patagonix.tech',
  displayName: 'Admin Demo',
  photoURL: null,
  role: 'admin',
};

describe('Route protection (ProtectedRoute & AdminRoute)', () => {
  it('displays loading indicator while authentication session is initializing', () => {
    renderRoutesWithAuth('/profile', { initializing: true });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Verificando sesión...',
    );
    expect(
      screen.queryByRole('heading', { name: 'Iniciar sesión' }),
    ).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users from /profile to /login', () => {
    renderRoutesWithAuth('/profile');

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /admin to /login', () => {
    renderRoutesWithAuth('/admin');

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
  });

  it('allows authenticated customer to access /profile', () => {
    renderRoutesWithAuth('/profile', {
      user: customerUser,
      role: 'customer',
      isAuthenticated: true,
      isAdmin: false,
    });

    expect(
      screen.getByRole('heading', { name: 'Mi perfil' }),
    ).toBeInTheDocument();
    expect(screen.getByText('cliente@patagonix.tech')).toBeInTheDocument();
  });

  it('blocks customer access to /admin and redirects to /unauthorized', () => {
    renderRoutesWithAuth('/admin', {
      user: customerUser,
      role: 'customer',
      isAuthenticated: true,
      isAdmin: false,
    });

    expect(
      screen.getByRole('heading', { name: 'Acceso restringido' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Panel de administración' }),
    ).not.toBeInTheDocument();
  });

  it('allows authenticated admin to access /admin', () => {
    renderRoutesWithAuth('/admin', {
      user: adminUser,
      role: 'admin',
      isAuthenticated: true,
      isAdmin: true,
    });

    expect(
      screen.getByRole('heading', { name: 'Panel de administración' }),
    ).toBeInTheDocument();
    expect(screen.getByText('admin@patagonix.tech')).toBeInTheDocument();
  });
});
