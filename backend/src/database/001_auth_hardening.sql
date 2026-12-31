-- ============================================================================
-- 001_auth_hardening.sql — Phase A security migration
-- Run ONCE in the Supabase SQL Editor (Dashboard → SQL Editor).
--
-- What it does:
--   1. Drops the legacy `users.password` column (Supabase Auth is now the
--      only identity source; the custom bcrypt flow was removed).
--   2. Deletes public.users rows that are NOT backed by a Supabase Auth user
--      (legacy self-registered accounts). Carts/orders of those rows cascade.
--   3. Backfills a public.users mirror row for every existing auth user
--      (role 'USER').
--   4. Adds a trigger so every FUTURE signup is mirrored automatically —
--      always with role 'USER' (signup metadata is never trusted for roles).
--   5. Adds a defensive trigger so regular users can never change their own
--      `role`, even if a broad "update own row" RLS policy is added later.
--      Only the service role (the backend) may change roles.
-- ============================================================================

-- 1. Legacy password column (custom auth removed in Phase A)
ALTER TABLE public.users DROP COLUMN IF EXISTS password;

-- 2. Purge legacy rows not backed by Supabase Auth
--    (carts/cart_items/orders/order_items reference users ON DELETE CASCADE)
DELETE FROM public.users AS u
WHERE NOT EXISTS (SELECT 1 FROM auth.users AS au WHERE au.id = u.id);

-- 3. Backfill mirror rows for existing auth users
INSERT INTO public.users (id, email, name, role)
SELECT au.id,
       au.email,
       COALESCE(au.raw_user_meta_data->>'name', ''),
       'USER'
FROM auth.users AS au
LEFT JOIN public.users AS u ON u.id = au.id
WHERE au.email IS NOT NULL
  AND u.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 4. Mirror future signups automatically (role is ALWAYS 'USER' here)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    'USER'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Defensive guard: role changes are only allowed from the service role.
--    (RLS already denies user UPDATEs today — see the policy list below —
--    this trigger keeps the guarantee even if policies change later.)
CREATE OR REPLACE FUNCTION public.prevent_role_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'role can only be changed via the service role';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_role_self_update ON public.users;
CREATE TRIGGER prevent_role_self_update
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_update();

-- 6. Re-assert RLS state (idempotent).
--    Confirmed safe-by-default: public.users has RLS enabled and the only
--    policy is "Users can read own data" (SELECT via auth.uid() = id).
--    There is NO INSERT/UPDATE/DELETE policy, so authenticated users cannot
--    modify their own row (including `role`) through the API.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;