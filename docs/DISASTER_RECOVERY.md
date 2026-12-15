# Disaster Recovery (SCRUM-266)

| Field | Value |
| --- | --- |
| Updated | 2026-12-15 (Batch B) |
| Companion | `docs/BACKUP_RECOVERY.md`, `docs/PRODUCTION_READINESS_AUDIT.md` |
| Rule | Local drill ≠ production DR readiness. Never commit dump files. |

## Objectives (provisional)

| Objective | Target | Local evidence | Cloud / prod |
| --- | --- | --- | --- |
| RPO (database) | ≤ 24h | N/A (dev DB) | Pending paid Supabase PITR / daily backups |
| RTO (database) | ≤ 4h non-prod restore | Local schema restore drill **pass** (Batch B) | Pending B-BACKUP-1 on scratch cloud project |
| Secrets | Recoverable from secret store | Process only — not from Git | Owner secret manager |

## Local dump → restore dry-run

Script: `scripts/dr-local-dump-restore.mjs` · npm: `pnpm dr:local`

What it does:

1. Asserts DB host is localhost only.
2. Schema-only dump of `public` + `auth` via `supabase db dump` (no `COPY`/`INSERT` row data).
3. Creates scratch DB `growexa_dr_restore_scratch`, restores dump, verifies table counts + RLS flags + key tables (`organizations`, `profiles`, `support_tickets`, `app_notifications`).
4. Drops scratch DB; deletes dump unless `GROWEXA_DR_KEEP_DUMP=1`.
5. Writes redacted evidence to **gitignored** `.local/dr-dumps/LAST_DRILL.json` (sha256 + counts only).

```bash
# Local Supabase must be running (sg docker if needed)
sg docker -c 'npx supabase status'   # or: npx supabase status
pnpm dr:local
# optional retain dump for inspection (still gitignored):
GROWEXA_DR_KEEP_DUMP=1 pnpm dr:local
```

### Batch B drill evidence (2026-12-15)

| Field | Value |
| --- | --- |
| Operator | Agent Batch B |
| Result | **pass** |
| Duration | ~5.4s |
| Source / restored public tables | 113 / 113 |
| RLS-enabled tables after restore | 113 |
| Sample tables | `organizations`, `profiles`, `leads`, `support_tickets`, `app_notifications` |
| Dump sha256 (schema-only) | recorded in gitignored `.local/dr-dumps/LAST_DRILL.json` |
| Dump committed? | **No** — `.local/` gitignored |
| Tenant isolation | Schema restore preserves RLS flags; runtime RLS remains `tests/integration` |
| Cloud PITR / prod | **Not run** — B-BACKUP-1 still owner-gated |

## Cloud / production (still blocked)

1. Provision scratch Supabase project (not production).
2. Restore platform backup or `db dump` from staging into scratch.
3. Smoke: auth login, one tenant CRM read, cross-tenant deny.
4. Record date / operator / RPO/RTO in `docs/BACKUP_RECOVERY.md` drill table.
5. Only then claim production recovery readiness.

## Limitations (honest)

- Local schema drill does **not** prove auth user row recovery, storage objects, or hosted PITR.
- In-process rate-limit state is ephemeral.
- Website `.data/enquiries.json` is dev-only — not a production store of record.
- Do **not** declare production-ready DR until cloud scratch restore is evidenced.

## Secrets / PII hygiene

- Never commit `.local/dr-dumps/*`, `*.sql.dump`, or raw `pg_dump` outputs.
- Script refuses non-localhost hosts and refuses dumps that contain `COPY`/`INSERT` data statements.
- Passwords are never printed.
