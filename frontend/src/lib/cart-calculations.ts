import { Cart, CartItem, Product } from '@/types';

// Pure cart math, kept out of the context so it has no side effects and is
// trivially testable.

export function calculateCartTotals(items: CartItem[]): { total: number; itemCount: number } {
  // Round to cents to avoid float drift (e.g., 0.1 + 0.2).
  const total =
    Math.round(
      items.reduce((sum, item) => sum + item.product.price * item.quantity, 0) *
        100
    ) / 100;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return { total, itemCount };
}

export function updateCartTotals(cart: Cart, items: CartItem[]): Cart {
  const { total, itemCount } = calculateCartTotals(items);

  return {
    ...cart,
    items,
    total,
    itemCount,
    updatedAt: new Date().toISOString(),
  };
}

export function addItemToCartItems(
  currentItems: CartItem[],
  product: Product,
  quantity: number,
  cartId: string
): CartItem[] {
  const existingItem = currentItems.find(
    item => item.product.id === product.id
  );

  if (existingItem) {
    return currentItems.map(item =>
      item.product.id === product.id
        ? { ...item, quantity: item.quantity + quantity }
        : item
    );
  } else {
    return [
      ...currentItems,
      {
        id: Math.random().toString(36).substr(2, 9),
        cartId: cartId || 'local',
        productId: product.id,
        quantity,
        product,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }
}

export function removeItemFromCartItems(
  currentItems: CartItem[],
  productId: string
): CartItem[] {
  return currentItems.filter(item => item.product.id !== productId);
}

export function updateItemQuantityInCartItems(
  currentItems: CartItem[],
  productId: string,
  quantity: number
): CartItem[] {
  if (quantity <= 0) {
    return removeItemFromCartItems(currentItems, productId);
  }

  return currentItems.map(item =>
    item.product.id === productId
      ? { ...item, quantity }
      : item
  );
}

/**
 * Merge server cart items with local (guest) items at login.
 *
 * Server items keep their identity and come first; quantities are summed
 * per product so nothing the shopper added while logged out is lost.
 */
export function mergeCartItems(
  serverItems: CartItem[],
  localItems: CartItem[]
): CartItem[] {
  const byProduct = new Map<string, CartItem>();

  for (const item of serverItems) {
    byProduct.set(item.product.id, item);
  }

  for (const item of localItems) {
    const existing = byProduct.get(item.product.id);
    if (existing) {
      byProduct.set(item.product.id, {
        ...existing,
        quantity: existing.quantity + item.quantity,
      });
    } else {
      byProduct.set(item.product.id, item);
    }
  }

  return Array.from(byProduct.values());
}
