import { supabase } from '../../config/database.js';

export class CartItemOperations {
  static async getExistingCartItem(cartId: string, productId: string) {
    const { data: existing, error: existingError } = await supabase
      .from('cart_items')
      .select('quantity')
      .eq('cart_id', cartId)
      .eq('product_id', productId)
      .single();

    if (existingError && existingError.code !== 'PGRST116') throw existingError;
    return existing;
  }

  static async updateCartItemQuantity(cartId: string, productId: string, quantity: number): Promise<void> {
    const { error: updateError } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('cart_id', cartId)
      .eq('product_id', productId);

    if (updateError) throw updateError;
  }

  static async insertCartItem(cartId: string, productId: string, quantity: number): Promise<void> {
    const { error: insertError } = await supabase
      .from('cart_items')
      .insert({
        cart_id: cartId,
        product_id: productId,
        quantity
      });

    if (insertError) throw insertError;
  }

  static async removeCartItem(cartId: string, productId: string): Promise<void> {
    const { error: deleteError } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cartId)
      .eq('product_id', productId);

    if (deleteError) throw deleteError;
  }

  static async bulkInsertCartItems(cartId: string, items: Array<{ product: { id: string }, quantity: number }>): Promise<void> {
    const { error: insertError } = await supabase
      .from('cart_items')
      .insert(
        items.map(item => ({
          cart_id: cartId,
          product_id: item.product.id,
          quantity: item.quantity
        }))
      );

    if (insertError) throw insertError;
  }
}
