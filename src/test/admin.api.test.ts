import type { VercelRequest, VercelResponse } from '@vercel/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const adminMocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  collection: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}));

vi.mock('../../api/lib/firebaseAdmin', () => ({
  adminAuth: {
    verifyIdToken: adminMocks.verifyIdToken,
  },
  adminDb: {
    collection: adminMocks.collection,
  },
}));

vi.mock('firebase-admin/firestore', () => ({
  FieldValue: {
    serverTimestamp: adminMocks.serverTimestamp,
  },
}));

import orderDetailHandler from '../../api/admin/orders/[orderId]';
import ordersHandler from '../../api/admin/orders';
import productDetailHandler from '../../api/admin/products/[productId]';
import productsHandler from '../../api/admin/products';

interface MockResponse {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
}

function createMockRequest(
  overrides: Partial<{
    method: string;
    headers: Record<string, string | undefined>;
    body: unknown;
    query: Record<string, string | string[] | undefined>;
  }> = {},
): VercelRequest {
  return {
    method: 'GET',
    headers: {},
    body: undefined,
    query: {},
    ...overrides,
  } as unknown as VercelRequest;
}

function createMockResponse(): {
  res: VercelResponse;
  result: MockResponse;
} {
  const result: MockResponse = {
    statusCode: 200,
    body: undefined,
    headers: {},
  };

  const res = {
    setHeader(name: string, value: string) {
      result.headers[name] = value;
      return res;
    },
    status(code: number) {
      result.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      result.body = payload;
      return res;
    },
  } as unknown as VercelResponse;

  return { res, result };
}

