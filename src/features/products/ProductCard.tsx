import type { Product } from '../../types/Product';

interface ProductCardProps {
  product: Product;
}

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex h-52 items-center justify-center bg-slate-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-sm text-slate-400">Sin imagen disponible</span>
        )}
      </div>

      <div className="p-5">
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          {product.category}
        </span>

        <h2 className="mt-2 text-lg font-bold text-slate-900">
          {product.name}
        </h2>

        <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
          {product.description}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-lg font-bold text-slate-900">
            {currencyFormatter.format(product.price)}
          </span>

          <span className="text-xs text-slate-500">
            {product.stock > 0 ? `Stock: ${product.stock}` : 'Agotado'}
          </span>
        </div>
      </div>
    </article>
  );
}