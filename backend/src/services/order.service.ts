import { supabase } from '../config/database.js';
import { ApiError } from '../utils/api-error.js';
import type { Order, OrderItem, Product } from '../types/index.js';

/**
 * Order service — server-authoritative checkout.
 *
 * Prices, totals, stock validation, stock decrements, and cart conversion
 * all happen inside the `create_order_from_cart` database function (see
 * database/002_checkout_orders.sql). The client can only supply a shipping
 * address; it can never dictate prices or totals.
 */

/**
 * Pure line-total aggregation used as a double-entry integrity check:
 * the stored order total must equal the sum of its stored line items.
 */
export function computeOrderTotal(
  items: Array<{ price: number; quantity: number }>
): number {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return Math.round(total * 100) / 100;
}

interface RawProductRow {
  id: string;
  name: string;
  description: string;
  price: number | string;
  image: string;
  category: string;
  in_stock: boolean;
  stock_count: number | null;
  rating: number | null;
  review_count: number | null;
  created_at: string;
  updated_at: string;
}

function mapProduct(row: RawProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    image: row.image,
    category: row.category,
    inStock: row.in_stock,
    stockCount: row.stock_count ?? 0,
    rating: row.rating ?? undefined,
    reviewCount: row.review_count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface RawOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price_at_time: number | string;
  created_at: string;
  product: RawProductRow;
}

interface RawOrderRow {
  id: string;
  user_id: string;
  status: string;
  total: number | string;
  stripe_payment_intent_id: string | null;
  shipping_address: unknown;
  created_at: string;
  updated_at: string;
  items?: RawOrderItemRow[];
}

function mapOrder(row: RawOrderRow): Order {
  const orderItems: OrderItem[] = (row.items ?? []).map(item => ({
    id: item.id,
    orderId: item.order_id,
    productId: item.product_id,
    quantity: item.quantity,
    priceAtTime: Number(item.price_at_time),
    product: mapProduct(item.product),
    createdAt: item.created_at,
  }));

  return {
    id: row.id,
    userId: row.user_id,
    status: row.status as Order['status'],
    total: Number(row.total),
    stripePaymentIntentId: row.stripe_payment_intent_id ?? undefined,
    shippingAddress: row.shipping_address,
    orderItems,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class OrderService {
  /**
   * Place an order from the user's active cart.
   * Money math and stock mutations happen in the database function;
   * this method only translates errors and verifies the result.
   */
  static async placeOrder(
    userId: string,
    shippingAddress: Record<string, string>
  ): Promise<Order> {
    const { data: orderId, error } = await supabase.rpc(
      'create_order_from_cart',
      {
        p_user_id: userId,
        p_shipping_address: shippingAddress,
      }
    );

    if (error) {
      const message = error.message || '';
      if (message.includes('Cart is empty')) {
        throw new ApiError(400, 'Your cart is empty');
      }
      if (message.includes('Insufficient stock')) {
        throw new ApiError(409, message);
      }
      if (message.includes('already been processed')) {
        throw new ApiError(409, 'Your cart has already been processed');
      }
      throw error;
    }

    return this.getOrder(userId, String(orderId));
  }

  /** Fetch one of the user's orders (ownership enforced in the query). */
  static async getOrder(userId: string, orderId: string): Promise<Order> {
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*, product:products(*))')
      .eq('id', orderId)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116' || error.code === '22P02') {
        throw new ApiError(404, 'Order not found');
      }
      throw error;
    }

    const order = mapOrder(data);

    // Double-entry integrity check: the stored total must equal the sum of
    // its stored line items, otherwise the data cannot be trusted.
    const recomputed = computeOrderTotal(
      order.orderItems.map(item => ({
        price: item.priceAtTime,
        quantity: item.quantity,
      }))
    );
    if (Math.abs(recomputed - order.total) > 0.001) {
      throw new Error('Order total integrity check failed');
    }

    return order;
  }
}