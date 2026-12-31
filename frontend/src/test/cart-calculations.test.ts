// Unit tests for cart math (guest cart state + the guest→server merge).

import { describe, it, expect } from 'vitest';
import {
  addItemToCartItems,
  removeItemFromCartItems,
  updateItemQuantityInCartItems,
  calculateCartTotals,
  updateCartTotals,
  mergeCartItems,
} from '../lib/cart-calculations';
import type { Cart, CartItem, Product } from '../types';

const makeProduct = (id: string, price: number): Product => ({
  id,
  name: `Product ${id}`,
  description: 'Test description',
  price,
  image: 'https://example.com/img.jpg',
  category: 'Test',
  inStock: true,
  stockCount: 10,
  reviewCount: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const makeItem = (product: Product, quantity: number): CartItem => ({
  id: `item-${product.id}`,
  cartId: 'cart-1',
  productId: product.id,
  quantity,
  product,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const emptyCart: Cart = {
  id: 'cart-1',
  userId: 'user-1',
  status: 'active',
  items: [],
  total: 0,
  itemCount: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('addItemToCartItems', () => {
  it('adds a new product as a new line item', () => {
    const product = makeProduct('p1', 10);
    const items = addItemToCartItems([], product, 2, 'cart-1');
    expect(items).toHaveLength(1);
    expect(items[0].productId).toBe('p1');
    expect(items[0].quantity).toBe(2);
  });

  it('sums quantity when the product already exists (no duplicate lines)', () => {
    const product = makeProduct('p1', 10);
    const items = addItemToCartItems(
      [makeItem(product, 1)],
      product,
      2,
      'cart-1'
    );
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
  });
});

describe('removeItemFromCartItems', () => {
  it('removes only the line matching the product id', () => {
    const p1 = makeProduct('p1', 10);
    const p2 = makeProduct('p2', 5);
    const items = removeItemFromCartItems(
      [makeItem(p1, 1), makeItem(p2, 1)],
      'p1'
    );
    expect(items).toHaveLength(1);
    expect(items[0].productId).toBe('p2');
  });
});

describe('updateItemQuantityInCartItems', () => {
  it('sets the new quantity', () => {
    const product = makeProduct('p1', 10);
    const items = updateItemQuantityInCartItems(
      [makeItem(product, 1)],
      'p1',
      5
    );
    expect(items[0].quantity).toBe(5);
  });

  it('removes the line when quantity drops to zero', () => {
    const product = makeProduct('p1', 10);
    const items = updateItemQuantityInCartItems(
      [makeItem(product, 2)],
      'p1',
      0
    );
    expect(items).toHaveLength(0);
  });
});

describe('calculateCartTotals', () => {
  it('sums line totals and quantities', () => {
    const totals = calculateCartTotals([
      makeItem(makeProduct('p1', 19.99), 2),
      makeItem(makeProduct('p2', 5.0), 1),
    ]);
    expect(totals.total).toBeCloseTo(44.98, 2);
    expect(totals.itemCount).toBe(3);
  });

  it('returns zeros for an empty cart', () => {
    expect(calculateCartTotals([])).toEqual({ total: 0, itemCount: 0 });
  });

  it('rounds to cents to avoid float drift', () => {
    const totals = calculateCartTotals([makeItem(makeProduct('p1', 0.1), 3)]);
    expect(totals.total).toBe(0.3);
  });
});

describe('updateCartTotals', () => {
  it('recomputes totals and keeps cart identity', () => {
    const items = [makeItem(makeProduct('p1', 10), 2)];
    const updated = updateCartTotals(emptyCart, items);
    expect(updated.total).toBe(20);
    expect(updated.itemCount).toBe(2);
    expect(updated.id).toBe('cart-1');
  });
});

describe('mergeCartItems (guest → server on login)', () => {
  it('sums quantities for products present in both carts', () => {
    const p1 = makeProduct('p1', 10);
    const p2 = makeProduct('p2', 5);
    const p3 = makeProduct('p3', 7);
    const merged = mergeCartItems(
      [makeItem(p1, 1), makeItem(p2, 2)],
      [makeItem(p1, 2), makeItem(p3, 1)]
    );
    expect(merged).toHaveLength(3);
    expect(merged.find(i => i.productId === 'p1')?.quantity).toBe(3);
    expect(merged.find(i => i.productId === 'p2')?.quantity).toBe(2);
    expect(merged.find(i => i.productId === 'p3')?.quantity).toBe(1);
  });

  it('returns server items untouched when the guest cart is empty', () => {
    const p1 = makeProduct('p1', 10);
    const merged = mergeCartItems([makeItem(p1, 2)], []);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(2);
  });

  it('keeps guest-only items when the server cart is empty', () => {
    const p1 = makeProduct('p1', 10);
    const merged = mergeCartItems([], [makeItem(p1, 3)]);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(3);
  });
});