import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Timestamp } from 'firebase/firestore';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import type { Order } from '../features/orders/order.types';

const orderServiceMocks = vi.hoisted(() => ({
  getOrderById: vi.fn(),
}));

vi.mock('../features/orders/order.service', () => ({
  getOrderById: orderServiceMocks.getOrderById,
}));

import { OrderDetailPage } from '../features/orders/OrderDetailPage';

const authenticatedUser: User = {
  uid: 'user-1',
  email: 'cliente@patagonix.tech',
  displayName: 'Cliente Demo',
  photoURL: null,
  role: 'customer',
  isAdmin: false,
};

function createTimestamp(iso: string): Timestamp {
  return {
    toDate: () => new Date(iso),
  } as unknown as Timestamp;
}

function renderOrderDetailPage(route = '/orders/ord-123') {
  const authValue: AuthContextValue = {
    user: authenticatedUser,
    profile: null,
    role: 'customer',
    isAuthenticated: true,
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
  };

  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/orders/:orderId" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('OrderDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays loading indicator while fetching order detail', () => {
    orderServiceMocks.getOrderById.mockImplementation(
      () => new Promise(() => {}),
    );

    renderOrderDetailPage();

    expect(
      screen.getByRole('status', { name: 'Cargando detalle del pedido' }),
    ).toBeInTheDocument();
  });

  it('renders complete read-only order details including items and payment info', async () => {
    const sampleOrder: Order = {
      id: 'ord-123',
      userId: 'user-1',
      userEmail: 'cliente@patagonix.tech',
      items: [
        {
          productId: 'prod-1',
          name: 'Monitor 27" 4K',
          price: 1250000,
          quantity: 1,
          imageUrl: 'https://example.com/monitor.jpg',
        },
        {
          productId: 'prod-2',
          name: 'Cable USB-C',
          price: 45000,
          quantity: 2,
          imageUrl: null,
        },
      ],
      total: 1340000,
      status: 'processing',
      paymentMethod: 'simulated',
      paymentStatus: 'pending',
      createdAt: createTimestamp('2026-12-06T20:15:00.000Z'),
      updatedAt: createTimestamp('2026-12-06T20:15:00.000Z'),
    };

    orderServiceMocks.getOrderById.mockResolvedValue(sampleOrder);

    renderOrderDetailPage('/orders/ord-123');

    expect(
      await screen.findByRole('heading', { name: 'Pedido #ord-123' }),
    ).toBeInTheDocument();
    expect(orderServiceMocks.getOrderById).toHaveBeenCalledWith(
      'ord-123',
      'user-1',
    );
    expect(screen.getByText('En proceso')).toBeInTheDocument();
    expect(screen.getByText('Monitor 27" 4K')).toBeInTheDocument();
    expect(screen.getByAltText('Monitor 27" 4K')).toHaveAttribute(
      'src',
      'https://example.com/monitor.jpg',
    );
    expect(screen.getByText('Cable USB-C')).toBeInTheDocument();
    expect(screen.getByText(/Precio unitario:.*1\.250\.000/)).toBeInTheDocument();
    expect(screen.getByText('Cantidad: 2')).toBeInTheDocument();
    expect(screen.getByText('Pago simulado')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText(/1\.340\.000/)).toBeInTheDocument();

    const backLink = screen.getByRole('link', {
      name: 'Volver a mis pedidos',
    });
    expect(backLink).toHaveAttribute('href', '/orders');
  });

  it('renders not-found message when order does not exist or belongs to another user', async () => {
    orderServiceMocks.getOrderById.mockResolvedValue(null);

    renderOrderDetailPage('/orders/other-order');

    expect(
      await screen.findByRole('heading', { name: 'Pedido no encontrado' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Volver a mis pedidos' }),
    ).toHaveAttribute('href', '/orders');
  });

  it('handles unauthorized error and transient errors cleanly', async () => {
    orderServiceMocks.getOrderById.mockRejectedValueOnce(
      new Error('No tienes permisos para acceder a este pedido.'),
    );

    renderOrderDetailPage('/orders/forbidden-order');

    expect(
      await screen.findByRole('heading', { name: 'Acceso no autorizado' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
  });

  it('allows retrying on transient errors', async () => {
    orderServiceMocks.getOrderById
      .mockRejectedValueOnce(new Error('Fallo de conexión temporal'))
      .mockResolvedValueOnce(null);

    renderOrderDetailPage('/orders/ord-123');

    expect(
      await screen.findByRole('heading', {
        name: 'No pudimos cargar el pedido',
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => {
      expect(orderServiceMocks.getOrderById).toHaveBeenCalledTimes(2);
    });
    expect(
      await screen.findByRole('heading', { name: 'Pedido no encontrado' }),
    ).toBeInTheDocument();
  });
});
