import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import type { AdminOrder } from '../features/admin/admin.types';
import type { Product } from '../types/Product';

const adminServiceMocks = vi.hoisted(() => ({
  getAdminProducts: vi.fn(),
  createAdminProduct: vi.fn(),
  updateAdminProduct: vi.fn(),
  deactivateAdminProduct: vi.fn(),
  getAdminOrders: vi.fn(),
  getAdminOrderById: vi.fn(),
  updateAdminOrderStatus: vi.fn(),
}));

vi.mock('../features/admin/admin.service', () => ({
  getAdminProducts: adminServiceMocks.getAdminProducts,
  createAdminProduct: adminServiceMocks.createAdminProduct,
  updateAdminProduct: adminServiceMocks.updateAdminProduct,
  deactivateAdminProduct: adminServiceMocks.deactivateAdminProduct,
  getAdminOrders: adminServiceMocks.getAdminOrders,
  getAdminOrderById: adminServiceMocks.getAdminOrderById,
  updateAdminOrderStatus: adminServiceMocks.updateAdminOrderStatus,
}));

import { AdminDashboardPage } from '../features/admin/AdminDashboardPage';

const adminUser: User = {
  uid: 'admin-1',
  email: 'jmgc.9601@gmail.com',
  displayName: 'Admin',
  photoURL: null,
  role: 'admin',
  isAdmin: true,
};

function renderAdminDashboard() {
  const authValue: AuthContextValue = {
    user: adminUser,
    profile: null,
    role: 'admin',
    isAuthenticated: true,
    isAdmin: true,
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
      <AdminDashboardPage />
    </AuthContext.Provider>,
  );
}

const sampleProducts: Product[] = [
  {
    id: 'prod-1',
    name: 'Laptop Pro 14',
    description: 'Potente equipo',
    price: 4500000,
    category: 'Computadores',
    imageUrl: null,
    stock: 6,
    active: true,
  },
  {
    id: 'prod-2',
    name: 'Teclado Legacy',
    description: 'Descontinuado',
    price: 120000,
    category: 'Periféricos',
    imageUrl: null,
    stock: 0,
    active: false,
  },
];

const sampleOrders: AdminOrder[] = [
  {
    id: 'ord-100',
    userId: 'cust-1',
    userEmail: 'cliente@patagonix.tech',
    items: [
      {
        productId: 'prod-1',
        name: 'Laptop Pro 14',
        price: 4500000,
        quantity: 1,
        imageUrl: null,
      },
    ],
    total: 4500000,
    status: 'pending',
    paymentMethod: 'simulated',
    paymentStatus: 'pending',
    createdAt: '2026-12-07T14:00:00.000Z',
    updatedAt: '2026-12-07T14:00:00.000Z',
  },
];

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminServiceMocks.getAdminProducts.mockResolvedValue(sampleProducts);
    adminServiceMocks.getAdminOrders.mockResolvedValue(sampleOrders);
    adminServiceMocks.getAdminOrderById.mockResolvedValue(sampleOrders[0]);
  });

  it('lists active and inactive products, validates product creation, and deactivates logically', async () => {
    const createdProduct: Product = {
      id: 'prod-3',
      name: 'Mouse Ergonomic',
      description: 'Inalámbrico recargable',
      price: 180000,
      category: 'Periféricos',
      imageUrl: null,
      stock: 15,
      active: true,
    };
    adminServiceMocks.createAdminProduct.mockResolvedValue(createdProduct);
    adminServiceMocks.deactivateAdminProduct.mockResolvedValue({
      ...sampleProducts[0],
      active: false,
    });

    renderAdminDashboard();

    expect(await screen.findByText('Laptop Pro 14')).toBeInTheDocument();
    expect(screen.getByText('Teclado Legacy')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Inactivo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }));

    fireEvent.click(screen.getByRole('button', { name: 'Crear producto' }));
    expect(
      screen.getByText('El nombre del producto es obligatorio.'),
    ).toBeInTheDocument();
    expect(adminServiceMocks.createAdminProduct).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Nombre *'), {
      target: { value: 'Mouse Ergonomic' },
    });
    fireEvent.change(screen.getByLabelText('Categoría *'), {
      target: { value: 'Periféricos' },
    });
    fireEvent.change(screen.getByLabelText('Precio (COP) *'), {
      target: { value: '180000' },
    });
    fireEvent.change(screen.getByLabelText('Stock *'), {
      target: { value: '15' },
    });
    fireEvent.change(screen.getByLabelText('Descripción *'), {
      target: { value: 'Inalámbrico recargable' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crear producto' }));

    await waitFor(() => {
      expect(adminServiceMocks.createAdminProduct).toHaveBeenCalledWith({
        name: 'Mouse Ergonomic',
        category: 'Periféricos',
        price: 180000,
        stock: 15,
        description: 'Inalámbrico recargable',
        imageUrl: null,
        active: true,
      });
    });

    expect(
      await screen.findByText('Producto "Mouse Ergonomic" creado correctamente.'),
    ).toBeInTheDocument();

    const laptopCard = screen.getByText('Laptop Pro 14').closest('article');
    expect(laptopCard).not.toBeNull();
    fireEvent.click(
      within(laptopCard!).getByRole('button', { name: 'Desactivar' }),
    );

    await waitFor(() => {
      expect(adminServiceMocks.deactivateAdminProduct).toHaveBeenCalledWith(
        'prod-1',
      );
    });
    expect(
      await screen.findByText(
        'Producto "Laptop Pro 14" desactivado lógicamente.',
      ),
    ).toBeInTheDocument();
  });

  it('switches to orders tab, displays order detail, and updates order status', async () => {
    adminServiceMocks.updateAdminOrderStatus.mockResolvedValue({
      ...sampleOrders[0],
      status: 'completed',
    });

    renderAdminDashboard();

    fireEvent.click(screen.getByRole('tab', { name: 'Pedidos' }));

    expect(await screen.findByText('Pedido #ord-100')).toBeInTheDocument();
    expect(screen.getByText('cliente@patagonix.tech')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver detalle' }));

    expect(
      await screen.findByRole('region', {
        name: 'Detalle del pedido ord-100',
      }),
    ).toBeInTheDocument();
    expect(adminServiceMocks.getAdminOrderById).toHaveBeenCalledWith('ord-100');

    fireEvent.change(screen.getByLabelText('Estado del pedido ord-100'), {
      target: { value: 'completed' },
    });

    await waitFor(() => {
      expect(adminServiceMocks.updateAdminOrderStatus).toHaveBeenCalledWith(
        'ord-100',
        'completed',
      );
    });
    expect(
      await screen.findByText(
        'Estado del pedido #ord-100 actualizado a "Completado".',
      ),
    ).toBeInTheDocument();
  });
});
