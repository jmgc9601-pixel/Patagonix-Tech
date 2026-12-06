import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { getFirebaseDb } from '../../services/firebase/firebaseConfig';
import type { Product } from '../../types/Product';

function mapProduct(id: string, data: Record<string, unknown>): Product {
  if (
    typeof data.name !== 'string' ||
    typeof data.description !== 'string' ||
    typeof data.price !== 'number' ||
    !Number.isFinite(data.price) ||
    typeof data.category !== 'string' ||
    typeof data.stock !== 'number' ||
    !Number.isInteger(data.stock) ||
    typeof data.active !== 'boolean'
  ) {
    throw new Error(`El producto ${id} tiene datos inválidos.`);
  }

  return {
    id,
    name: data.name,
    description: data.description,
    price: data.price,
    category: data.category,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : null,
    stock: data.stock,
    active: data.active,
  };
}

export async function getActiveProducts(): Promise<Product[]> {
  const db = getFirebaseDb();

  if (!db) {
    throw new Error('Firebase no está configurado correctamente.');
  }

  const productsQuery = query(
    collection(db, 'products'),
    where('active', '==', true),
  );

  const snapshot = await getDocs(productsQuery);

  return snapshot.docs.map((document) =>
    mapProduct(document.id, document.data()),
  );
}

export async function getActiveProductById(
  productId: string,
): Promise<Product | null> {
  const db = getFirebaseDb();

  if (!db) {
    throw new Error('Firebase no está configurado correctamente.');
  }

  const snapshot = await getDoc(doc(db, 'products', productId));

  if (!snapshot.exists()) return null;

  const product = mapProduct(snapshot.id, snapshot.data());

  return product.active ? product : null;
}