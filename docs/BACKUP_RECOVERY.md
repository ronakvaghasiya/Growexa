# Backup & Recovery (SCRUM-266)

| Field | Value |
| --- | --- |
| Date | 2026-12-01 |
| Status | Procedures documented; **non-production restore drill pending** live Supabase |

## Objectives

| Objective | Target (provisional) | Status |
| --- | --- | --- |
| RPO (database) | ≤ 24h (Supabase daily backups on paid plans) | **Pending live project** |
| RTO (database) | ≤ 4h for non-prod restore drill | **Pending drill** |
| Config secrets | Recoverable from secret store / 1Password — not from Git | **Process** |

## Automated backups (intended)

1. **Supabase Postgres:** rely on platform Point-in-Time / daily backups once cloud project exists (`docs/SUPABASE.md`).
2. **Local/dev:** `supabase db dump` via `sg docker` when local stack is running (verified startable; dump/restore drill still human evidence).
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
| — | — | — | **Not run** — local stack available; restore drill evidence still human (B-BACKUP-1) |

## Limitations (honest)

- No drill evidence yet → **do not claim production recovery readiness**.
- In-process rate-limit state is ephemeral (not backed up; acceptable).
- Local `.data/enquiries.json` is dev-only; not a production store of record.

## Blocker

**B-BACKUP-1:** Human provisions Supabase (or Docker) and runs one non-prod restore; paste evidence into this table.
