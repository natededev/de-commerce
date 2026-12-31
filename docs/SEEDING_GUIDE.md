# Seeding Guide

How to set up the database and create demo data for DE-Commerce.

## Prerequisites

- A Supabase project (database + auth)
- `backend/.env` with `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`
  (service-role key — the seed bypasses RLS)

## 1. Apply the schema

In the Supabase Dashboard → SQL Editor:

- **Fresh project:** run `backend/src/database/schema.sql`.
- **Existing project:** run the numbered migrations in order —
  `001_auth_hardening.sql`, `002_checkout_orders.sql`,
  `003_align_orders_schema.sql`.

## 2. Seed demo data

```bash
cd backend && npm run db:seed
```

The seed (`backend/src/database/seed.ts`) is idempotent — safe to re-run any
number of times. Existing users are detected and their `public.users` role is
re-confirmed; existing products (matched by name) are never modified.

## 3. What the seed creates

- **2 demo users** via the Supabase Admin API, pre-verified (email
  confirmation bypassed) so reviewers can log in immediately:

  | Account | Email             | Password     | Role  |
  | ------- | ----------------- | ------------ | ----- |
  | Admin   | `admin@gmail.com` | `demo123456` | ADMIN |
  | User    | `user@gmail.com`  | `demo123456` | USER  |

- **13 products** (mostly electronics; a couple are intentionally out of
  stock). Images are Unsplash URLs.

It does **not** create carts or orders — sign in as the demo user and use the
app if you want realistic cart/order data.

## 4. Verify

- Open the demo login bar on `/login`, copy the admin credentials, sign in.
- Product list, cart, and checkout should work end-to-end (orders are
  recorded without charging money — payments are stubbed).

## Troubleshooting

- **"User already registered"** in the seed output — normal; the account
  already exists and its role is re-confirmed instead.
- **"No public.users row" / cart 500s** — the schema wasn't applied. Run
  `schema.sql` (or `001_auth_hardening.sql`) first; the seed needs the
  `users` mirror table.
- **Permission errors on inserts** — you're using the anon key. The seed and
  the backend both require the service-role key.
- **Login fails with "Email not confirmed"** for accounts you created by
  hand — confirm them in Supabase Dashboard → Authentication, or use the
  seeded demo accounts (already pre-verified).

## Production notes

- Delete the demo users (Supabase Dashboard → Authentication) for a real
  store.
- Enable email confirmation in Supabase Auth settings.
- Keep the service-role key server-side only.
