# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Epic:** SCRUM-7 — Project Architecture & Setup
- **Focus:** Monorepo + three app shells + shared UI/env/rules/CI
- **MVP bias:** Agency services + Lead CRM pilot (locked)

## Decisions (active)

- pnpm + Turborepo monorepo
- Apps: website / dashboard / admin
- Shared `@growexa/ui` theme from provisional design tokens
- Auth deferred to SCRUM-8; privileged routes denied

## Blockers

- Supabase project provisioning (human/external)
- Founder PRD/brand approval (design tokens provisional)
- SCRUM-271 employer/IP review still To Do (policy gate; local scaffold proceeded)

## Next action

- Complete SCRUM-7 verification and Done transitions where AC met
- Next epic: **SCRUM-8 — Database & Authentication**
