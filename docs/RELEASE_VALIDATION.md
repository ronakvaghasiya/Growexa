# RELEASE_VALIDATION (Batch 8)

| Field | Value |
| --- | --- |
| Date (UTC) | 2026-12-02T11:10Z |
| Scope | Local end-to-end release validation after Batch 7 |
| Baseline HEAD | `35239af` (Batch 7) |
| Local stack | Docker Supabase healthy · `next start` on `:3000`/`:3001`/`:3002` |
| Rule | Pass ≠ production-ready. No Meta/Razorpay/marketplace/campaign live flips. No invented revenue. Owner visual/brand approval still open. |

---

## Legend

| Result | Meaning |
| --- | --- |
| **pass** | Exercised locally with evidence |
| **fail** | Broken (none in this batch) |
| **blocked** | Missing credential / approval / infra |
| **n/a** | Intentionally gated / out of scope |

---

## Summary counts

| Bucket | Count |
| --- | --- |
| **pass** (checks / suites below) | **16** |
| **fail** | **0** |
| **blocked** | **4** (Razorpay sandbox · staging smoke · cloud `db push` · lasting AAL2 authenticator) |
| Release-blocking code fixes | **0** (none required) |

Playwright totals exercised this run:

| Suite | Result |
| --- | --- |
| Dashboard seeded + gates (`--workers=1`) | **18/18 pass** (~30s) |
| Website `@smoke` desktop + mobile | **26/26 pass** (~18s) |
| Website + a11y desktop + mobile | **30/30 pass** (~22s) |
| Admin Chromium | **3/3 pass** (live MFA finance controls remain skip-gated) |

---

## 1. Database / seed

| Check | Result | Evidence |
| --- | --- | --- |
| `sg docker -c 'npx supabase db reset --yes'` through `20261202220000` | **pass** | Reset log; all local==remote migrations |
| `pnpm seed:local` | **pass** | operator + empty agency tenant; no invented GMV |
| Cloud / staging `db push` | **blocked** | No linked project; human Supabase |

Commands:

```bash
sg docker -c 'npx supabase db reset --yes'
pnpm seed:local
sg docker -c 'npx supabase migration list'
```

---

## 2. Production builds

Sequential (avoids `.next` races):

```bash
pnpm --filter @growexa/website build
pnpm --filter @growexa/dashboard build
pnpm --filter @growexa/admin build
```

| App | Result |
| --- | --- |
| `@growexa/website` | **pass** |
| `@growexa/dashboard` | **pass** |
| `@growexa/admin` | **pass** |

Servers: `pnpm --filter @growexa/{website,dashboard,admin} start` → health `ok` on 3000/3001/3002.

---

## 3. Dashboard seeded E2E

```bash
E2E_SUPABASE_READY=1 pnpm exec playwright test \
  crm-seeded agency-clients-seeded agency-team-invites-seeded \
  agency-approvals-seeded agency-tasks-seeded agency-reports-seeded \
  agency-branding-seeded agency-settings-seeded billing automation \
  --project=dashboard-chromium --workers=1
```

| Suite | Result |
| --- | --- |
| CRM / agency write paths + unauth fail-closed | **pass** |
| Billing harness (no live charges) | **pass** |
| Automation gated without live providers | **pass** |

**18/18 pass.**

---

## 4. Website smoke + a11y

```bash
pnpm exec playwright test --grep @smoke --project=website-chromium --project=mobile-chromium
pnpm exec playwright test website a11y --project=website-chromium --project=mobile-chromium
pnpm --filter @growexa/website test   # public-site audit + analytics unit
```

| Check | Result |
| --- | --- |
| `@smoke` desktop + mobile | **pass** 26/26 |
| website + a11y desktop + mobile | **pass** 30/30 |
| Public-site audit | **pass** 14 checks |
| Staging `SMOKE_BASE_URL` smoke | **blocked** | unset — refuse invent host |

---

## 5. Admin unit / E2E / optional AAL2

```bash
pnpm --filter @growexa/admin test
E2E_SUPABASE_READY=1 pnpm exec playwright test admin --project=admin-chromium --workers=1
node ./scripts/screenshot-admin-aal2.mjs   # ephemeral enroll → shots → unenroll
```

