# Growexa

Agency services + Lead CRM pilot (MVP). Marketplace / broader SaaS is future scope.

## Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Apps:** Next.js 15 (App Router) + TypeScript
  - `apps/website` — public site (`:3000`)
  - `apps/dashboard` — customer CRM shell (`:3001`)
  - `apps/admin` — super admin shell (`:3002`)
- **Shared:** `@growexa/ui`, `@growexa/env`, ESLint + TS configs

Design tokens in `docs/DESIGN_SYSTEM.md` are **provisional** pending founder approval.

## Quick start

```bash
pnpm install
cp apps/website/.env.example apps/website/.env.local
cp apps/dashboard/.env.example apps/dashboard/.env.local
cp apps/admin/.env.example apps/admin/.env.local
pnpm dev
```

Root scripts:

| Script | Purpose |
| --- | --- |
| `pnpm build` | Build all packages/apps |
| `pnpm lint` | ESLint across workspace |
| `pnpm typecheck` | `tsc --noEmit` across workspace |
| `pnpm test` | Package/app tests |

## Branch conventions

- `main` — production line
- `feat/<ticket>-slug` — features
- `fix/<ticket>-slug` — fixes
- `chore/<topic>` — tooling/docs

Never commit secrets (`.env`, `.env.local`, service-role keys).

## Docs

- `docs/ARCHITECTURE.md` — engineering decisions
- `docs/PROJECT_STATE.md` — concise live state
- `docs/N8N_SANDBOX.md` — local n8n sandbox
- Research + UI specs from prior epics under `docs/`

## Security notes

- Dashboard `/app/*` redirects without a real session cookie (no fake auth).
- Admin `/privileged/*` returns **403** until auth is implemented.
- CI production job is gated on the GitHub `production` Environment approval.
