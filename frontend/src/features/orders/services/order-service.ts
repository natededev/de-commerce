// order-service: API calls for server-authoritative checkout and order reads.

import { apiClient } from '@/lib/api';
import type { Order } from '@/types';

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  zip: string;
  country: string;
}

/**
 * Place an order from the user's active cart.
 * The server recomputes totals from database prices, validates and
 * decrements stock, and converts the cart — the client only supplies the
 * shipping address.
 */
export async function placeOrder(address: ShippingAddress): Promise<Order> {
  return apiClient.post<Order>('/orders', address);
}

/** Fetch one of the user's orders (ownership enforced server-side). */
export async function getOrder(id: string): Promise<Order> {
  return apiClient.get<Order>(`/orders/${id}`);
}