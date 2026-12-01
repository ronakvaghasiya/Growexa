# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-9 — Main Public Website (**In Progress** → closing children; site implemented)
- **Also open:** SCRUM-8 — Database & Authentication (**In Progress** — blocked children need Docker + human keys)
- **MVP bias:** Agency services + Lead CRM pilot (locked)

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- Public pricing = inquiry CTA only until founder + CA approve list prices
- Contact enquiries persist to local `.data/` and/or optional `CONTACT_WEBHOOK_URL`

## Blockers

- Cloud Supabase project + keys (human) — SCRUM-8 remainder
- Docker socket denied here → `supabase start` not verified in this environment
- Google OAuth client credentials (human)
- Founder PRD/brand approval (design tokens provisional)
- Legal review for Privacy/Terms drafts
- SCRUM-271 employer/IP review still To Do (policy gate)

## Next action

- Close out SCRUM-9 children in Jira after verification comments
- Next epic: **SCRUM-10 — Customer Dashboard**
- Parallel: human unblocks SCRUM-8 secrets/Docker when available
