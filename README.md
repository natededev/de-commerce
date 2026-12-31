# DE-Commerce

A full-stack e-commerce demo built as a portfolio project: a React storefront
backed by an Express API on Supabase/PostgreSQL. Auth, cart, checkout, and
orders are real and server-authoritative; **payments are stubbed** (orders are
recorded without charging money).

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://www.nodejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

## Stack (exact)

| Layer     | Technology                                                                    |
| --------- | ----------------------------------------------------------------------------- |
| Frontend  | React 19, TypeScript, Vite (port **8080**), Tailwind CSS, shadcn/ui-style components (Radix), React Router 7, react-helmet-async, sonner |
| Backend   | Node.js, Express 4, TypeScript (port **3000**, API under `/api`)              |
| Database  | PostgreSQL via Supabase, Row Level Security, Auth (JWT verified via JWKS)      |
| State     | React Context (Auth, Cart) — no Redux / React Query / Zustand                  |
| Testing   | Vitest + Testing Library (frontend), Vitest (backend)                          |
| Tooling   | ESLint (flat config, `--max-warnings 0`), Prettier, TypeScript `tsc --noEmit`  |

## Demo credentials

The login page shows a copyable demo-credentials bar:

| Account | Email             | Password     | Role  |
| ------- | ----------------- | ------------ | ----- |
| Admin   | `admin@gmail.com` | `demo123456` | ADMIN |
| User    | `user@gmail.com`  | `demo123456` | USER  |

Demo accounts are pre-verified (email confirmation bypassed) so reviewers can
sign in immediately. New signups DO require email confirmation.

## Quick start

```bash
# 1. Install dependencies (root npm workspaces + per-workspace installs)
npm run install:all

# 2. Configure environment (copy .env.example into backend/.env and frontend/.env)
#    backend/.env  → SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_JWKS_URL
#    frontend/.env → VITE_API_BASE_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY

# 3. Create the database schema (Supabase Dashboard → SQL Editor)
#    Fresh project: backend/src/database/schema.sql
#    Existing project: backend/src/database/001_auth_hardening.sql (+ 002/003)

# 4. Seed demo users + product catalog (idempotent — safe to re-run)
cd backend && npm run db:seed

# 5. Run both servers
npm run dev   # from the repo root (concurrently)
# Frontend: http://localhost:8080
# Backend:  http://localhost:3000/api
```

## What actually works

- **Auth**: Supabase Auth with JWT verification on the backend (JWKS, no
  hardcoded fallbacks). Roles are read from `public.users`, never from
  client-writable JWT metadata.
- **Cart**: guest cart in localStorage; on login the guest cart is **merged**
  into the server cart (quantities summed, nothing silently dropped). The
  server cart is authoritative while signed in.
- **Checkout & orders**: shipping form → server-side order creation through a
  race-safe `create_order_from_cart` Postgres RPC. Totals are recomputed from
  database prices server-side — client totals are display-only. Stock is
  decremented atomically in the same transaction.
- **Products**: server-driven pagination/sorting/search, category list from a
  dedicated endpoint, USD-only pricing via one shared formatter.
- **Money**: single `formatCurrency` util (`frontend/src/lib/currency.ts`),
  USD only by design.

## Architecture & trade-offs

- **Server-authoritative data.** Cart mutations round-trip through the API and
  the returned cart replaces local state; order totals are verified
  server-side. Trade-off: more requests, far fewer classes of client bugs.
- **RLS as defense-in-depth.** All policies are SELECT-only for direct client
  access; writes flow exclusively through the backend's service-role key.
  Trade-off: the API layer is on the critical path for all writes.
- **Role protection.** A trigger (`prevent_role_self_update`) plus SELECT-only
  user policies make role self-promotion impossible for regular users.
- **No client cache library.** Data fetching uses small purpose-built hooks
  with abort/`active` flags instead of React Query. Trade-off: less caching
  machinery, more explicit fetch code.
- **Payments stubbed by design.** The Stripe route/service files are one-line
  placeholders and are not mounted in the server; checkout records the order
  with a payment-free `pending` status. The seams for a real integration
  (Stripe types in `shared/types.d.ts`, the `stripe` dependency) remain in
  place but nothing is wired.

## Known limitations (honest list)

- **Payments are stubbed** — no Stripe integration; no charge happens. The
  `stripe` npm package is installed but unused by any running code.
- Demo credentials are public in this repo (intentional, for reviewers).
- Marketing copy is placeholder content: the About page stats (50K+
  customers, 99% satisfaction…) and home-page testimonials are dummy data,
  not real metrics.
- Header nav hardcodes Furniture / Home Decor / Kitchen & Dining links; some
  seeded categories may have no products, so those links show an empty list.
- The Contact page is intentionally information-only (no contact form backend).
- No dark mode; the design system is light-theme only.
- No wishlist or product reviews (`site.ts` feature flags are `false` and no
  UI exists for them).

## Scripts

| Command (repo root)             | What it does                               |
| ------------------------------- | ------------------------------------------ |
| `npm run dev`                   | Backend + frontend dev servers concurrently |
| `npm run build`                 | Production build, frontend then backend    |
| `npm run test`                  | Vitest for both workspaces                 |
| `npm run lint`                  | ESLint with `--max-warnings 0` for both    |
| `npm run type-check`            | `tsc --noEmit` for both workspaces         |
| `cd backend && npm run db:seed` | Idempotent demo users + product catalog    |

## Documentation

- [Deployment Guide](docs/DEPLOYMENT.md) — Vercel + Node host + Supabase setup
- [Seeding Guide](docs/SEEDING_GUIDE.md) — database setup and demo data
- [Development Guide](docs/DEVELOPMENT.md) — local workflow
- [Project Structure](docs/PROJECT_STRUCTURE.md) — codebase overview
- [Contributing](docs/CONTRIBUTING.md) — workflow, gates, PR guidelines

## License

MIT — © Natededev. Built by Natededev
([github.com/natededev](https://github.com/natededev)).
