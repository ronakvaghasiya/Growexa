# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-10 — Customer Dashboard (**In Progress** → shipping shell + role overviews)
- **Also open:** SCRUM-8 — Database & Authentication (**In Progress** — blocked children need Docker + human keys)
- **Next after SCRUM-10:** SCRUM-11 — Super Admin Panel
- **MVP bias:** Agency services + Lead CRM pilot (locked)

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- Dashboard chrome: role-aware nav + feature gates; creator/brand empty (no fake metrics)
- Workspace switcher = authorized org memberships (cookie `gx_workspace`); client roster gated until CRM schema
- Public pricing = inquiry CTA only until founder + CA approve list prices
- Contact enquiries persist to local `.data/` and/or optional `CONTACT_WEBHOOK_URL`

## Blockers

- Cloud Supabase project + keys (human) — SCRUM-8 remainder; dashboard reads fail closed without keys
- Docker socket denied here → `supabase start` not verified in this environment
- Google OAuth client credentials (human)
- Billing / notifications / OAuth connection backends not shipped (UI gated empty)
- Founder PRD/brand approval (design tokens provisional)
- Legal review for Privacy/Terms drafts (pages marked draft)
- SCRUM-271 employer/IP review still To Do (policy gate)

## Next action

- Finish SCRUM-10 Done when AC verified
- Then **SCRUM-11 — Super Admin Panel** (or continue SCRUM-8 unblock in parallel)
