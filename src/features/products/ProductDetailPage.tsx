import { ArrowLeft, ShoppingCart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCart } from '../cart/useCart';
import { getActiveProductById } from './product.service';
import type { Product } from '../../types/Product';
import { useCartToast } from '../cart/useCartToast';
import { CartToast } from '../cart/CartToast';

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function ProductDetailPage() {
  const { productId } = useParams();
  const { items, addToCart } = useCart();
  const { message, showCartToast, dismissToast } = useCartToast();

  function handleAddToCart() {
  const alreadyInCart = items.some(
    (item) => item.product.id === product?.id,
  );

  if (!product) return;

  addToCart(product);
  showCartToast(alreadyInCart);
}

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      if (!productId) {
        setError('Identificador de producto inválido.');
        setLoading(false);
        return;
      }

      try {
        const result = await getActiveProductById(productId);
        if (!cancelled) setProduct(result);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar el producto.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProduct();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (loading) {
    return <p role="status">Cargando producto...</p>;
  }

  if (error || !product) {
    return (
      <section className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          Producto no disponible
        </h1>
        <p className="mt-2 text-sm text-rose-600">
          {error ?? 'El producto no existe o ya no está disponible.'}
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al catálogo
        </Link>
      </section>
    );
  }

  return (
    <section>
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al catálogo
      </Link>

      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 md:p-8">
        <div className="flex min-h-72 items-center justify-center rounded-xl bg-slate-100">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="max-h-96 w-full object-contain"
            />
          ) : (
            <span className="text-sm text-slate-400">
              Sin imagen disponible
            </span>
          )}
        </div>

        <div className="flex flex-col justify-center">
          <span className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
            {product.category}
          </span>

          <h1 className="mt-3 text-3xl font-bold text-slate-900">
            {product.name}
          </h1>

          <p className="mt-4 leading-7 text-slate-600">
            {product.description}
          </p>

          <p className="mt-6 text-3xl font-bold text-slate-900">
            {currencyFormatter.format(product.price)}
          </p>

          <p className="mt-2 text-sm text-slate-500">
            {product.stock > 0
              ? `${product.stock} unidades disponibles`
              : 'Producto agotado'}
          </p>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock <= 0}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <ShoppingCart className="h-5 w-5" />
            Agregar al carrito
          </button>
        </div>
      </div>
      <CartToast message={message} onClose={dismissToast} />
    </section>
  );
}