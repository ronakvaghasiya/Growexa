# LOCAL_READINESS_REPORT

| Field | Value |
| --- | --- |
| Date | 2026-12-15 |
| Batch | **K** (local catalog wiring + native workflow/sim inbox + regional CSV fixture path) |
| Prior baseline | Batch J `0953b48` · **~55%** local verified · **~0%** prod |
| Rule | Local ≠ production. Do **not** deploy until owner approves. Do **not** commit/push without owner approval in chat. |

Companion: `docs/OWNER_LAUNCH_CHECKLIST.md`, `docs/PRODUCTION_READINESS_AUDIT.md`, `docs/PRODUCT_GAP_AUDIT.md`.

---

## Verdict

| Scope | Status |
| --- | --- |
| Local implementable catalog/automation gaps | **Materially advanced** (Batch K) |
| Local verified % (honest) | **~62%** (~174/280) — up from ~55% |
| Local code-complete incl. gated shells | **~72%** |
| Live integration verified | Still **~0%** for Meta/Razorpay/marketplace commercial live |
| Production verified | **~0%** |
| Ready for owner **commit** approval? | **Yes** — local Batch K is coherent, tests/typecheck/builds green for touched surface; uncommitted |
| Ready to **deploy**? | **No** — staging/prod/secrets/approvals still blocked |

₹1–5L/mo remains a pursuit target — not guaranteed income. Revenue ledger still ₹0.

---

## What Batch K completed locally

1. **Marketplace / campaigns / regional reads** — replaced empty-array dashboard wiring with Supabase repos (`lib/*/repo.ts`); discovery supports search/filter/sort/pagination.
2. **Local catalog writes** — `localCatalogWrites=true` unlocks profile upsert + campaign **draft** create without flipping commercial `marketplaceLive` / `campaignsLive` / `regionalMediaLive`. Settlements / Meta / Razorpay stay fail-closed.
3. **Categories + fixtures** — migration seeds `marketplace_categories`; `pnpm seed:catalog-fixtures` labels local-dev rows (not customers).
4. **Regional CSV import** — admin `/admin/media/import` + parser/commit; E2E fixture `e2e/fixtures/regional-media-gujarat-sample.csv`; requires `GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE=true` (or IMPORT_LIVE). Owner must supply authorized production CSV (SCRUM-227).
5. **Native workflow builder** — drag-and-drop canvas at `/app/automation/builder` → `workflow_*` tables; simulation only (`liveSendBlocked`).
6. **Simulated unified inbox** — `/app/automation/inbox` on `sim_*` tables; every message labeled Simulated; Meta live send never invoked.
7. **n8n OEM** — remains Unavailable (B-N8N-1); separate from native builder.

---

## Role E2E journeys (local)

| Journey | Status |
| --- | --- |
| Agency CRM / clients / team / approvals | Prior batches — still `locally_verified` |
| Brand discover creators (reads + filters) | Schema-backed; honest empty or fixture rows |
| Brand campaign list + draft create | Schema-backed drafts via `localCatalogWrites` |
| Creator profile persistence | API persist when catalog writes on |
| Admin regional CSV fixture import | Implemented; needs IMPORT_FIXTURE env + org UUID |
| Automation native builder + sim inbox | Implemented; simulation only |
| Billing / Razorpay charge | Still BLOCKED without keys |
| Meta IG/WA live send | Still BLOCKED / Unavailable |

---

## Builds / tests matrix (this run)

| Check | Result |
| --- | --- |
| Migration `20261215220000_local_catalog_workflows.sql` | Applied local |
| `pnpm --filter @growexa/dashboard test` | **174 pass** |
| `pnpm --filter @growexa/adoption test` | **14 pass** |
| Dashboard + admin `typecheck` | Pass |
| Website `build` | Pass |
| Dashboard `build` | Pass |
| Admin `build` | Pass (sequential after dashboard) |
| Staging smoke | BLOCKED (no URL) |
| Razorpay sandbox smoke | BLOCKED (no keys) |

---

## External blockers (exact)

1. Founder brand lock (Volt Lattice vs Harbor Forge)
2. Owner visual homepage approval
3. Meta App Review — live IG/WA send
4. Razorpay test/live keys + price lock + `billingLive`
5. Commercial `marketplaceLive` / `campaignsLive` / `regionalMediaLive` founder+compliance
6. Authorized Gujarat production CSV (SCRUM-227) — fixture ≠ production
7. Cloud Supabase `db push`, DNS/SSL, staging/prod secrets
8. Google OAuth cloud, SMTP, optional OPENAI/GA4
9. B-N8N-1, B-GST-1, B-IP-1, B-BACKUP-1 cloud
10. Paid pilots — revenue ₹0

---

## Demo how-to (no secrets)

```bash
# Supabase local (Docker)
sg docker -c 'npx supabase start'   # or: npx supabase start

# Seed operator + empty tenant (gitignored supabase/.env.seed)
pnpm seed:local

# Optional labeled catalog fixtures
pnpm seed:catalog-fixtures

# Apps (after sequential builds; do not race build+start)
pnpm --filter @growexa/website start    # :3000
pnpm --filter @growexa/dashboard start  # :3001
pnpm --filter @growexa/admin start      # :3002

# Fixture import gate (admin)
# export GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE=true
```

Studio: http://127.0.0.1:54323 · API http://127.0.0.1:54321

Key routes: `/app/brand/creators`, `/app/brand/campaigns`, `/app/automation/builder`, `/app/automation/inbox`, `/admin/media/import`.

---

## Commit gate

**Do not commit, push, or deploy** until the owner explicitly approves in this chat.

Suggested commit summary when approved: *Ship Batch K local catalog wiring, native workflow builder, simulated inbox, regional CSV fixture path.*
