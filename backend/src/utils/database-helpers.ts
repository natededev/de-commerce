import { supabase } from '../config/database.js';

export class ProductQueries {
  static async getProductWithStock(productId: string) {
    const { data, error } = await supabase
      .from('products')
      .select('in_stock, stock_count, name')
      .eq('id', productId)
      .single();

    if (error) throw error;
    return data;
  }

  static async getDistinctCategories() {
    const { data, error } = await supabase
      .from('products')
      .select('category');

    if (error) throw error;

    return Array.from(
      new Set((data as { category: string }[]).map(cat => cat.category))
    );
  }

  static buildFilteredQuery(filters: {
    category?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: string;
  }) {
    let query = supabase.from('products').select('*', { count: 'exact' });

    if (filters.category) {
      query = query.eq('category', filters.category);
    }
    if (filters.minPrice !== undefined) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      query = query.lte('price', filters.maxPrice);
    }
    if (filters.search) {
      // Escape LIKE metacharacters so user input can't inject wildcards
      // (% and _) into the pattern.
      const escaped = filters.search.replace(/[\\%_]/g, char => `\\${char}`);
      query = query.ilike('name', `%${escaped}%`);
    }

    // Server-side sorting (frontend sort options map 1:1 to these keys).
    if (filters.sortBy === 'price_asc') {
      query = query.order('price', { ascending: true });
    } else if (filters.sortBy === 'price_desc') {
      query = query.order('price', { ascending: false });
    } else if (filters.sortBy === 'rating_desc') {
      query = query.order('rating', { ascending: false, nullsFirst: false });
    } else {
      query = query.order('name', { ascending: true });
    }

    return query;
  }
}

export class CartQueries {
  static async getCartWithItems(cartId: string) {
    const { data, error } = await supabase
      .from('carts')
      .select(`
        *,
        items:cart_items (
          *,
          product:products (*)
        )
      `)
      .eq('id', cartId)
      .single();

    if (error) throw error;
    return data;
  }

  static async verifyCartOwnership(cartId: string, userId: string) {
    const { data, error } = await supabase
      .from('carts')
      .select('id')
      .eq('id', cartId)
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return data;
  }
}

export class DatabaseHelpers {
  static async recordExists(table: string, field: string, value: string): Promise<boolean> {
    const { data, error } = await supabase
      .from(table)
      .select('id')
      .eq(field, value)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return !!data;
  }

  static async getRecordCount(table: string, filters: Record<string, unknown> = {}): Promise<number> {
    let query = supabase.from(table).select('*', { count: 'exact', head: true });

    Object.entries(filters).forEach(([key, value]) => {
      query = query.eq(key, value);
    });

    const { count, error } = await query;
    if (error) throw error;
    
    return count || 0;
  }
}