| Check | Result |
| --- | --- |
| Admin unit | **pass** 25/25 |
| Admin Playwright (health / unauth challenge / MFA skip gate) | **pass** 3/3 |
| Ephemeral AAL2 screenshot smoke | **pass** | shots under `docs/assets/batch-g/`; factors unenrolled |
| Lasting operator authenticator | **blocked** | human TOTP still required |

---

## 6. CSP nonce (`next start`)

Probed response headers (nonce values redacted in logs):

| App | URL | nonce | `strict-dynamic` | script `unsafe-inline` | `unsafe-eval` |
| --- | --- | --- | --- | --- | --- |
| Website | `/` | **pass** | **pass** | absent | absent |
| Dashboard | `/login` | **pass** | **pass** | absent | absent |
| Admin | `/login` | **pass** | **pass** | absent | absent |

Style-src still allows `unsafe-inline` (**n/a** residual). Production domain CSP probe **blocked** (no hosted domain).

---

## 7. Razorpay sandbox

| Check | Result | Evidence |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in local env | **blocked** | absent from `apps/dashboard/.env.local` + process env |
| Sandbox checkout smoke | **blocked** | not run — no test keys (honest; no fake success) |
| `billingLive` / live charge flags | **pass** (still false) | unit + code flags unchanged |

Billing/flags unit re-check: dashboard billing gates fail-closed (**3/3 pass**).

---

## 8. Provider live flags (unchanged)

| Flag | Code default | Batch 8 action |
| --- | --- | --- |
| `billingLive` | false | none |
| `marketplaceLive` | false | none |
| `campaignsLive` | false | none |
| Meta send (IG/WA) | scaffolding on; credentials/review still gate live send | none |

---

## Fixes

None — no release-blocking defects found this run.

---

## Residual blockers (owner)

1. Owner visual / brand approval (Volt Lattice vs Harbor Forge kill-switch)
2. Razorpay **test** keys + founder `GROWEXA_PRICES_APPROVED` → then sandbox smoke; keep live flags off
3. Cloud Supabase `link`/`db push`, staging/prod secrets, DNS/SSL
4. Cloud SMTP for invite email; optional OPENAI / Resend / GA4 / n8n
5. Meta App Review + credentials before any live messaging claims
6. Marketplace / regional / campaigns live flips only with founder + compliance evidence
7. Lasting admin AAL2 authenticator (ephemeral smoke only this batch)
8. Human reviews: B-GST-1, B-N8N-1, B-IP-1, B-BACKUP-1
9. Paid pilots / revenue ledger still ₹0 collected

---

## What owner must do next

1. Review homepage + commercial batch screenshots; lock brand (or keep Harbor Forge kill-switch explicit)
2. Decide price lock → set `GROWEXA_PRICES_APPROVED`; add Razorpay **sandbox** keys to staging secrets only
3. Push migrations to staging Supabase; set hosted secrets/DNS; re-run this matrix against staging URLs
4. Enroll lasting admin MFA; configure SMTP for invites
5. Do **not** flip Meta/marketplace/campaign/`billingLive` without provider + founder evidence

---

## Sources

- Local Docker Supabase + Playwright (2026-12-02)
- `docs/INTEGRATION_VERIFICATION.md`, `docs/PROVIDER_APPROVALS.md`, `docs/PROJECT_STATE.md`
- HEAD baseline `35239af`

---

## Batch B addendum (2026-12-15) — CI / DR / release checklist

**NOT production-ready.** Prod verified remains ~0% until staging/prod smoke.

### CI quality paths (`.github/workflows/ci.yml`)

| Gate | Command / job | Notes |
| --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | pnpm 9.15 · Node 20 |
| Lint | `pnpm lint` | turbo |
| Typecheck | `pnpm typecheck` | turbo |
| Unit / package tests | `pnpm test` | turbo |
| Build | `pnpm build` | all workspace packages/apps |
| Website E2E | `e2e-website` job → Playwright `website-chromium` | after quality |
| Staging deploy | `deploy-staging` | fail-closed unless `STAGING_DEPLOY_ENABLED=true` + secrets |
| Production deploy | `deploy-production` | fail-closed + Environment approval |

