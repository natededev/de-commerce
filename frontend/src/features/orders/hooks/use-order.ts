// useOrder: fetches a single order for the confirmation page.

import { useEffect, useState } from 'react';
import { Order } from '@/types';
import { getOrder } from '@/features/orders/services/order-service';

export function useOrder(id?: string) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setOrder(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    getOrder(id)
      .then(result => {
        if (active) setOrder(result);
      })
      .catch(err => {
        if (!active) return;
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Failed to load order'
        );
        setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return { order, loading, error };
}