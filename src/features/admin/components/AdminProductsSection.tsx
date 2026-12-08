import {
  Edit3,
  Package,
  Plus,
  Power,
  PowerOff,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Product } from '../../../types/Product';
import { formatOrderCurrency } from '../../orders/orderFormatters';
import {
  createAdminProduct,
  deactivateAdminProduct,
  getAdminProducts,
  updateAdminProduct,
} from '../admin.service';
import type { ProductPayload } from '../admin.types';
import { AdminFeedbackBanner } from './AdminFeedbackBanner';
import { AdminProductForm } from './AdminProductForm';

type AvailabilityFilter = 'all' | 'active' | 'inactive';

/**
 * Administrative catalog management section for listing, creating, editing,
 * and logically deactivating products.
 */
export function AdminProductsSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [formMode, setFormMode] = useState<
    { open: false } | { open: true; product: Product | null }
  >({ open: false });

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getAdminProducts();
      setProducts(result);
    } catch (err: unknown) {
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
        const result = await getAdminProducts();
        if (!cancelled) {
          setProducts(result);
        }
      } catch (err: unknown) {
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

  const filteredProducts = useMemo(() => {
    const queryText = search.trim().toLocaleLowerCase();

    return products.filter((product) => {
      const matchesQuery =
        queryText.length === 0 ||
        product.name.toLocaleLowerCase().includes(queryText) ||
        product.category.toLocaleLowerCase().includes(queryText);

      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'active' && product.active) ||
        (availabilityFilter === 'inactive' && !product.active);

      return matchesQuery && matchesAvailability;
    });
  }, [products, search, availabilityFilter]);

  const activeCount = useMemo(
    () => products.filter((product) => product.active).length,
    [products],
  );

  async function handleFormSubmit(payload: ProductPayload) {
    if (!formMode.open) return;

    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      if (formMode.product) {
        const updated = await updateAdminProduct(formMode.product.id, payload);
        setProducts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        setSuccessMessage(
          `Producto "${updated.name}" actualizado correctamente.`,
        );
      } else {
        const created = await createAdminProduct(payload);
        setProducts((prev) => [created, ...prev]);
        setSuccessMessage(`Producto "${created.name}" creado correctamente.`);
      }

      setFormMode({ open: false });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible guardar el producto.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(product: Product) {
    setPendingProductId(product.id);
    setError(null);
    setSuccessMessage(null);

    try {
      const updated = product.active
        ? await deactivateAdminProduct(product.id)
        : await updateAdminProduct(product.id, { active: true });

      setProducts((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSuccessMessage(
        updated.active
          ? `Producto "${updated.name}" reactivado correctamente.`
          : `Producto "${updated.name}" desactivado lógicamente.`,
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible cambiar la disponibilidad del producto.',
      );
    } finally {
      setPendingProductId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Gestión de productos
          </h2>
          <p className="text-sm text-slate-600">
            {products.length} en catálogo ({activeCount} activos,{' '}
            {products.length - activeCount} inactivos)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSuccessMessage(null);
            setError(null);
            setFormMode({ open: true, product: null });
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nuevo producto
        </button>
      </div>

      {error && (
        <AdminFeedbackBanner
          type="error"
          message={error}
          onRetry={() => void loadProducts()}
          onDismiss={() => setError(null)}
        />
      )}

      {successMessage && (
        <AdminFeedbackBanner
          type="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      )}

      {formMode.open && (
        <AdminProductForm
          key={formMode.product?.id ?? 'new-product'}
          initialProduct={formMode.product}
          submitting={saving}
          onSubmit={handleFormSubmit}
          onCancel={() => setFormMode({ open: false })}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre o categoría..."
            aria-label="Buscar productos administrativos"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-9 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select
          value={availabilityFilter}
          onChange={(event) =>
            setAvailabilityFilter(event.target.value as AvailabilityFilter)
          }
          aria-label="Filtrar disponibilidad de productos"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">Todos</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>
      </div>

      {loading ? (
        <div
          role="status"
          aria-label="Cargando productos administrativos"
          className="space-y-3"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-200"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Package
            className="mx-auto h-10 w-10 text-slate-400"
            aria-hidden="true"
          />
          <p className="mt-3 font-semibold text-slate-800">
            No hay productos que coincidan con el filtro actual
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const isBusy = pendingProductId === product.id;

            return (
              <article
                key={product.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full rounded-xl object-contain"
                      />
                    ) : (
                      <Package
                        className="h-6 w-6 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-bold text-slate-900">
                        {product.name}
                      </h3>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          product.active
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                        }`}
                      >
                        {product.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>

                    <p className="mt-0.5 text-xs font-medium text-indigo-600 uppercase">
                      {product.category}
                    </p>

                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="font-semibold text-slate-900">
                        {formatOrderCurrency(product.price)}
                      </span>
                      <span>Stock: {product.stock}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    disabled={isBusy || saving}
                    onClick={() => {
                      setSuccessMessage(null);
                      setError(null);
                      setFormMode({ open: true, product });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || saving}
                    onClick={() => void handleToggleAvailability(product)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                      product.active
                        ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {product.active ? (
                      <>
                        <PowerOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Desactivar
                      </>
                    ) : (
                      <>
                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        Activar
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
