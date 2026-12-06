import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from './useCart';

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function CartPage() {
  const {
    items,
    totalItems,
    totalPrice,
    removeFromCart,
    updateQuantity,
    clearCart,
  } = useCart();

  if (items.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-slate-400" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Tu carrito está vacío
        </h1>
        <p className="mt-2 text-slate-500">
          Explora nuestro catálogo y agrega tus productos favoritos.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Ir al catálogo
        </Link>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Mi carrito
          </h1>
          <p className="mt-2 text-slate-500">
            {totalItems} {totalItems === 1 ? 'artículo' : 'artículos'}
          </p>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-sm font-semibold text-rose-600 hover:text-rose-700"
        >
          Vaciar carrito
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {items.map(({ product, quantity }) => (
            <article
              key={product.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex h-24 w-full items-center justify-center rounded-xl bg-slate-100 sm:w-28">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="h-full w-full rounded-xl object-contain"
                  />
                ) : (
                  <ShoppingBag className="h-8 w-8 text-slate-400" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <Link
                  to={`/products/${product.id}`}
                  className="font-semibold text-slate-900 hover:text-indigo-600"
                >
                  {product.name}
                </Link>
                <p className="mt-1 text-sm text-slate-500">
                  {currencyFormatter.format(product.price)}
                </p>

                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={`Disminuir cantidad de ${product.name}`}
                    disabled={quantity <= 1}
                    onClick={() =>
                      updateQuantity(product.id, quantity - 1)
                    }
                    className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <span className="min-w-6 text-center text-sm font-semibold">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    aria-label={`Aumentar cantidad de ${product.name}`}
                    disabled={quantity >= product.stock}
                    onClick={() =>
                      updateQuantity(product.id, quantity + 1)
                    }
                    className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id)}
                    aria-label={`Eliminar ${product.name}`}
                    className="ml-auto rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="font-bold text-slate-900 sm:text-right">
                {currencyFormatter.format(product.price * quantity)}
              </p>
            </article>
          ))}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Resumen de compra
          </h2>

          <div className="mt-5 flex justify-between text-sm text-slate-600">
            <span>Productos</span>
            <span>{totalItems}</span>
          </div>

          <div className="mt-3 flex justify-between border-t border-slate-100 pt-4">
            <span className="font-semibold text-slate-900">Total</span>
            <span className="text-xl font-bold text-indigo-600">
              {currencyFormatter.format(totalPrice)}
            </span>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            El precio y la disponibilidad se deberán verificar nuevamente
            antes de confirmar la compra.
          </p>

          <button
            type="button"
            disabled
            className="mt-6 w-full cursor-not-allowed rounded-xl bg-slate-300 px-4 py-3 text-sm font-semibold text-slate-600"
          >
            Checkout próximamente
          </button>

          <Link
            to="/"
            className="mt-4 block text-center text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Seguir comprando
          </Link>
        </aside>
      </div>
    </section>
  );
}