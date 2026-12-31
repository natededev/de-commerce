import { supabase } from '../config/database.js';
import { Product } from '../types/index.js';
import { ProductQueries } from '../utils/database-helpers.js';
import { ApiError } from '../utils/api-error.js';

interface ProductsResponse {
  data: Product[];
  total: number;
  page: number;
  limit: number;
}

function mapDatabaseToProduct(dbProduct: {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  in_stock: boolean;
  stock_count?: number;
  rating?: number;
  review_count?: number;
  created_at: string;
  updated_at: string;
}): Product {
  return {
    id: dbProduct.id,
    name: dbProduct.name,
    description: dbProduct.description,
    price: dbProduct.price,
    image: dbProduct.image,
    category: dbProduct.category,
    inStock: dbProduct.in_stock,
    stockCount: dbProduct.stock_count ?? 0,
    rating: dbProduct.rating,
    reviewCount: dbProduct.review_count ?? 0,
    createdAt: dbProduct.created_at,
    updatedAt: dbProduct.updated_at,
  };
}

export class ProductService {
  static async getAllProducts(
    page: number = 1,
    limit: number = 10,
    category?: string,
    search?: string,
    minPrice?: number,
    maxPrice?: number,
    sortBy?: string
  ): Promise<ProductsResponse> {
    const offset = (page - 1) * limit;

    const query = ProductQueries.buildFilteredQuery({
      category,
      search,
      minPrice,
      maxPrice,
      sortBy,
    });

    const finalQuery = query.range(offset, offset + limit - 1);

    const { data, error, count } = await finalQuery;

    if (error) {
      console.error('Supabase error in getAllProducts:', error);
      throw error;
    }

    return {
      data: data ? data.map(mapDatabaseToProduct) : [],
      total: count || 0,
      page,
      limit,
    };
  }

  static async getProductById(id: string): Promise<Product> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      // PGRST116: no row for .single() — 22P02: id is not a valid UUID.
      if (error.code === 'PGRST116' || error.code === '22P02') {
        throw new ApiError(404, 'Product not found');
      }
      throw error; // Unexpected DB failure → generic 500 at the route.
    }
    if (!data) {
      throw new ApiError(404, 'Product not found');
    }
    return mapDatabaseToProduct(data);
  }

  static async createProduct(
    productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Product> {
    // Map camelCase API fields to the database's snake_case columns.
    const payload = {
      name: productData.name,
      description: productData.description,
      price: productData.price,
      image: productData.image,
      category: productData.category,
      in_stock: productData.inStock,
      stock_count: productData.stockCount,
      rating: productData.rating ?? null,
      review_count: productData.reviewCount ?? 0,
    };

    const { data, error } = await supabase
      .from('products')
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return mapDatabaseToProduct(data);
  }

  static async updateProduct(
    id: string,
    updates: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Product> {
    // Map only the provided fields (camelCase → snake_case).
    const payload: Record<string, unknown> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.description !== undefined) {
      payload.description = updates.description;
    }
    if (updates.price !== undefined) payload.price = updates.price;
    if (updates.image !== undefined) payload.image = updates.image;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.inStock !== undefined) payload.in_stock = updates.inStock;
    if (updates.stockCount !== undefined) {
      payload.stock_count = updates.stockCount;
    }
    if (updates.rating !== undefined) payload.rating = updates.rating;
    if (updates.reviewCount !== undefined) {
      payload.review_count = updates.reviewCount;
    }

    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return mapDatabaseToProduct(data);
  }

  static async deleteProduct(id: string): Promise<void> {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  }

  static async getCategories(): Promise<string[]> {
    return ProductQueries.getDistinctCategories();
  }
}
