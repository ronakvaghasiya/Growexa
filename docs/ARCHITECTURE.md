# Growexa Architecture

| Field | Value |
| --- | --- |
| Updated | 2026-12-01 |
| Epic | SCRUM-7 — Project Architecture & Setup |
| Status | Provisional engineering baseline |
| Product bias | Agency services + Lead CRM pilot first; marketplace/SaaS later |

---

## 1. Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Monorepo | pnpm workspaces + Turborepo | Shared UI/env/config; single install/build/lint from root |
| Apps | `apps/website` (3000), `apps/dashboard` (3001), `apps/admin` (3002) | Separate public / tenant / privileged boundaries |
| Framework | Next.js 15 App Router + React 19 + TypeScript strict | Matches ticket prompts; SSR-friendly |
| UI system | Shared `@growexa/ui` + Tailwind preset | Single CSS token system from provisional `DESIGN_SYSTEM.md` |
| Env | Zod schemas in `@growexa/env` + per-app `.env.example` | Fail closed; secrets stay server-side / out of Git |
| Auth | Supabase + `@growexa/auth` (SCRUM-8) | Email/password, verify, reset, onboarding, admin MFA |
| Backend | Supabase migrations under `supabase/` | Local/cloud project keys human-provisioned |
| Automation | Local n8n sandbox docs (`infra/n8n`) | Not publicly exposed; inactive workflows |

Design docs under `docs/` remain **provisional** pending founder PRD/brand approval. Architecture aligns with them without fabricating approvals.

---

## 2. Repository layout

```
apps/
  website/      # Public marketing + lead capture surface
  dashboard/    # Customer / tenant CRM shell
  admin/        # Super-admin boundary
packages/
  ui/           # Button, Input, Card, layout primitives + theme CSS
  env/          # Validated client/server env schemas
  auth/         # RBAC, redirects, MFA helpers, Supabase clients
  eslint-config/
  typescript-config/
supabase/       # CLI config + SQL migrations (profiles/orgs/RLS)
infra/n8n/      # Local sandbox compose + runbook
.cursor/rules/  # Scoped MDC rules (SCRUM-56)
docs/           # Research, design, architecture, project state
```

---

## 3. Branch conventions

| Branch | Purpose |
| --- | --- |
| `main` | Protected production line |
| `feat/<ticket>-short-name` | Feature work (e.g. `feat/SCRUM-49-website`) |
| `fix/<ticket>-short-name` | Bug fixes |
| `chore/<topic>` | Tooling / docs-only |

Prefer small, ticket-scoped PRs. Never commit `.env`, `.env.local`, or service-role keys.

---

## 4. Environments

| Mode | `GROWEXA_ENV` | Notes |
| --- | --- | --- |
| Local | `development` | `.env.local` per app (gitignored) |
| Staging | `staging` | CI secrets; no production data |
| Production | `production` | Deploy gated on approval (CI workflow) |

Shared example templates: `apps/*/.env.example`, root `.env.*.example`.

---

## 5. Server boundaries

- Public website may call only public/anon APIs once provisioned.
- Dashboard and admin treat `SUPABASE_SERVICE_ROLE_KEY` as server-only.
- Tenant isolation and RLS belong to SCRUM-8+; do not invent cross-tenant access.
- External integrations (Meta, WhatsApp, billing) stay disabled until approval.

---

## 6. Verification baseline

From repo root after `pnpm install`:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

---

## 7. Open blockers (architecture)

- Supabase cloud project + keys not provisioned (human); Docker start blocked in some agent environments — see `docs/SUPABASE.md`.
- Google OAuth provider credentials pending.
- Founder PRD/brand approval pending — tokens remain provisional.
- Employer/IP policy ticket SCRUM-271 remains To Do (linked from SCRUM-47).
