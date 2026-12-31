# Development Guide

Local development setup for DE-Commerce. For deployment see
[DEPLOYMENT.md](DEPLOYMENT.md), for database setup see
[SEEDING_GUIDE.md](SEEDING_GUIDE.md).

## Prerequisites

- Node.js 18+ and npm 10+
- A Supabase project (database + auth)

## 1. Clone and install

```bash
git clone https://github.com/natededev/de-commerce.git
cd de-commerce

# Windows: installs root/frontend/backend deps and creates .env files
./setup.bat

# macOS/Linux (or manual):
npm run install:all
```

## 2. Environment variables

Copy the matching sections from `.env.example` into `backend/.env` and
`frontend/.env`:

- `backend/.env` — `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`,
  `SUPABASE_JWKS_URL`, `ALLOWED_ORIGINS`. The backend refuses to start if
  the Supabase variables are missing (fail fast by design).
- `frontend/.env` — `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`.
- Stripe keys are **not required** — payments are stubbed in this demo.

## 3. Database schema and demo data

Apply `backend/src/database/schema.sql` (fresh project) or the numbered
migrations `001_auth_hardening.sql` → `003_align_orders_schema.sql`
(existing project) in the Supabase SQL Editor, then seed:

```bash
cd backend && npm run db:seed
```

Details and troubleshooting: [SEEDING_GUIDE.md](SEEDING_GUIDE.md).

## 4. Run the dev servers

```bash
npm run dev   # from the repo root — starts both servers concurrently
```

- Frontend: http://localhost:8080 (Vite)
- Backend: http://localhost:3000 (API under `/api`, health check at `/health`)

## 5. Quality gates

Run these before committing (CI-equivalent of what the repo enforces):

```bash
npm run lint        # ESLint for both workspaces, --max-warnings 0
npm run type-check  # tsc --noEmit for both workspaces
npm run test        # Vitest for both workspaces
npm run build       # production build, frontend then backend
```

## Scripts (repo root)

| Command               | What it does                                  |
| --------------------- | --------------------------------------------- |
| `npm run dev`         | Backend + frontend dev servers concurrently   |
| `npm run build`       | Production build, frontend then backend       |
| `npm run test`        | Vitest for both workspaces                    |
| `npm run lint`        | ESLint with `--max-warnings 0` for both       |
| `npm run type-check`  | `tsc --noEmit` for both workspaces            |
| `npm run format`      | Prettier write                                |
| `npm run clean`       | Remove `dist` and Vite cache                  |
| `cd backend && npm run db:seed` | Idempotent demo users + products    |

## Troubleshooting

- **Port already in use** — the frontend auto-increments past 8080; kill the
  stale process (`npx kill-port 8080` / `3000`) if you need the exact port.
- **Backend exits immediately** — a required Supabase env var is missing
  (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_JWKS_URL`). Check
  `backend/.env`.
- **CORS errors in the browser** — add your frontend origin to
  `ALLOWED_ORIGINS` (comma-separated) in `backend/.env`.
- **Cart/checkout 500s** — the schema wasn't applied (missing
  `get_or_create_active_cart` / `create_order_from_cart` functions). Re-run
  the schema SQL.

## See also

- [README.md](../README.md) — overview and honest feature list
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) — codebase map
- [CONTRIBUTING.md](CONTRIBUTING.md) — workflow and PR guidelines
