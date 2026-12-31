import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Cart, CartItem, Product } from '@/types';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { toast } from 'sonner';
import { CartContext } from './cart-context';
import { CartService } from '@/features/cart/services/cart.service';
import { ApiError } from '@/lib/api';
import { loadLocalCart, saveLocalCart, EMPTY_CART } from '@/lib/cart-storage';
import {
  addItemToCartItems,
  removeItemFromCartItems,
  updateItemQuantityInCartItems,
  updateCartTotals,
  mergeCartItems,
} from '@/lib/cart-calculations';

/**
 * Shopping Cart Provider
 *
 * Single source of truth for cart state:
 * - Logged in: the server cart is authoritative; every mutation round-trips
 *   through the API and the returned cart replaces local state.
 * - Guest: the cart lives in localStorage; mutations are computed
 *   functionally from the previous state (no stale-closure lost updates).
 * - On login: the guest cart is MERGED into the server cart (quantities
 *   summed per product) so nothing is silently discarded.
 * - Persistence happens in exactly one effect, only after hydration.
 */
function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // Guard against the persistence effect clobbering stored data with the
  // initial empty cart before the first load has completed.
  const hydrated = useRef(false);

  // Persist every cart change to localStorage (single persistence point).
  useEffect(() => {
    if (hydrated.current) {
      saveLocalCart(cart);
    }
  }, [cart]);

  // Load the cart whenever auth state changes (the only [user] effect).
  useEffect(() => {
    let active = true;
    const loadCart = async () => {
      setIsLoading(true);
      setError(null);
      try {
        if (user) {
          const serverCart = await CartService.getCart();
          const localCart = loadLocalCart();
          if (localCart.items.length > 0) {
            // Merge guest items into the server cart (sums quantities).
            const mergedItems = mergeCartItems(serverCart.items, localCart.items);
            const mergedCart = updateCartTotals(
              { ...serverCart, items: mergedItems },
              mergedItems
            );
            const syncedCart = await CartService.syncCart(mergedCart);
            if (!active) return;
            setCart(syncedCart);
          } else {
            if (!active) return;
            setCart(serverCart);
          }
        } else {
          if (!active) return;
          setCart(loadLocalCart());
        }
      } catch (err) {
        if (!active) return;
        const message = toErrorMessage(err, 'Failed to load cart');
        setError(message);
        toast.error(message);
        setCart(loadLocalCart());
      } finally {
        if (active) {
          hydrated.current = true;
          setIsLoading(false);
        }
      }
    };
    loadCart();
    return () => {
      active = false;
    };
  }, [user]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1) => {
      setError(null);
      try {
        if (user) {
          // Server is authoritative while logged in.
          const updatedCart = await CartService.addToCart(product.id, quantity);
          setCart(updatedCart);
        } else {
          // Guest: functional update from previous state (no stale closures).
          setCart(prev => {
            const items = addItemToCartItems(
              prev.items,
              product,
              quantity,
              prev.id || 'local'
            );
            return updateCartTotals(prev, items);
          });
        }
      } catch (err) {
        const message = toErrorMessage(err, 'Failed to add item to cart');
        setError(message);
        toast.error(message);
      }
    },
    [user]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      setError(null);
      try {
        if (user && cart.id) {
          const updatedCart = await CartService.removeFromCart(
            cart.id,
            productId
          );
          setCart(updatedCart);
        } else {
          setCart(prev =>
            updateCartTotals(
              prev,
              removeItemFromCartItems(prev.items, productId)
            )
          );
        }
      } catch (err) {
        const message = toErrorMessage(err, 'Failed to remove item from cart');
        setError(message);
        toast.error(message);
      }
    },
    [user, cart.id]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      setError(null);
      try {
        if (user && cart.id) {
          const updatedCart = await CartService.updateQuantity(
            cart.id,
            productId,
            quantity
          );
          setCart(updatedCart);
        } else {
          setCart(prev =>
            updateCartTotals(
              prev,
              updateItemQuantityInCartItems(prev.items, productId, quantity)
            )
          );
        }
      } catch (err) {
        const message = toErrorMessage(err, 'Failed to update item quantity');
        setError(message);
        toast.error(message);
      }
    },
    [user, cart.id]
  );

  const clearCart = useCallback(async () => {
    setError(null);
    try {
      if (user && cart.id) {
        const emptiedCart = await CartService.clearCart(cart.id);
        setCart(emptiedCart);
      } else {
        setCart(EMPTY_CART);
      }
    } catch (err) {
      const message = toErrorMessage(err, 'Failed to clear cart');
      setError(message);
      toast.error(message);
    }
  }, [user, cart.id]);

  /**
   * Reload the cart from its source of truth. Used after operations that
   * change the cart outside this provider (e.g., placing an order).
   */
  const refreshCart = useCallback(async () => {
    setError(null);
    try {
      if (user) {
        const backendCart = await CartService.getCart();
        setCart(backendCart);
      } else {
        setCart(loadLocalCart());
      }
    } catch (err) {
      setError(toErrorMessage(err, 'Failed to load cart'));
    }
  }, [user]);

  const getCartTotal = useCallback((): number => cart.total, [cart.total]);

  const getItemCount = useCallback(
    (): number => cart.itemCount,
    [cart.itemCount]
  );

  const getCartItem = useCallback(
    (productId: string): CartItem | undefined =>
      cart.items.find(item => item.product.id === productId),
    [cart.items]
  );

  const isInCart = useCallback(
    (productId: string): boolean =>
      cart.items.some(item => item.product.id === productId),
    [cart.items]
  );

  const contextValue = useMemo(
    () => ({
      cart,
      isLoading,
      error,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      refreshCart,
      getCartTotal,
      getItemCount,
      getCartItem,
      isInCart,
    }),
    [
      cart,
      isLoading,
      error,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      refreshCart,
      getCartTotal,
      getItemCount,
      getCartItem,
      isInCart,
    ]
  );

  return (
    <CartContext.Provider value={contextValue}>{children}</CartContext.Provider>
  );
};
