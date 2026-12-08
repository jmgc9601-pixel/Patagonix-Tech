import type {
  CollectionReference,
  DocumentReference,
  DocumentSnapshot,
  Firestore,
  Query,
  QueryDocumentSnapshot,
  QuerySnapshot,
} from 'firebase/firestore';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
}));

const configMocks = vi.hoisted(() => ({
  getFirebaseDb: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  Timestamp: class MockTimestamp {
    private readonly date: Date;

    constructor(date: Date) {
      this.date = date;
    }

    toDate() {
      return this.date;
    }
  },
  collection: firestoreMocks.collection,
  doc: firestoreMocks.doc,
  getDoc: firestoreMocks.getDoc,
  getDocs: firestoreMocks.getDocs,
  orderBy: firestoreMocks.orderBy,
  query: firestoreMocks.query,
  where: firestoreMocks.where,
}));

vi.mock('../services/firebase/firebaseConfig', () => ({
  getFirebaseDb: configMocks.getFirebaseDb,
}));

import { getOrderById, getUserOrders } from '../features/orders/order.service';

const mockDb = { type: 'firestore' } as unknown as Firestore;
const mockCollection = { path: 'orders' } as unknown as CollectionReference;
const mockQuery = { id: 'orders-query' } as unknown as Query;
const mockDocRef = { id: 'order-1' } as unknown as DocumentReference;
const mockWhereClause = { type: 'where' };
const mockOrderByClause = { type: 'orderBy' };

function createTimestampMock(isoDate: string) {
  return {
    toDate: () => new Date(isoDate),
  };
}

function createOrderPayload(overrides?: Record<string, unknown>) {
  return {
    userId: 'user-1',
    userEmail: 'cliente@patagonix.tech',
    items: [
      {
        productId: 'prod-1',
        name: 'Teclado Mecánico',
        price: 250000,
        quantity: 2,
        imageUrl: 'https://example.com/teclado.jpg',
      },
    ],
    total: 500000,
    status: 'pending',
    paymentMethod: 'simulated',
    paymentStatus: 'pending',
    createdAt: createTimestampMock('2026-12-06T18:00:00.000Z'),
    updatedAt: createTimestampMock('2026-12-06T18:00:00.000Z'),
    ...overrides,
  };
}

function createDocSnapshot(
  id: string,
  exists: boolean,
  data?: Record<string, unknown>,
): DocumentSnapshot {
  return {
    id,
    exists: () => exists,
    data: () => data,
  } as unknown as DocumentSnapshot;
}

describe('order.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    configMocks.getFirebaseDb.mockReturnValue(mockDb);
    firestoreMocks.collection.mockReturnValue(mockCollection);
    firestoreMocks.where.mockReturnValue(mockWhereClause);
    firestoreMocks.orderBy.mockReturnValue(mockOrderByClause);
    firestoreMocks.query.mockReturnValue(mockQuery);
    firestoreMocks.doc.mockReturnValue(mockDocRef);
  });

  describe('getUserOrders', () => {
    it('queries orders filtered by userId and sorted by createdAt desc', async () => {
      const docs = [
        {
          id: 'order-2',
          data: () =>
            createOrderPayload({
              status: 'completed',
              createdAt: null,
              updatedAt: null,
            }),
        },
        {
          id: 'order-1',
          data: () => createOrderPayload(),
        },
      ] as unknown as QueryDocumentSnapshot[];

      firestoreMocks.getDocs.mockResolvedValue({
        docs,
      } as unknown as QuerySnapshot);

      const orders = await getUserOrders('user-1');

      expect(firestoreMocks.collection).toHaveBeenCalledWith(mockDb, 'orders');
      expect(firestoreMocks.where).toHaveBeenCalledWith(
        'userId',
        '==',
        'user-1',
      );
      expect(firestoreMocks.orderBy).toHaveBeenCalledWith('createdAt', 'desc');
      expect(firestoreMocks.query).toHaveBeenCalledWith(
        mockCollection,
        mockWhereClause,
        mockOrderByClause,
      );
      expect(orders).toHaveLength(2);
      expect(orders[0]).toMatchObject({
        id: 'order-2',
        userId: 'user-1',
        status: 'completed',
        createdAt: null,
        updatedAt: null,
      });
      expect(orders[1].id).toBe('order-1');
    });

    it('rejects empty uid or unconfigured Firebase', async () => {
      await expect(getUserOrders('   ')).rejects.toThrow(
        'Debes iniciar sesión para consultar tus pedidos.',
      );

      configMocks.getFirebaseDb.mockReturnValueOnce(null);
      await expect(getUserOrders('user-1')).rejects.toThrow(
        'Firebase no está configurado correctamente.',
      );
    });

    it('maps Firestore index precondition errors clearly', async () => {
      firestoreMocks.getDocs.mockRejectedValue({
        code: 'failed-precondition',
        message: 'The query requires an index.',
      });

      await expect(getUserOrders('user-1')).rejects.toThrow(
        'La consulta de pedidos requiere un índice compuesto en Firestore (userId + createdAt).',
      );
    });

    it('validates malformed Firestore order payloads', async () => {
      const docs = [
        {
          id: 'bad-order',
          data: () => createOrderPayload({ status: 'unknown-status' }),
        },
      ] as unknown as QueryDocumentSnapshot[];

      firestoreMocks.getDocs.mockResolvedValue({
        docs,
      } as unknown as QuerySnapshot);

      await expect(getUserOrders('user-1')).rejects.toThrow(
        'El estado del pedido bad-order es inválido.',
      );
    });
  });

  describe('getOrderById', () => {
    it('returns the order when it exists and belongs to the authenticated user', async () => {
      firestoreMocks.getDoc.mockResolvedValue(
        createDocSnapshot('order-1', true, createOrderPayload()),
      );

      const order = await getOrderById('order-1', 'user-1');

      expect(firestoreMocks.doc).toHaveBeenCalledWith(
        mockDb,
        'orders',
        'order-1',
      );
      expect(order).not.toBeNull();
      expect(order?.id).toBe('order-1');
      expect(order?.items[0].name).toBe('Teclado Mecánico');
    });

    it('returns null when the order does not exist', async () => {
      firestoreMocks.getDoc.mockResolvedValue(
        createDocSnapshot('missing-order', false),
      );

      const order = await getOrderById('missing-order', 'user-1');
      expect(order).toBeNull();
    });

    it('returns null when the order belongs to a different user', async () => {
      firestoreMocks.getDoc.mockResolvedValue(
        createDocSnapshot(
          'other-order',
          true,
          createOrderPayload({ userId: 'other-user' }),
        ),
      );

      const order = await getOrderById('other-order', 'user-1');
      expect(order).toBeNull();
    });

    it('maps Firestore permission-denied errors clearly', async () => {
      firestoreMocks.getDoc.mockRejectedValue({
        code: 'permission-denied',
      });

      await expect(getOrderById('other-order', 'user-1')).rejects.toThrow(
        'No tienes permisos para acceder a este pedido.',
      );
    });
  });
});
