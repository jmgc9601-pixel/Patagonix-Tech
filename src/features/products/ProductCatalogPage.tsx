
import { AlertCircle, PackageSearch, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ProductCard } from './ProductCard';
import { getActiveProducts } from './product.service';
import type { Product } from '../../types/Product';

export function ProductCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getActiveProducts();
      setProducts(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cargar los productos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialProducts() {
      try {
        const result = await getActiveProducts();

        if (!cancelled) {
          setProducts(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar los productos.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitialProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          Tecnología para todos
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Catálogo de productos
        </h1>
        <p className="mt-2 text-slate-600">
          Explora nuestro catálogo de tecnología.
        </p>
      </div>

      {loading && (
        <div
          role="status"
          aria-label="Cargando productos"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-2xl bg-slate-200"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h2 className="mt-3 font-semibold text-rose-900">
            No pudimos cargar el catálogo
          </h2>
          <p className="mt-2 text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadProducts()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <PackageSearch className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-800">
            Aún no hay productos disponibles
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Próximamente encontrarás nuestros productos aquí.
          </p>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}