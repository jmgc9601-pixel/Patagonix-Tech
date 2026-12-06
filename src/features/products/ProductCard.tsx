import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../cart/useCart';
import type { Product } from '../../types/Product';
import { useCartToast } from '../cart/useCartToast';
import { CartToast } from '../cart/CartToast';

interface ProductCardProps {
  product: Product;
}

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function ProductCard({ product }: ProductCardProps) {
  const { items, addToCart } = useCart();
  const { message, showCartToast, dismissToast } = useCartToast();

function handleAddToCart() {
  const alreadyInCart = items.some(
    (item) => item.product.id === product.id,
  );

  addToCart(product);
  showCartToast(alreadyInCart);
}

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <Link
        to={`/products/${product.id}`}
        className="block"
        aria-label={`Ver detalle de ${product.name}`}
      >
        <div className="flex h-52 items-center justify-center bg-slate-100">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-sm text-slate-400">
              Sin imagen disponible
            </span>
          )}
        </div>

        <div className="px-5 pt-5">
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            {product.category}
          </span>
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            {product.name}
          </h2>
          <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
            {product.description}
          </p>
        </div>
      </Link>

      <div className="p-5 pt-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-lg font-bold text-slate-900">
            {currencyFormatter.format(product.price)}
          </span>
          <span className="text-xs text-slate-500">
            {product.stock > 0 ? `Stock: ${product.stock}` : 'Agotado'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={product.stock <= 0}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <ShoppingCart className="h-4 w-4" />
          Agregar al carrito
        </button>
      </div>
      <CartToast message={message} onClose={dismissToast} />
    </article>
  );
}