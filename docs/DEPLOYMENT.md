# Deployment Guide

How to deploy DE-Commerce to production: Vercel frontend, a Node.js backend
host, and Supabase for database + auth. Payments are stubbed — no Stripe
configuration is required or used.

## Prerequisites

- Supabase project (database & auth)
- Vercel account (frontend hosting; `frontend/vercel.json` already contains
  the SPA rewrites)
- A Node.js host for the backend (Railway, Render, Fly.io, …)

## 1. Database setup (Supabase)

1. Open the Supabase Dashboard → SQL Editor
2. For a **fresh** project, run `backend/src/database/schema.sql`
   (for an existing database use the numbered migrations:
   `001_auth_hardening.sql`, `002_checkout_orders.sql`,
   `003_align_orders_schema.sql`)
3. Seed demo data from your machine:
   ```bash
   cd backend && npm run db:seed
   ```
   The seed is idempotent — safe to re-run. It creates the demo accounts
   (`admin@gmail.com` / `user@gmail.com`, password `demo123456`) and the
   product catalog. **Remove the demo users for a real store.**

## 2. Environment variables

Copy `.env.example` as the template.

**Backend (`backend/.env` on your Node host):**

- `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` — service-role key; the backend
  bypasses RLS for writes
- `SUPABASE_JWKS_URL` — JWT verification endpoint (must match the same project)
- `ALLOWED_ORIGINS` — your deployed frontend URL(s), comma-separated
  (production warns and allows nothing if left empty)
- `NODE_ENV=production`
- Stripe keys: **not required** — payments are stubbed in this demo

**Frontend (Vercel project settings):**

- `VITE_API_BASE_URL` — e.g. `https://your-api-host.example.com/api`
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — publishable/anon key only

## 3. Deploy backend

- Deploy the `backend` directory to your Node host
  (build: `npm run build` → run: `npm start`; health endpoint: `/health`)
- Set the backend environment variables from step 2
- Confirm `ALLOWED_ORIGINS` includes the final frontend URL

## 4. Deploy frontend

- Deploy the `frontend` directory to Vercel
- Set the `VITE_*` environment variables in the Vercel dashboard
- Verify the SPA rewrites from `frontend/vercel.json` are active (deep links
  like `/products/123` must not 404 on refresh)

## 5. Post-deployment checks

- `GET /health` on the backend returns ok
- Product list loads (frontend talks to `<api>/api/products`)
- Login with a demo account; add to cart; place an order; check
  `/orders/:id` confirmation (server-verified totals; no payment is charged)
- Sign out → guest cart still works; sign in → guest cart merges into the
  server cart

## 6. Production best practices

- Remove or rotate the demo credentials
- Enable email confirmation in Supabase (demo accounts bypass it)
- Keep the service-role key server-side only — never expose it to the browser
- Set up database backups and log monitoring

## See also

- [README.md](../README.md)
- [SEEDING_GUIDE.md](SEEDING_GUIDE.md)
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
