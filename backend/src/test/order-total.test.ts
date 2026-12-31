// Unit tests for the order-total integrity check (the same pure function the
// order service uses to re-verify the database-computed order total).

import { describe, it, expect } from 'vitest';
import { computeOrderTotal } from '../services/order.service';

describe('computeOrderTotal (double-entry check for GET /api/orders/:id)', () => {
  it('returns 0 for an empty order', () => {
    expect(computeOrderTotal([])).toBe(0);
  });

  it('sums a single line (price × quantity)', () => {
    expect(computeOrderTotal([{ price: 149.99, quantity: 2 }])).toBe(299.98);
  });

  it('sums multiple lines', () => {
    expect(
      computeOrderTotal([
        { price: 149.99, quantity: 2 },
        { price: 399.99, quantity: 1 },
        { price: 79.99, quantity: 1 },
      ])
    ).toBe(779.96);
  });

  it('rounds to cents to avoid float drift', () => {
    expect(computeOrderTotal([{ price: 0.1, quantity: 3 }])).toBe(0.3);
  });
});