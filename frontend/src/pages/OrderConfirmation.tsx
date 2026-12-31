// OrderConfirmation: shows a placed order using server-verified data
// (totals re-checked against stored line items by the backend).

import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrder } from '@/features/orders/hooks/use-order';
import { formatCurrency } from '@/lib/currency';
import type { ShippingAddress } from '@/features/orders/services/order-service';
import { siteConfig } from '@/config/site';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Processing',
  paid: 'Paid',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const OrderConfirmation: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { order, loading, error } = useOrder(id);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Skeleton className="h-10 w-64 mb-6" />
        <Skeleton className="h-40 w-full mb-6" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Order not found</h1>
        <p className="text-muted-foreground mb-6">
          {error ?? 'This order does not exist or belongs to another account.'}
        </p>
        <Button asChild>
          <Link to="/products">Browse products</Link>
        </Button>
      </div>
    );
  }

  const address = order.shippingAddress as ShippingAddress | null;

  return (
    <>
      <Helmet>
        <title>Order confirmed | {siteConfig.name}</title>
      </Helmet>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-2">
          <CheckCircle2 className="h-10 w-10 text-success" />
          <h1 className="text-3xl font-bold">Order confirmed</h1>
        </div>
        <p className="text-muted-foreground mb-6">
          Order{' '}
          <span className="font-mono text-foreground">{order.id.slice(0, 8)}</span>{' '}
          ·{' '}
          <Badge variant="secondary">
            {STATUS_LABELS[order.status] ?? order.status}
          </Badge>
        </p>

        <div className="border border-border rounded-lg p-4 sm:p-6 mb-6">
          <h2 className="font-semibold mb-4">Items</h2>
          <div className="space-y-3">
            {order.orderItems.map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="truncate mr-2">
                  {item.product.name} × {item.quantity}
                </span>
                <span className="font-medium">
                  {formatCurrency(item.priceAtTime * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span>
              {formatCurrency(order.total)}
            </span>
          </div>
        </div>

        {address && (
          <div className="border border-border rounded-lg p-4 sm:p-6 mb-8">
            <h2 className="font-semibold mb-2">Shipping to</h2>
            <p className="text-sm text-muted-foreground">
              {address.fullName}
              <br />
              {address.street}
              <br />
              {address.city}, {address.zip}
              <br />
              {address.country}
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground mb-8">
          Demo checkout: payment is not processed in this demo — the order is
          recorded with status “{STATUS_LABELS[order.status] ?? order.status}”.
        </p>

        <Button asChild size="lg">
          <Link to="/products">
            Continue shopping
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </>
  );
};

export default OrderConfirmation;
