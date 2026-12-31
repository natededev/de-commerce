import React from 'react';
import { Button } from '@/components/ui/button';
import { ShoppingCart } from 'lucide-react';

interface ProductDetailActionsProps {
  onAddToCart: () => void;
  onBuyNow: () => void;
  disabled?: boolean;
}

const ProductDetailActionsComponent: React.FC<ProductDetailActionsProps> = ({
  onAddToCart,
  onBuyNow,
  disabled,
}) => (
  <div className="w-full space-y-4">
    <div className="flex flex-col sm:flex-row gap-4 w-full">
      <Button
        onClick={onAddToCart}
        disabled={disabled}
        className="flex-1 w-full h-12 text-base font-medium"
      >
        <ShoppingCart className="h-5 w-5 mr-2" />
        Add to Cart
      </Button>
      <Button
        onClick={onBuyNow}
        disabled={disabled}
        variant="outline"
        className="flex-1 w-full h-12 text-base font-medium"
      >
        Buy Now
      </Button>
    </div>
  </div>
);
export const ProductDetailActions = React.memo(ProductDetailActionsComponent);