describe('Admin Vercel API endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects missing Bearer token with 401 and non-admin claim with 403', async () => {
    const reqNoToken = createMockRequest({ method: 'GET' });
    const { res: res1, result: out1 } = createMockResponse();

    await productsHandler(reqNoToken, res1);
    expect(out1.statusCode).toBe(401);

    adminMocks.verifyIdToken.mockResolvedValueOnce({
      uid: 'user-1',
      admin: false,
    });
    const reqNonAdmin = createMockRequest({
      method: 'GET',
      headers: { authorization: 'Bearer valid-user-token' },
    });
    const { res: res2, result: out2 } = createMockResponse();

    await productsHandler(reqNonAdmin, res2);
    expect(out2.statusCode).toBe(403);
    expect(out2.body).toEqual({
      success: false,
      message: 'Acceso restringido a administradores.',
    });
  });

  it('lists both active and inactive products and creates validated products', async () => {
    adminMocks.verifyIdToken.mockResolvedValue({
      uid: 'admin-1',
      admin: true,
    });

    const addMock = vi.fn().mockResolvedValue({ id: 'prod-new' });
    const getMock = vi.fn().mockResolvedValue({
      docs: [
        {
          id: 'prod-2',
          data: () => ({
            name: 'Zapatilla',
            description: 'Desc',
            price: 1000,
            category: 'Accesorios',
            imageUrl: null,
            stock: 0,
            active: false,
          }),
        },
        {
          id: 'prod-1',
          data: () => ({
            name: 'Audífonos',
            description: 'Pro',
            price: 250000,
            category: 'Audio',
            imageUrl: 'https://example.com/a.jpg',
            stock: 4,
            active: true,
          }),
        },
      ],
    });

    adminMocks.collection.mockReturnValue({
      get: getMock,
      add: addMock,
    });

    const { res: resGet, result: outGet } = createMockResponse();
    await productsHandler(
      createMockRequest({
        method: 'GET',
        headers: { authorization: 'Bearer admin-token' },
      }),
      resGet,
    );

    expect(outGet.statusCode).toBe(200);
    const listBody = outGet.body as {
      success: boolean;
      products: Array<{ id: string; active: boolean }>;
    };
    expect(listBody.products).toHaveLength(2);
    expect(listBody.products[0].id).toBe('prod-1');
    expect(listBody.products[1].active).toBe(false);

    const { res: resBad, result: outBad } = createMockResponse();
    await productsHandler(
      createMockRequest({
        method: 'POST',
        headers: { authorization: 'Bearer admin-token' },
        body: {
          name: 'Mouse',
          description: 'Gamer',
          category: 'Periféricos',
          price: -50,
          stock: 5,
        },
      }),
      resBad,
    );
    expect(outBad.statusCode).toBe(400);

    const { res: resCreate, result: outCreate } = createMockResponse();
    await productsHandler(
      createMockRequest({
        method: 'POST',
        headers: { authorization: 'Bearer admin-token' },
        body: {
          name: 'Mouse Pro',
          description: 'Sensor óptico',
          category: 'Periféricos',
          price: 150000,
          stock: 12,
          imageUrl: '',
          active: true,
        },
      }),
      resCreate,
    );

    expect(outCreate.statusCode).toBe(201);
    expect(addMock).toHaveBeenCalledWith({
      name: 'Mouse Pro',
      description: 'Sensor óptico',
      category: 'Periféricos',
      price: 150000,
      stock: 12,
      imageUrl: null,
      active: true,
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    });
  });

  it('updates product fields via PATCH and performs logical deactivation via DELETE without physical removal', async () => {
    adminMocks.verifyIdToken.mockResolvedValue({
      uid: 'admin-1',
      admin: true,
    });

    const updateMock = vi.fn().mockResolvedValue(undefined);
    const deleteMock = vi.fn();
    const docGetMock = vi.fn().mockResolvedValue({
      exists: true,
      id: 'prod-1',
      data: () => ({
        name: 'Monitor 4K',
        description: 'IPS',
        price: 1200000,
        category: 'Monitores',
        imageUrl: null,
        stock: 5,
        active: true,
      }),
    });

    adminMocks.collection.mockReturnValue({
      doc: vi.fn().mockReturnValue({
        get: docGetMock,
        update: updateMock,
        delete: deleteMock,
      }),
    });

    const { res: resPatch, result: outPatch } = createMockResponse();
    await productDetailHandler(
      createMockRequest({
        method: 'PATCH',
        headers: { authorization: 'Bearer admin-token' },
        query: { productId: 'prod-1' },
        body: { price: 1150000, stock: 8 },
      }),
      resPatch,
    );

    expect(outPatch.statusCode).toBe(200);
    expect(updateMock).toHaveBeenCalledWith({
      price: 1150000,
      stock: 8,
      updatedAt: 'SERVER_TIMESTAMP',
    });

    const { res: resDelete, result: outDelete } = createMockResponse();
    await productDetailHandler(
      createMockRequest({
        method: 'DELETE',
        headers: { authorization: 'Bearer admin-token' },
        query: { productId: 'prod-1' },
      }),
      resDelete,
    );

    expect(outDelete.statusCode).toBe(200);
    expect(deleteMock).not.toHaveBeenCalled();
    expect(updateMock).toHaveBeenLastCalledWith({
      active: false,
      updatedAt: 'SERVER_TIMESTAMP',
    });
  });

  it('lists orders and validates controlled order status updates', async () => {
    adminMocks.verifyIdToken.mockResolvedValue({
      uid: 'admin-1',
      admin: true,
    });

    const orderByMock = vi.fn().mockReturnValue({
      get: vi.fn().mockResolvedValue({
        docs: [
          {
            id: 'ord-1',
            data: () => ({
              userId: 'cust-1',
              userEmail: 'cliente@patagonix.tech',
              items: [],
              total: 350000,
              status: 'pending',
              paymentMethod: 'simulated',
              paymentStatus: 'pending',
              createdAt: {
                toDate: () => new Date('2026-12-06T12:00:00.000Z'),
              },
              updatedAt: {
                toDate: () => new Date('2026-12-06T12:00:00.000Z'),
              },
            }),
          },
        ],
      }),
    });

    const orderUpdateMock = vi.fn().mockResolvedValue(undefined);
    const orderDocGetMock = vi.fn().mockResolvedValue({
      exists: true,
      id: 'ord-1',
      data: () => ({
        userId: 'cust-1',
        userEmail: 'cliente@patagonix.tech',
        items: [],
        total: 350000,
        status: 'pending',
        paymentMethod: 'simulated',
        paymentStatus: 'pending',
        createdAt: { toDate: () => new Date('2026-12-06T12:00:00.000Z') },
        updatedAt: { toDate: () => new Date('2026-12-06T12:00:00.000Z') },
      }),
    });

    adminMocks.collection.mockReturnValue({
      orderBy: orderByMock,
      doc: vi.fn().mockReturnValue({
        get: orderDocGetMock,
        update: orderUpdateMock,
      }),
    });

    const { res: resOrders, result: outOrders } = createMockResponse();
    await ordersHandler(
      createMockRequest({
        method: 'GET',
        headers: { authorization: 'Bearer admin-token' },
      }),
      resOrders,
    );

    expect(outOrders.statusCode).toBe(200);
    expect(orderByMock).toHaveBeenCalledWith('createdAt', 'desc');

    const { res: resInvalid, result: outInvalid } = createMockResponse();
    await orderDetailHandler(
      createMockRequest({
        method: 'PATCH',
        headers: { authorization: 'Bearer admin-token' },
        query: { orderId: 'ord-1' },
        body: { status: 'hacked-status' },
      }),
      resInvalid,
    );
    expect(outInvalid.statusCode).toBe(400);

    const { res: resValid, result: outValid } = createMockResponse();
    await orderDetailHandler(
      createMockRequest({
        method: 'PATCH',
        headers: { authorization: 'Bearer admin-token' },
        query: { orderId: 'ord-1' },
        body: { status: 'completed' },
      }),
      resValid,
    );

    expect(outValid.statusCode).toBe(200);
    expect(orderUpdateMock).toHaveBeenCalledWith({
      status: 'completed',
      updatedAt: 'SERVER_TIMESTAMP',
    });
  });
});
