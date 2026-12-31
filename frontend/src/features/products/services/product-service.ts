import { Product } from '@/types';
import { apiClient } from '@/lib/api';
import { siteConfig } from '@/config/site';

const logError = (message: string, error: unknown) => {
  if (siteConfig.development.enableDebugLogs) {
    console.warn(`${message}:`, error);
  }
};

export interface ProductsResult {
  data: Product[];
  total?: number;
  page?: number;
  limit?: number;
}

export async function getProducts(params?: {
  search?: string;
  category?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}): Promise<ProductsResult> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const endpoint = `/products${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    // getWithMeta also surfaces the server-computed `total` so pagination
    // can be driven by the database instead of a truncated first page.
    return await apiClient.getWithMeta<Product[]>(endpoint);
  } catch (error) {
    logError('Failed to fetch products', error);
    throw error;
  }
}

export async function getProduct(id: string): Promise<Product> {
  try {
    const product = await apiClient.get<Product>(`/products/${id}`);
    return product;
  } catch (error) {
    logError('Failed to fetch product', error);
    throw error;
  }
}

export async function getCategories(): Promise<string[]> {
  try {
    // apiClient unwraps the `{ success, data }` envelope, so this resolves
    // to the categories array itself.
    const categories = await apiClient.get<string[]>('/products/categories');
    return Array.isArray(categories) ? categories : [];
  } catch (error) {
    logError('Failed to fetch categories', error);
    throw error;
  }
}
