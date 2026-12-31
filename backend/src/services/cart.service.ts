import { supabase } from '../config/database.js';
import { Cart } from '../types/index.js';
import { CartOperations } from './cart/cart-operations.js';
import { ProductValidation } from './cart/product-validation.js';
import { CartItemOperations } from './cart/cart-item-operations.js';

export class CartService {
  /**
   * Read the user's active cart without creating one
   * (returns an empty cart if none exists — no write side effects on GET).
   */
  static async getActiveCart(userId: string): Promise<Cart> {
    return CartOperations.getActiveCart(userId);
  }

  static async getOrCreateActiveCart(userId: string): Promise<Cart> {
    return CartOperations.getOrCreateActiveCart(userId);
  }

  static async addToCart(
    userId: string,
    productId: string,
    quantity: number = 1
  ): Promise<Cart> {
    await ProductValidation.validateProductStock(productId, quantity);

    const { data: cartId, error: cartError } = await supabase
      .rpc('get_or_create_active_cart', { p_user_id: userId });

    if (cartError) throw cartError;

    const existing = await CartItemOperations.getExistingCartItem(cartId, productId);

    if (existing) {
      const newQuantity = existing.quantity + quantity;
      await ProductValidation.validateProductStock(productId, newQuantity);
      await CartItemOperations.updateCartItemQuantity(cartId, productId, newQuantity);
    } else {
      await CartItemOperations.insertCartItem(cartId, productId, quantity);
    }

    return this.getOrCreateActiveCart(userId);
  }

  static async updateCartItemQuantity(
    userId: string,
    cartId: string,
    productId: string,
    quantity: number
  ): Promise<Cart> {
    await CartOperations.verifyCartOwnership(cartId, userId);

    if (quantity <= 0) {
      await CartItemOperations.removeCartItem(cartId, productId);
    } else {
      await ProductValidation.validateProductStock(productId, quantity);
      await CartItemOperations.updateCartItemQuantity(cartId, productId, quantity);
    }

    return this.getOrCreateActiveCart(userId);
  }

  static async removeFromCart(
    userId: string,
    cartId: string,
    productId: string
  ): Promise<Cart> {
    await CartOperations.verifyCartOwnership(cartId, userId);

    await CartItemOperations.removeCartItem(cartId, productId);

    return this.getOrCreateActiveCart(userId);
  }

  static async clearCart(
    userId: string,
    cartId: string
  ): Promise<Cart> {
    await CartOperations.verifyCartOwnership(cartId, userId);

    await CartOperations.clearCartItems(cartId);

    return this.getOrCreateActiveCart(userId);
  }

  static async syncCart(userId: string, cart: Cart): Promise<Cart> {
    const { data: cartId, error: cartError } = await supabase
      .rpc('get_or_create_active_cart', { p_user_id: userId });

    if (cartError) throw cartError;

    await CartOperations.clearCartItems(cartId);

    if (!cart.items || cart.items.length === 0) {
      return this.getOrCreateActiveCart(userId);
    }

    await ProductValidation.validateProductsStock(cart.items);

    await CartItemOperations.bulkInsertCartItems(cartId, cart.items);

    return this.getOrCreateActiveCart(userId);
  }
}
