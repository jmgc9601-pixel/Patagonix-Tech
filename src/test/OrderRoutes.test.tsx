import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../app/routes/AppRoutes';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import { CartProvider } from '../features/cart/CartProvider';

const orderServiceMocks = vi.hoisted(() => ({
  getUserOrders: vi.fn(),
  getOrderById: vi.fn(),
}));

vi.mock('../features/orders/order.service', () => ({
  getUserOrders: orderServiceMocks.getUserOrders,
  getOrderById: orderServiceMocks.getOrderById,
}));

vi.mock('../features/products/product.service', () => ({
  getActiveProducts: vi.fn().mockResolvedValue([]),
  getActiveProductById: vi.fn().mockResolvedValue(null),
}));

const customerUser: User = {
  uid: 'cust-1',
  email: 'cliente@patagonix.tech',
  displayName: 'Cliente Demo',
  photoURL: null,
  role: 'customer',
  isAdmin: false,
};

function renderAppRoute(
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

describe('Orders routes & navigation visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orderServiceMocks.getUserOrders.mockResolvedValue([]);
    orderServiceMocks.getOrderById.mockResolvedValue(null);
  });

  it('redirects unauthenticated users from /orders and /orders/:orderId to /login', () => {
    renderAppRoute('/orders');
    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /orders/:orderId to /login', () => {
    renderAppRoute('/orders/ord-1');
    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
  });

  it('hides "Mis pedidos" navigation link when unauthenticated', () => {
    renderAppRoute('/');
    expect(
      screen.queryByRole('link', { name: 'Mis pedidos' }),
    ).not.toBeInTheDocument();
  });

  it('shows "Mis pedidos" link and renders /orders for authenticated users', async () => {
    renderAppRoute('/orders', {
      user: customerUser,
      role: 'customer',
      isAuthenticated: true,
    });

    const navLink = screen.getByRole('link', { name: 'Mis pedidos' });
    expect(navLink).toHaveAttribute('href', '/orders');
    expect(
      await screen.findByRole('heading', { name: 'Mis pedidos' }),
    ).toBeInTheDocument();
  });

  it('renders /orders/:orderId inside ProtectedRoute for authenticated users', async () => {
    renderAppRoute('/orders/ord-999', {
      user: customerUser,
      role: 'customer',
      isAuthenticated: true,
    });

    expect(
      await screen.findByRole('heading', { name: 'Pedido no encontrado' }),
    ).toBeInTheDocument();
  });
});
