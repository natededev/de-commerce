import { supabase } from '../../config/database.js';
import { ApiError } from '../../utils/api-error.js';

export class ProductValidation {
  static async validateProductStock(productId: string, quantity: number): Promise<void> {
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('in_stock, stock_count')
      .eq('id', productId)
      .single();

    if (productError) throw productError;
    
    if (!product.in_stock || product.stock_count < quantity) {
      throw new ApiError(400, 'Product is out of stock');
    }
  }

  /**
   * Validate multiple products for cart sync with a SINGLE query.
   */
  static async validateProductsStock(
    items: Array<{ product: { id: string; name: string }, quantity: number }>
  ): Promise<void> {
    if (items.length === 0) return;

    const ids = items.map(item => item.product.id);
    const { data: products, error } = await supabase
      .from('products')
      .select('id, name, in_stock, stock_count')
      .in('id', ids);

    if (error) throw error;

    const byId = new Map(
      (products ?? []).map(p => [p.id as string, p])
    );

    for (const item of items) {
      const product = byId.get(item.product.id);
      if (!product) {
        throw new ApiError(400, `Product ${item.product.name} not found`);
      }
      if (!product.in_stock || product.stock_count < item.quantity) {
        throw new ApiError(400, `Product ${product.name} is out of stock`);
      }
    }
  }
}
