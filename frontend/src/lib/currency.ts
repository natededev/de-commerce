/**
 * Money formatting — single source of truth (D2).
 *
 * DE-Commerce is USD-only: prices are stored in USD and displayed with one
 * formatter so every surface (cards, cart, checkout, order confirmation)
 * renders identically. No conversion, no persisted currency preference.
 */

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** Format an amount as US dollars, e.g. 19.99 → "$19.99". */
export function formatCurrency(amount: number): string {
  return usdFormatter.format(amount);
}
