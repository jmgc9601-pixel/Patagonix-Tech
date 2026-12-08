import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../app/routes/AppRoutes';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import { CartProvider } from '../features/cart/CartProvider';

vi.mock('../features/admin/admin.service', () => ({
  getAdminProducts: vi.fn().mockResolvedValue([]),
  createAdminProduct: vi.fn(),
  updateAdminProduct: vi.fn(),
  deactivateAdminProduct: vi.fn(),
  getAdminOrders: vi.fn().mockResolvedValue([]),
  getAdminOrderById: vi.fn(),
  updateAdminOrderStatus: vi.fn(),
}));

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
    refreshSession: vi.fn().mockResolvedValue(null),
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
  isAdmin: false,
};

const adminUser: User = {
  uid: 'admin-1',
  email: 'jmgc.9601@gmail.com',
  displayName: 'Admin Demo',
  photoURL: null,
  role: 'admin',
  isAdmin: true,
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

  it('blocks access to /admin if user.isAdmin is false even when context role says admin', () => {
    renderRoutesWithAuth('/admin', {
      user: { ...customerUser, role: 'admin', isAdmin: false },
      role: 'admin',
      isAuthenticated: true,
      isAdmin: false,
    });

    expect(
      screen.getByRole('heading', { name: 'Acceso restringido' }),
    ).toBeInTheDocument();
  });

  it('allows authenticated admin with custom claim to access /admin', async () => {
    renderRoutesWithAuth('/admin', {
      user: adminUser,
      role: 'admin',
      isAuthenticated: true,
      isAdmin: true,
    });

    expect(
      await screen.findByRole('heading', { name: 'Panel de administración' }),
    ).toBeInTheDocument();
    expect(screen.getByText('jmgc.9601@gmail.com')).toBeInTheDocument();
  });
});