Local mirrors (run before claiming a green local release):

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm --filter @growexa/website build
pnpm --filter @growexa/dashboard build
pnpm --filter @growexa/admin build
pnpm test:smoke          # or: pnpm --filter @growexa/e2e exec playwright test --grep @smoke …
E2E_SUPABASE_READY=1 pnpm test:e2e   # seeded suites need local Supabase
pnpm dr:local            # SCRUM-266 local schema dump→restore (see docs/DISASTER_RECOVERY.md)
```

### Release checklist (harden before staging claim)

| # | Check | Owner | Status |
| --- | --- | --- | --- |
| 1 | CI green on `main` (quality + website e2e) | Eng | Confirm on push |
| 2 | Local Batch 8 matrix still green after schema changes | Eng | Batch 8 baseline |
| 3 | Local DR `pnpm dr:local` pass; dumps **not** in git | Eng | **Batch B pass** |
| 4 | Cloud `db push` (adoption + support/notifications migrations) | Owner | blocked |
| 5 | Staging smoke `SMOKE_BASE_URL` / `pnpm test:smoke` | Owner | blocked |
| 6 | No Meta/Razorpay/marketplace/`billingLive` flips without evidence | Eng/Owner | enforced |
| 7 | B-BACKUP-1 cloud scratch restore | Owner | blocked |
| 8 | Founder brand + price lock | Owner | blocked |

### Batch B DR evidence summary

| Field | Value |
| --- | --- |
| Command | `pnpm dr:local` |
| Result | **pass** — 113 public tables restored; 113 RLS; sample tables incl. support/notifications |
| Evidence file | `.local/dr-dumps/LAST_DRILL.json` (gitignored) |
| Docs | `docs/DISASTER_RECOVERY.md`, `docs/BACKUP_RECOVERY.md` |

---

## Batch C addendum (2026-12-15) — staging/Razorpay fail-closed + admin queues

**NOT production-ready.** Local ~45%; prod ~0%.

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm smoke:staging` | **blocked** exit 2 | No staging URL; `docs/STAGING_SMOKE.md` |
| `pnpm smoke:razorpay-sandbox` | **blocked** exit 2 | Keys ABSENT; `PROVIDER_APPROVALS.md` |
| Migration `20261215190000_admin_verification_moderation.sql` | **pass** local apply | Admin verification + review moderation RPCs |
| `@growexa/admin` unit tests | **pass** 29/29 | Includes verification decision + nav honesty |
| `marketplaceLive` / `billingLive` / Meta | **unchanged off** | No provider flips |

```bash
pnpm smoke:staging              # expect exit 2 until SMOKE_STAGING_URL set
pnpm smoke:razorpay-sandbox     # expect exit 2 until RAZORPAY_KEY_* set
pnpm --filter @growexa/admin test
```

---

## Batch J addendum (2026-12-15) — owner runbook + automation honesty

**NOT production-ready.** Local verified **~55%**; production **~0%**. Further code batches have diminishing returns without owner secrets — see `docs/OWNER_LAUNCH_CHECKLIST.md`.

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm smoke:staging` | **blocked** exit 2 | No staging URL (re-check) |
| `pnpm smoke:razorpay-sandbox` | **blocked** exit 2 | `RAZORPAY_KEY_*` ABSENT |
| `OPENAI_API_KEY` | **blocked** | ABSENT — no Studio live polish |
| Unified IG+WA inbox + visual/n8n builder honesty | **pass** (gate ACs) | Unavailable panels on `/app/automation`; adoption catalog labels |
| `@growexa/adoption` unit | **pass** 14/14 | Includes templates Unavailable tests |
| Sequential website/dashboard/admin builds | **pass** | Batch J rebuild |
| Dashboard seeded E2E subset + automation | **pass** **20/20** (~40s) | Playwright `--workers=1` |
| Live flags Meta/Razorpay/marketplace/campaigns/`billingLive` | **unchanged off** | No flips |

```bash
pnpm smoke:staging
pnpm smoke:razorpay-sandbox
pnpm --filter @growexa/adoption test
pnpm --filter @growexa/{website,dashboard,admin} build
E2E_SUPABASE_READY=1 pnpm exec playwright test \
  crm-seeded agency-clients-seeded agency-team-invites-seeded \
  agency-approvals-seeded agency-tasks-seeded agency-reports-seeded \
  agency-branding-seeded agency-settings-seeded billing automation \
  support-seeded adoption-seeded \
  --project=dashboard-chromium --workers=1
```

Owner: clear gates in `docs/OWNER_LAUNCH_CHECKLIST.md` before claiming staging/prod or marking SCRUM-285/288/191 Done.
