import { apiClient } from '../../../lib/api';
import { Cart } from '../../../types';

export const CartService = {
  async getCart(): Promise<Cart> {
    return await apiClient.get<Cart>('/cart');
  },

  async addToCart(productId: string, quantity = 1): Promise<Cart> {
    const response = await apiClient.post<Cart>('/cart', {
      productId,
      quantity,
    });
    if (import.meta.env.DEV) console.log('CartService.addToCart response:', response);
    return response;
  },

  async updateQuantity(
    cartId: string,
    productId: string,
    quantity: number
  ): Promise<Cart> {
    const response = await apiClient.put<Cart>(`/cart/${cartId}/${productId}`, {
      quantity,
    });
    if (import.meta.env.DEV) console.log('CartService.updateQuantity response:', response);
    return response;
  },

  async removeFromCart(cartId: string, productId: string): Promise<Cart> {
    const response = await apiClient.delete<Cart>(`/cart/${cartId}/${productId}`);
    if (import.meta.env.DEV) console.log('CartService.removeFromCart response:', response);
    return response;
  },

  async clearCart(cartId: string): Promise<Cart> {
    return await apiClient.delete<Cart>(`/cart/${cartId}`);
  },

  async syncCart(cart: Cart): Promise<Cart> {
    return await apiClient.post<Cart>('/cart/sync', cart);
  },
};
