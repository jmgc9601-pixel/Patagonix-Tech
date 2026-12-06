import { CheckCircle2, ShoppingCart, X } from 'lucide-react';
import { Link } from 'react-router-dom';

interface CartToastProps {
  message: string | null;
  onClose: () => void;
}

export function CartToast({ message, onClose }: CartToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-[calc(100%-2.5rem)] max-w-sm items-start gap-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-xl"
    >
      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">{message}</p>
        <Link
          to="/cart"
          className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ShoppingCart className="h-4 w-4" />
          Revisar carrito
        </Link>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar notificación"
        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}