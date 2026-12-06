
import { useEffect, useMemo, useReducer, type PropsWithChildren } from 'react';
import { CartContext } from './CartContext';
import { cartReducer, type CartItem } from './cart.reducer';

const STORAGE_KEY = 'patagonix-tech-cart';

function loadInitialCart(): CartItem[] {
  try {
    const savedCart = localStorage.getItem(STORAGE_KEY);

    if (!savedCart) return [];

    const parsed: unknown = JSON.parse(savedCart);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is CartItem => {
      return (
        typeof item === 'object' &&
        item !== null &&
        'product' in item &&
        'quantity' in item &&
        typeof item.quantity === 'number' &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        typeof item.product === 'object' &&
        item.product !== null &&
        'id' in item.product &&
        typeof item.product.id === 'string' &&
        'stock' in item.product &&
        typeof item.product.stock === 'number' &&
        item.quantity <= item.product.stock
      );
    });
  } catch {
    return [];
  }
}

export function CartProvider({ children }: PropsWithChildren) {
  const [items, dispatch] = useReducer(
    cartReducer,
    [],
    loadInitialCart,
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      console.error('No fue posible guardar el carrito en el navegador.');
    }
  }, [items]);

  const value = useMemo(() => {
    return {
      items,
      totalItems: items.reduce((total, item) => total + item.quantity, 0),
      totalPrice: items.reduce(
        (total, item) => total + item.product.price * item.quantity,
        0,
      ),
      addToCart: (product: CartItem['product']) =>
        dispatch({ type: 'ADD_ITEM', payload: product }),
      removeFromCart: (productId: string) =>
        dispatch({ type: 'REMOVE_ITEM', payload: productId }),
      updateQuantity: (productId: string, quantity: number) =>
        dispatch({
          type: 'UPDATE_QUANTITY',
          payload: { productId, quantity },
        }),
      clearCart: () => dispatch({ type: 'CLEAR_CART' }),
    };
  }, [items]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}