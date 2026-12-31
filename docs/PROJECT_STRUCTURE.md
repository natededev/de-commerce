# Project Structure

Monorepo layout of DE-Commerce (npm workspaces: `frontend`, `backend`).

```
de-commerce/
├── README.md                 # Overview, honest feature list
├── docs/                     # Deployment, seeding, development, structure, contributing
├── setup.bat                 # Windows onboarding (install deps, create .env files)
├── package.json              # Root scripts (dev/build/test/lint/type-check across workspaces)
├── tsconfig.base.json
├── .env.example              # Template for backend/.env and frontend/.env
├── shared/
│   └── types.d.ts            # Single source of truth for shared TS types
├── backend/                  # Node.js + Express 4 + TypeScript API (port 3000)
└── frontend/                 # React 19 + Vite + Tailwind storefront (port 8080)
```

## Backend (`backend/`)

```
backend/
├── src/
│   ├── index.ts              # Express app: helmet, CORS allow-list, rate limit, routes
│   ├── config/database.ts    # Supabase service-role client
│   ├── database/             # schema.sql, 001–003 migrations, seed.ts, reset scripts
│   ├── middleware/
│   │   ├── supabase-jwt.ts   # JWT verification via JWKS (ES256, issuer + audience)
│   │   ├── auth.ts           # requireAdmin — role read from public.users, never JWT
│   │   └── error-handler.ts  # ApiError-aware global handler + route helper
│   ├── routes/               # products, cart, orders, users
│   │   └── stripe.routes.ts  # disabled one-line stub (payments are stubbed)
│   ├── services/
│   │   ├── cart/             # cart-operations, cart-item-operations, product-validation
│   │   ├── order.service.ts  # checkout via create_order_from_cart RPC + integrity check
│   │   ├── product.service.ts
│   │   ├── user.service.ts   # public.users profile reads/updates
│   │   └── stripe.service.ts # disabled one-line stub
│   ├── test/                 # Vitest unit tests
│   ├── types/index.ts        # re-exports shared/types.d.ts (type-only)
│   └── utils/                # api-error, query builders
├── scripts/                  # seed-demo-users.js, setup-database.js (plain JS)
├── vercel.json
└── tsconfig.json             # excludes scripts/ (plain JS, not type-checked)
```

Notes:

- All writes go through the backend's service-role key. Database RLS is
  SELECT-only for client keys; the API is the only write path.
- `stripe.routes.ts` / `stripe.service.ts` are intentionally empty stubs —
  they are not mounted in `index.ts`.

## Frontend (`frontend/`)

```
frontend/
├── src/
│   ├── components/
│   │   ├── layout/           # Header, Footer
│   │   ├── ui/               # shadcn-style primitives (Radix-based)
│   │   ├── ErrorBoundary.tsx
│   │   ├── RequireAuth.tsx   # route guard for /checkout, /orders/:id, /settings
│   │   └── ScrollToTop.tsx
│   ├── config/site.ts        # siteConfig — branding, nav, shipping, SEO, feature flags
│   ├── contexts/             # AuthContext + CartContext (providers + context defs)
│   ├── features/
│   │   ├── auth/             # AuthForm, use-auth(-form), auth-service
│   │   ├── cart/             # CartItem, use-cart, cart.service
│   │   ├── orders/           # order-service, use-order (confirmation page data)
│   │   └── products/         # ProductList/Card + detail components, hooks, service
│   ├── lib/                  # api client, currency, cart-storage, cart-calculations,
│   │                         # site-utils, supabaseClient, variants, utils
│   ├── pages/                # route-based pages (Home, Products, Cart, Checkout, …)
│   ├── test/                 # Vitest + Testing Library
│   └── types/index.ts        # re-exports shared/types.d.ts (type-only)
├── public/                   # favicon, robots.txt
├── vercel.json               # SPA rewrites
└── vite.config.ts            # port 8080, chunk splitting, bundle visualizer (prod only)
```

Notes:

- State is React Context only — no Redux, Zustand, or React Query. Data
  fetching uses small purpose-built hooks with `active` flags.
- Money formatting lives in one place: `lib/currency.ts` (`formatCurrency`,
  USD-only).

## Shared types (`shared/types.d.ts`)

Declaration-only module imported with `import type` from both workspaces —
no runtime import, no build step, nothing emitted.
