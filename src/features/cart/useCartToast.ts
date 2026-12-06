import { useEffect, useState } from 'react';

export function useCartToast() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;

    const timeout = setTimeout(() => setMessage(null), 2500);
    return () => clearTimeout(timeout);
  }, [message]);

  function showCartToast(alreadyInCart: boolean) {
    setMessage(
      alreadyInCart
        ? '¡Cantidad actualizada!'
        : '¡Producto añadido al carrito!',
    );
  }

  function dismissToast() {
  setMessage(null);
}

return { message, showCartToast, dismissToast };
}