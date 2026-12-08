import { useState } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from './useCart';
import { useAuth } from '../auth/useAuth';
import { createOrder } from '../checkout/checkout.service';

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

  const { isAuthenticated, initializing } = useAuth();
  const navigate = useNavigate();

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null);

  async function handleCheckout() {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (items.length === 0 || isCheckingOut) return;

    setCheckoutError(null);
    setIsCheckingOut(true);

    try {
      const order = await createOrder(
        items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
      );

      clearCart();
      setCompletedOrderId(order.orderId);
    } catch (error: unknown) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al procesar la compra.',
      );
    } finally {
      setIsCheckingOut(false);
    }
  }

  if (items.length === 0) {
    if (completedOrderId) {
      return (
        <section className="rounded-2xl border border-emerald-200 bg-white px-6 py-16 text-center shadow-sm">
          <ShoppingBag className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            ¡Compra realizada!
          </h1>
          <p className="mt-2 text-slate-600">
            Tu orden fue registrada correctamente.
          </p>
          <p className="mt-3 text-sm text-slate-500">
            Número de orden:
          </p>
          <p className="mt-1 break-all font-semibold text-indigo-600">
            {completedOrderId}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al catálogo
          </Link>
        </section>
      );
    }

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
          disabled={isCheckingOut}
          className="text-sm font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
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
                    disabled={quantity <= 1 || isCheckingOut}
                    onClick={() => updateQuantity(product.id, quantity - 1)}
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
                    disabled={quantity >= product.stock || isCheckingOut}
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id)}
                    disabled={isCheckingOut}
                    aria-label={`Eliminar ${product.name}`}
                    className="ml-auto rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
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
            <span className="font-semibold text-slate-900">Total estimado</span>
            <span className="text-xl font-bold text-indigo-600">
              {currencyFormatter.format(totalPrice)}
            </span>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            El servidor verificará nuevamente los precios y las existencias
            antes de confirmar la compra.
          </p>

          {checkoutError && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
            >
              {checkoutError}
            </p>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={isCheckingOut || initializing}
            className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isCheckingOut
              ? 'Procesando compra...'
              : !isAuthenticated
                ? 'Iniciar sesión para comprar'
                : 'Confirmar compra'}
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