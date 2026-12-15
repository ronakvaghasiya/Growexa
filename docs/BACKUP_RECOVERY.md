# Backup & Recovery (SCRUM-266)

| Field | Value |
| --- | --- |
| Date | 2026-12-15 (Batch B local drill) |
| Status | Procedures documented; **local schema restore drill pass**; cloud/prod restore still pending |
| Companion | `docs/DISASTER_RECOVERY.md` |

## Objectives

| Objective | Target (provisional) | Status |
| --- | --- | --- |
| RPO (database) | ≤ 24h (Supabase daily backups on paid plans) | **Pending live project** |
| RTO (database) | ≤ 4h for non-prod restore drill | **Local schema restore pass** (~5s); cloud scratch pending |
| Config secrets | Recoverable from secret store / 1Password — not from Git | **Process** |

## Automated backups (intended)

1. **Supabase Postgres:** rely on platform Point-in-Time / daily backups once cloud project exists (`docs/SUPABASE.md`).
2. **Local/dev:** `pnpm dr:local` (`scripts/dr-local-dump-restore.mjs`) — schema-only dump → scratch restore dry-run. Evidence in gitignored `.local/dr-dumps/LAST_DRILL.json`.
3. **App config:** `.env.local` never committed; store production secrets in host secret manager.
4. **Credential ciphertext:** DB rows are ciphertext only; encryption keys backed up separately (`CREDENTIAL_RECOVERY_NOTES` in `@growexa/security`).

## Isolated restore drill (checklist)

Use a **non-production** project only.

1. Create scratch Supabase project or local stack.
2. Restore latest backup / dump into scratch (not production).
3. Run migrations if restore is schema-behind.
4. Smoke: auth login, one tenant CRM read, confirm RLS denies cross-tenant.
5. Record date, operator, RPO/RTO observed, issues.

| Drill | Date | Operator | Result |
| --- | --- | --- | --- |
| Local schema dump→scratch restore (`pnpm dr:local`) | 2026-12-15 | Agent Batch B | **pass** — 113/113 public tables; 113 RLS-enabled; key tables present; dump sha256 recorded in `.local/dr-dumps/LAST_DRILL.json` (gitignored; never commit dumps) |
| Cloud scratch / PITR | — | — | **Not run** — B-BACKUP-1 human (scratch cloud project) |

## Limitations (honest)

- Local schema drill ≠ production recovery readiness (no auth.users row recovery, no storage, no hosted PITR).
- In-process rate-limit state is ephemeral (not backed up; acceptable).
- Local `.data/enquiries.json` is dev-only; not a production store of record.
- Roles/ACLs stripped for scratch restore convenience; production restore uses platform roles.

## Blocker

**B-BACKUP-1 (cloud):** Human provisions scratch Supabase (or non-prod host) and runs one restore with auth smoke + tenant isolation check; paste evidence into this table. Local row alone does **not** clear production launch.
