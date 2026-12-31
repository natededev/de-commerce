-- ============================================================================
-- 002_checkout_orders.sql — Phase B: server-authoritative checkout
-- Applied as a tracked migration via the Supabase Management API.
--
-- Creates one atomic, race-safe checkout function that:
--   1. Validates every cart item against live product stock
--      (locking product rows so a concurrent checkout re-reads the
--      post-decrement stock and fails cleanly instead of overselling).
--   2. Claims the cart atomically ('active' → 'converted_to_order');
--      a concurrent checkout loses the claim and errors out.
--   3. Inserts the order + order_items with price_at_time taken from the
--      products table (never from the client) and computes the total
--      server-side from the stored line items.
--   4. Decrements stock and flips in_stock to false when it reaches zero.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_order_from_cart(
    p_user_id UUID,
    p_shipping_address JSONB
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
    v_cart_id UUID;
    v_order_id UUID;
    v_claimed INTEGER;
    v_item RECORD;
BEGIN
    -- 1. Locate the user's active cart (no row = nothing to check out).
    SELECT id INTO v_cart_id
    FROM carts
    WHERE user_id = p_user_id AND status = 'active';

    IF v_cart_id IS NULL THEN
        RAISE EXCEPTION 'Cart is empty';
    END IF;

    -- 2. Lock and validate every item against live stock.
    FOR v_item IN
        SELECT ci.quantity,
               p.id AS product_id,
               p.name,
               p.price,
               p.stock_count,
               p.in_stock
        FROM cart_items ci
        JOIN products p ON p.id = ci.product_id
        WHERE ci.cart_id = v_cart_id
        FOR UPDATE OF p
    LOOP
        IF NOT v_item.in_stock OR v_item.stock_count < v_item.quantity THEN
            RAISE EXCEPTION 'Insufficient stock for %', v_item.name;
        END IF;
    END LOOP;

    IF NOT EXISTS (SELECT 1 FROM cart_items WHERE cart_id = v_cart_id) THEN
        RAISE EXCEPTION 'Cart is empty';
    END IF;

    -- 3. Claim the cart atomically; a concurrent checkout loses this race.
    UPDATE carts
    SET status = 'converted_to_order'
    WHERE id = v_cart_id AND status = 'active';
    GET DIAGNOSTICS v_claimed = ROW_COUNT;
    IF v_claimed = 0 THEN
        RAISE EXCEPTION 'Cart has already been processed';
    END IF;

    -- 4. Create the order (total recomputed below from stored line items).
    INSERT INTO orders (user_id, status, total, shipping_address)
    VALUES (p_user_id, 'pending', 0, p_shipping_address)
    RETURNING id INTO v_order_id;

    INSERT INTO order_items (order_id, product_id, quantity, price_at_time)
    SELECT v_order_id, ci.product_id, ci.quantity, p.price
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    WHERE ci.cart_id = v_cart_id;

    UPDATE products p
    SET stock_count = p.stock_count - ci.quantity,
        in_stock = (p.stock_count - ci.quantity) > 0
    FROM cart_items ci
    WHERE ci.cart_id = v_cart_id
      AND p.id = ci.product_id;

    UPDATE orders
    SET total = (SELECT COALESCE(SUM(oi.quantity * oi.price_at_time), 0)
                 FROM order_items oi
                 WHERE oi.order_id = v_order_id)
    WHERE id = v_order_id;

    RETURN v_order_id;
END;
$$;