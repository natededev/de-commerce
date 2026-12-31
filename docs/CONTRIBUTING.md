# Contributing to DE-Commerce

Thanks for your interest in contributing. Keep it simple and honest — this
is a portfolio-grade demo, and the bar is: everything you claim works, works.

## Getting started

1. Fork the repository and clone your fork
2. Run `setup.bat` (Windows) or `npm run install:all`, then configure
   `backend/.env` and `frontend/.env` from `.env.example` — see
   [DEVELOPMENT.md](DEVELOPMENT.md)
3. Apply the schema and seed demo data — see [SEEDING_GUIDE.md](SEEDING_GUIDE.md)
4. Create a feature branch

## Workflow

1. Make your change
2. Run the full gate set before committing:

   ```bash
   npm run lint        # --max-warnings 0 — warnings fail the build
   npm run type-check  # tsc --noEmit, both workspaces
   npm run test        # Vitest, both workspaces
   npm run build       # frontend + backend production builds
   ```

3. Commit with [Conventional Commits](https://www.conventionalcommits.org/)
   (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`)
4. Push and open a pull request with a clear description (screenshots for UI
   changes)

## Code guidelines

- **TypeScript strict.** No `any`; shared types come from
  `shared/types.d.ts` (import type-only — don't duplicate them).
- **React.** Function components and hooks; global state stays in the two
  contexts (Auth, Cart). No new state library.
- **Server-authoritative data.** Never trust client-computed money or stock
  values — prices, totals, and stock are recomputed server-side. If you add
  a write path, it goes through the backend (service role), never through
  client Supabase keys (RLS is SELECT-only by design).
- **Comments.** Explain *why*, not *what*. No narration of obvious code, no
  banner blocks, no references to code that no longer exists.

## Testing

- Vitest everywhere; React Testing Library for components
- Mock external dependencies (Supabase, network)
- Backend money logic (order totals) has an integrity check — keep its tests
  green when touching checkout

## Areas that could use help

- Test coverage (backend services, frontend hooks)
- Documentation improvements
- UI/UX polish

Feature requests are welcome, but note that **payments (Stripe) are
intentionally stubbed** in this demo — see the README before proposing
payment work so expectations line up.

## Getting help

- GitHub Issues for bugs and feature requests
- [README.md](../README.md) for the feature/limitations list
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) for where things live
