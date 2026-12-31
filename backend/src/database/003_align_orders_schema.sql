-- ============================================================================
-- 003_align_orders_schema.sql — Phase B schema-drift fix
--
-- The live `orders` table was created from an older schema revision and is
-- missing two columns that exist in backend/src/database/schema.sql:
--   - stripe_payment_intent_id (payments stay stubbed in the demo MVP, but
--     the column belongs to the documented schema)
--   - shipping_address (required by the Phase B checkout flow)
--
-- Idempotent: ADD COLUMN IF NOT EXISTS is safe to re-run.
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_address JSONB;