// useProducts: fetches products with SERVER-driven pagination and sorting.
// The backend owns the total count and page window; stock filtering stays
// client-side within the current page.

import { useEffect, useState, useMemo } from 'react';
import { Product } from '@/types';
import { getProducts } from '@/features/products/services/product-service';

const DEFAULT_PAGE_SIZE = 12;

// Frontend sort values map 1:1 to backend sortBy keys.
const SORT_PARAMS: Record<string, string> = {
  name: 'name',
  'price-low': 'price_asc',
  'price-high': 'price_desc',
  rating: 'rating_desc',
};

export function useProducts(
  searchQuery = '',
  category = '',
  options?: { pageSize?: number }
) {
  const pageSize = options?.pageSize ?? DEFAULT_PAGE_SIZE;

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [filterBy, setFilterBy] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Any change to the query resets back to the first page.
  useEffect(() => {
    setPage(1);
  }, [searchQuery, category, sortBy]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const fetchProducts = async () => {
      try {
        const result = await getProducts({
          search: searchQuery,
          category: category !== 'all' ? category : undefined,
          sortBy: SORT_PARAMS[sortBy] ?? 'name',
          page,
          limit: pageSize,
        });

        if (!active) return;
        const list = Array.isArray(result.data) ? result.data : [];
        setProducts(list);
        setTotal(typeof result.total === 'number' ? result.total : list.length);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Failed to load products'
        );
        setProducts([]);
        setTotal(0);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      active = false;
    };
  }, [searchQuery, category, sortBy, page, pageSize]);

  const filteredProducts = useMemo(() => {
    const productsArray = Array.isArray(products) ? products : [];
    if (filterBy === 'in-stock') {
      return productsArray.filter(product => product.inStock);
    }
    if (filterBy === 'out-of-stock') {
      return productsArray.filter(product => !product.inStock);
    }
    return productsArray;
  }, [products, filterBy]);

  return {
    products: filteredProducts,
    total,
    totalPages: Math.ceil(total / pageSize),
    page,
    setPage,
    sortBy,
    setSortBy,
    filterBy,
    setFilterBy,
    loading,
    error,
  };
}
