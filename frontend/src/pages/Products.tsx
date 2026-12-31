// Products page: search (synced to ?q= for shareable links), category filter
// (from the dedicated categories endpoint), and server-driven product list.

import { useState, useEffect, Suspense, lazy } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
const ProductList = lazy(() =>
  import('@/features/products/components/ProductList').then(m => ({
    default: m.ProductList,
  }))
);
import { getCategories } from '@/features/products/services/product-service';
import { siteConfig } from '@/config/site';

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
}

const Products: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [categories, setCategories] = useState<string[]>([]);

  const debouncedSearch = useDebouncedValue(searchInput, 300);

  // Keep the URL in sync with the debounced search so links are shareable.
  useEffect(() => {
    const current = searchParams.get('q') ?? '';
    if (debouncedSearch !== current) {
      setSearchParams(
        debouncedSearch ? { q: debouncedSearch } : {},
        { replace: true }
      );
    }
  }, [debouncedSearch, searchParams, setSearchParams]);

  // Categories come from the dedicated endpoint — the complete list, not
  // just whatever appears on page one of products.
  useEffect(() => {
    let active = true;
    getCategories()
      .then(list => {
        if (active) setCategories([...list].sort());
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>Products | {siteConfig.name}</title>
        <meta
          name="description"
          content="Browse all products available at DE-Commerce."
        />
      </Helmet>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4">All Products</h1>
          <p className="text-muted-foreground">
            Discover our complete range of carefully curated products.
          </p>
        </div>

        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row gap-4">
          <form
            className="flex-1 relative"
            onSubmit={e => e.preventDefault()}
            autoComplete="off"
          >
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="product-search"
              name="search"
              placeholder="Search products..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="pl-10 h-12"
              autoComplete="off"
              aria-label="Search products"
            />
          </form>

          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger
              id="category-filter"
              name="category"
              className="w-full sm:w-48 h-12"
            >
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div style={{ minHeight: 600 }}>
          <Suspense
            fallback={
              <div className="py-20 text-center">Loading products…</div>
            }
          >
            <ProductList
              searchQuery={debouncedSearch}
              category={selectedCategory}
            />
          </Suspense>
        </div>
      </div>
    </>
  );
};

export default Products;
