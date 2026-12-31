import React from 'react';

interface ProductDetailQuantityProps {
  quantity: number;
  setQuantity: (q: number) => void;
  disabled?: boolean;
  /** Maximum purchasable quantity — pass the product's stockCount. */
  maxQuantity?: number;
}

const ProductDetailQuantityComponent: React.FC<ProductDetailQuantityProps> = ({
  quantity,
  setQuantity,
  disabled,
  maxQuantity,
}) => {
  const clampMax = maxQuantity ?? 99;
  const decrement = () => setQuantity(Math.max(1, quantity - 1));
  const increment = () => setQuantity(Math.min(clampMax, quantity + 1));

  return (
    <div className="flex items-center gap-4 w-full">
      <span className="font-medium whitespace-nowrap">Quantity:</span>
      <div className="flex items-center border border-border rounded-lg">
        <button
          onClick={decrement}
          className="p-2 hover:bg-muted transition-colors"
          disabled={disabled || quantity <= 1}
          type="button"
          aria-label="Decrease quantity"
        >
          -
        </button>
        <span
          className="px-4 py-2 border-l border-r border-border min-w-[3rem] text-center"
          aria-live="polite"
          aria-label={`Quantity: ${quantity}`}
        >
          {quantity}
        </span>
        <button
          onClick={increment}
          className="p-2 hover:bg-muted transition-colors"
          disabled={disabled || quantity >= clampMax}
          type="button"
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>
      {maxQuantity !== undefined && !disabled && (
        <span className="text-sm text-muted-foreground whitespace-nowrap">
          {maxQuantity} in stock
        </span>
      )}
    </div>
  );
};
export const ProductDetailQuantity = React.memo(ProductDetailQuantityComponent);
