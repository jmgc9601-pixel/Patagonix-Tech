
import type { Product } from '../../types/Product';

export interface CartItem {
  product: Product;
  quantity: number;
}

export type CartAction =
  | { type: 'ADD_ITEM'; payload: Product }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { productId: string; quantity: number } }
  | { type: 'CLEAR_CART' };

export function cartReducer(
  state: CartItem[],
  action: CartAction,
): CartItem[] {
  switch (action.type) {
    case 'ADD_ITEM': {
      const product = action.payload;

      if (product.stock <= 0) return state;

      const existingItem = state.find(
        (item) => item.product.id === product.id,
      );

      if (existingItem) {
        return state.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                product,
                quantity: Math.min(item.quantity + 1, product.stock),
              }
            : item,
        );
      }

      return [...state, { product, quantity: 1 }];
    }

    case 'REMOVE_ITEM':
      return state.filter(
        (item) => item.product.id !== action.payload,
      );

    case 'UPDATE_QUANTITY':
      return state
        .map((item) => {
          if (item.product.id !== action.payload.productId) return item;

          return {
            ...item,
            quantity: Math.min(
              Math.max(1, action.payload.quantity),
              item.product.stock,
            ),
          };
        })
        .filter((item) => item.product.stock > 0);

    case 'CLEAR_CART':
      return [];

    default:
      return state;
  }
}