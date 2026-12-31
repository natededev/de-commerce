// ProductDetailImage: displays the product image with an error fallback.
// No AVIF/WebP <source> entries — the catalog serves plain image URLs, and
// fake format sources would 404 before the <img> fallback could render.

import React from 'react';
import { ImageOff } from 'lucide-react';

interface ProductDetailImageProps {
  image: string;
  name: string;
}

export const ProductDetailImage: React.FC<ProductDetailImageProps> = ({
  image,
  name,
}) => {
  const [hasError, setHasError] = React.useState(false);

  if (hasError) {
    return (
      <div className="aspect-square bg-muted/20 rounded-lg overflow-hidden flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <ImageOff className="h-10 w-10 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm">Image unavailable</p>
        </div>
      </div>
    );
  }

  return (
    <div className="aspect-square bg-muted/20 rounded-lg overflow-hidden">
      <img
        src={image}
        alt={name}
        className="w-full h-full object-cover"
        onError={() => setHasError(true)}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
};
