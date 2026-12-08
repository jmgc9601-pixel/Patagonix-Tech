import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Timestamp } from 'firebase/firestore';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import type { Order } from '../features/orders/order.types';

const orderServiceMocks = vi.hoisted(() => ({
  getUserOrders: vi.fn(),
}));

vi.mock('../features/orders/order.service', () => ({
  getUserOrders: orderServiceMocks.getUserOrders,
}));

import { OrderHistoryPage } from '../features/orders/OrderHistoryPage';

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

function renderOrderHistoryPage() {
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
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('OrderHistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays loading state while fetching user orders', () => {
    orderServiceMocks.getUserOrders.mockImplementation(
      () => new Promise(() => {}),
    );

    renderOrderHistoryPage();

    expect(
      screen.getByRole('heading', { name: 'Mis pedidos' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Cargando tus pedidos' }),
    ).toBeInTheDocument();
  });

  it('displays error message with a working retry button', async () => {
    orderServiceMocks.getUserOrders
      .mockRejectedValueOnce(new Error('Error temporal de red'))
      .mockResolvedValueOnce([]);

    renderOrderHistoryPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error temporal de red',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => {
      expect(orderServiceMocks.getUserOrders).toHaveBeenCalledTimes(2);
    });
    expect(
      await screen.findByText('Aún no tienes pedidos'),
    ).toBeInTheDocument();
  });

  it('displays empty state with a link back to catalog', async () => {
    orderServiceMocks.getUserOrders.mockResolvedValue([]);

    renderOrderHistoryPage();

    expect(
      await screen.findByText('Aún no tienes pedidos'),
    ).toBeInTheDocument();
    const catalogLink = screen.getByRole('link', { name: 'Ir al catálogo' });
    expect(catalogLink).toHaveAttribute('href', '/');
  });

  it('renders user orders with status badges, product counts, totals, and detail links', async () => {
    const sampleOrders: Order[] = [
      {
        id: 'ord-abc-1',
        userId: 'user-1',
        userEmail: 'cliente@patagonix.tech',
        items: [
          {
            productId: 'p-1',
            name: 'Mouse Pro',
            price: 120000,
            quantity: 2,
            imageUrl: null,
          },
          {
            productId: 'p-2',
            name: 'Pad XL',
            price: 60000,
            quantity: 1,
            imageUrl: null,
          },
        ],
        total: 300000,
        status: 'completed',
        paymentMethod: 'simulated',
        paymentStatus: 'paid',
        createdAt: createTimestamp('2026-12-06T15:30:00.000Z'),
        updatedAt: createTimestamp('2026-12-06T15:35:00.000Z'),
      },
    ];

    orderServiceMocks.getUserOrders.mockResolvedValue(sampleOrders);

    renderOrderHistoryPage();

    expect(await screen.findByText('Pedido #ord-abc-1')).toBeInTheDocument();
    expect(orderServiceMocks.getUserOrders).toHaveBeenCalledWith('user-1');
    expect(screen.getByText('Completado')).toBeInTheDocument();
    expect(screen.getByText('3 productos')).toBeInTheDocument();
    expect(screen.getByText(/300\.000/)).toBeInTheDocument();

    const detailLink = screen.getByRole('link', { name: 'Ver detalle' });
    expect(detailLink).toHaveAttribute('href', '/orders/ord-abc-1');
  });
});
