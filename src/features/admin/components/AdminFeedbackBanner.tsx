import { AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';

interface AdminFeedbackBannerProps {
  type: 'success' | 'error';
  message: string;
  onDismiss?: () => void;
  onRetry?: () => void;
}

/**
 * Shared confirmation and error feedback banner for administrative sections.
 */
export function AdminFeedbackBanner({
  type,
  message,
  onDismiss,
  onRetry,
}: AdminFeedbackBannerProps) {
  const isError = type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
        )}
        <span>{message}</span>
      </div>

      <div className="flex items-center gap-2">
        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reintentar
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar mensaje"
            className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
