# Growexa

Full commercial SaaS (all 20 epics). Sprint 17 paid pilot is an interim revenue milestone — marketplace/Meta/Razorpay stay fail-closed until approvals.

## Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Apps:** Next.js 15 (App Router) + TypeScript
  - `apps/website` — public site (`:3000`)
  - `apps/dashboard` — customer CRM shell (`:3001`)
  - `apps/admin` — super admin shell (`:3002`)
- **Shared:** `@growexa/ui`, `@growexa/env`, `@growexa/auth`, ESLint + TS configs
- **Data:** `supabase/` migrations (profiles, orgs, leads, RLS)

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

- Dashboard `/app/*` requires Supabase session + verified email + onboarding.
- Admin `/privileged/*` requires `platform_admins` + MFA AAL2.
- Never commit service-role keys; see `docs/SUPABASE.md` / `docs/AUTH.md`.
- CI production job is gated on the GitHub `production` Environment approval.
