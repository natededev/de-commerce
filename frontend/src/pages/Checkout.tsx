// Checkout page: collects shipping details and places a server-authoritative
// order. Totals shown here are indicative — the server recomputes them from
// database prices before the order is stored.

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ShoppingBag, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/features/cart/hooks/use-cart';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  placeOrder,
  type ShippingAddress,
} from '@/features/orders/services/order-service';
import { calculateShipping } from '@/lib/site-utils';
import { formatCurrency } from '@/lib/currency';
import { siteConfig } from '@/config/site';

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  street: z.string().trim().min(5, 'Street address is required'),
  city: z.string().trim().min(2, 'City is required'),
  zip: z.string().trim().min(3, 'ZIP / postal code is required'),
  country: z.string().trim().min(2, 'Country is required'),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { cart, refreshCart, isLoading } = useCart();
  const { user } = useAuth();
  const [isPlacing, setIsPlacing] = useState(false);
  const placedRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { fullName: user?.name ?? '', country: 'USA' },
  });

  // Prefill the name once the auth session has resolved.
  useEffect(() => {
    if (user?.name) setValue('fullName', user.name);
  }, [user?.name, setValue]);

  // Nothing to check out → back to the cart.
  useEffect(() => {
    if (!isLoading && cart.items.length === 0 && !placedRef.current) {
      navigate('/cart', { replace: true });
    }
  }, [isLoading, cart.items.length, navigate]);

  const subtotal = cart.total;
  const shipping = calculateShipping(subtotal);
  const total = subtotal + shipping;

  const onSubmit = async (data: CheckoutForm) => {
    setIsPlacing(true);
    try {
      const order = await placeOrder(data as ShippingAddress);
      placedRef.current = true;
      await refreshCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to place order'
      );
    } finally {
      setIsPlacing(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Checkout | {siteConfig.name}</title>
        <meta name="description" content="Complete your purchase." />
      </Helmet>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Skeleton className="h-96 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <h2 className="text-xl font-semibold mb-4">Shipping details</h2>
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
                noValidate
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="fullName">Full name</Label>
                    <Input id="fullName" {...register('fullName')} className="h-12" />
                    {errors.fullName && (
                      <p className="text-xs text-destructive">{errors.fullName.message}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="street">Street address</Label>
                    <Input
                      id="street"
                      {...register('street')}
                      className="h-12"
                      placeholder="123 Business St, Apt 4"
                    />
                    {errors.street && (
                      <p className="text-xs text-destructive">{errors.street.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" {...register('city')} className="h-12" />
                    {errors.city && (
                      <p className="text-xs text-destructive">{errors.city.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zip">ZIP / postal code</Label>
                    <Input id="zip" {...register('zip')} className="h-12" />
                    {errors.zip && (
                      <p className="text-xs text-destructive">{errors.zip.message}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="country">Country</Label>
                    <Input id="country" {...register('country')} className="h-12" />
                    {errors.country && (
                      <p className="text-xs text-destructive">{errors.country.message}</p>
                    )}
                  </div>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-12"
                  disabled={isPlacing || cart.items.length === 0}
                >
                  {isPlacing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Placing order…
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-5 w-5 mr-2" />
                      Place order — {formatCurrency(total)}
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  Demo checkout: the order is recorded and stock is reserved; the
                  payment step is not part of this demo.
                </p>
              </form>
            </div>

            <div>
              <div className="bg-card border border-border rounded-lg p-4 sm:p-6 sticky top-24">
                <h2 className="text-xl font-semibold mb-4">Order summary</h2>
                <div className="space-y-2 mb-4">
                  {cart.items.map(item => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground truncate mr-2">
                        {item.product.name} × {item.quantity}
                      </span>
                      <span>
                        {formatCurrency(item.product.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <Separator className="mb-4" />
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>
                      {shipping === 0 ? 'Free' : formatCurrency(shipping)}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total</span>
                    <span>
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-4 text-center">
                  Final totals are verified server-side at order placement.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Checkout;
