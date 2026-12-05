import { Loader2 } from 'lucide-react';

interface AuthLoadingScreenProps {
  message?: string;
}

/**
 * Centered loading indicator displayed while verifying session or route permissions.
 */
export function AuthLoadingScreen({
  message = 'Verificando sesión...',
}: AuthLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-slate-600"
    >
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" aria-hidden="true" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
