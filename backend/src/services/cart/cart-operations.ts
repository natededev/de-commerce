import { supabase } from '../../config/database.js';
import { Cart, CartItem } from '../../types/index.js';
import { ApiError } from '../../utils/api-error.js';

/** Raw `carts` row shape as returned by the joined Supabase query. */
interface RawCartRow {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
  updated_at: string;
  items: Array<{
    id: string;
    cart_id: string;
    product_id: string;
    quantity: number;
    created_at: string;
    updated_at: string;
    product: {
      id: string;
      name: string;
      description: string;
      price: number;
      image: string;
      category: string;
      in_stock: boolean;
      stock_count: number | null;
      rating: number | null;
      review_count: number | null;
      created_at: string;
      updated_at: string;
    };
  }>;
}

/** Map a raw carts row (snake_case) to the API's Cart shape (camelCase). */
function withTotals(raw: RawCartRow): Cart {
  const items: CartItem[] = raw.items.map(item => ({
    id: item.id,
    cartId: item.cart_id,
    productId: item.product_id,
    quantity: item.quantity,
    product: {
      id: item.product.id,
      name: item.product.name,
      description: item.product.description,
      price: item.product.price,
      image: item.product.image,
      category: item.product.category,
      inStock: item.product.in_stock,
      stockCount: item.product.stock_count ?? 0,
      rating: item.product.rating ?? undefined,
      reviewCount: item.product.review_count ?? 0,
      createdAt: item.product.created_at,
      updatedAt: item.product.updated_at,
    },
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  }));

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: raw.id,
    userId: raw.user_id,
    status: raw.status as Cart['status'],
    items,
    total,
    itemCount,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

/** An empty cart that was never persisted — safe to return from reads. */
function emptyCart(userId: string): Cart {
  const now = new Date().toISOString();
  return {
    id: '',
    userId,
    status: 'active',
    items: [],
    total: 0,
    itemCount: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export class CartOperations {
  /** Fetch one cart (with items and products) by id, or null if missing. */
  private static async fetchCartById(cartId: string): Promise<Cart | null> {
    const { data, error } = await supabase
      .from('carts')
      .select(
        `
        *,
        items:cart_items (
          *,
          product:products (*)
        )
      `
      )
      .eq('id', cartId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data ? withTotals(data as RawCartRow) : null;
  }

  /**
   * Read the user's active cart WITHOUT creating one.
   * Returns an empty (unpersisted) cart when the user has none, so reads
   * never have write side effects.
   */
  static async getActiveCart(userId: string): Promise<Cart> {
    const { data: existing, error } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'active')
      .maybeSingle();

    if (error) throw error;
    if (!existing) return emptyCart(userId);

    const cart = await this.fetchCartById(existing.id);
    return cart ?? emptyCart(userId);
  }

  /** Get or create the user's active cart (mutation paths only). */
  static async getOrCreateActiveCart(userId: string): Promise<Cart> {
    const { data: fnResult, error: fnError } = await supabase
      .rpc('get_or_create_active_cart', { p_user_id: userId });

    if (fnError) throw fnError;

    const cart = await this.fetchCartById(fnResult);
    if (!cart) throw new Error('Failed to load cart after creation');
    return cart;
  }

  static async verifyCartOwnership(
    cartId: string,
    userId: string
  ): Promise<void> {
    const { error: cartError } = await supabase
      .from('carts')
      .select()
      .eq('id', cartId)
      .eq('user_id', userId)
      .single();

    if (cartError) throw new ApiError(404, 'Cart not found');
  }

  static async clearCartItems(cartId: string): Promise<void> {
    const { error: deleteError } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cartId);

    if (deleteError) throw deleteError;
  }
}
