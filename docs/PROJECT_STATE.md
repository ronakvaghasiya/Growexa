# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-8 — Database & Authentication (**In Progress** — 9/15 children Done)
- **Focus:** Human-provision Supabase keys + Docker so SCRUM-59/64/65/67/68/69 can close
- **MVP bias:** Agency services + Lead CRM pilot (locked)

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` + `@growexa/auth` + `@growexa/env`
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS

## Blockers

- Cloud Supabase project + keys (human) — do not invent project IDs/secrets
- Docker socket denied here → `supabase start` not verified in this environment
- Google OAuth client credentials (human)
- Founder PRD/brand approval (design tokens provisional)
- SCRUM-271 employer/IP review still To Do (policy gate)

## Next action

- Human: Docker access + Supabase project keys → `npx supabase start` / `db push`, then re-verify SCRUM-59/64/65/67/68/69
- After SCRUM-8 closes: **SCRUM-9 — Main Public Website**
