# Owner launch runbook — local → production

**Audience:** Founder / ops unblocking Growexa from local-verified scaffold to production.  
**Rule:** Code batches A–J cannot clear these gates. **100% final product requires owner secrets, approvals, and human evidence.** Do not flip live flags without written evidence. Never commit secrets.

| Field | Value |
| --- | --- |
| Date | 2026-12-15 (Batch J) |
| Local verified (honest) | **~55%** of ~280 task ACs |
| Production verified | **~0%** |
| Verdict | **NOT production-ready** |
| Companions | `PRODUCT_GAP_AUDIT.md`, `PRODUCTION_READINESS_AUDIT.md`, `RELEASE_VALIDATION.md`, `PROVIDER_APPROVALS.md`, `DEPLOYMENT.md`, `STAGING_SMOKE.md` |

---

## How to use

1. Work top → bottom. Each row is a **gate** — leave unchecked until evidence exists.
2. Record date + evidence path (PR comment, env screenshot redacted, CA letter) — never paste secrets into git.
3. After clearing a gate, re-run the linked smoke/validation and update `docs/RELEASE_VALIDATION.md`.
4. **Batch K+** only becomes useful after staging URL, Razorpay test keys, and/or OPENAI exist.

---

## 0. Capacity / diminishing returns (read first)

| Fact | Implication |
| --- | --- |
| Remaining **~45%+** of task ACs are `externally_blocked` | Staging, DNS, Meta, Razorpay, OPENAI, Gujarat data, B-* humans, pilots |
| Batches A–J shipped local honesty + schema reads | Further code-only batches have **diminishing returns** without owner secrets |
| Live module ACs (Meta send, charges, marketplace write, Gujarat import) | **Do not count** until gates below clear — no fake Done |

---

## 1. Cloud database — push Batches A–J migrations

Apply to **staging** Supabase first, then production after smoke.

| Gate | Migrations / notes | Owner action | Status |
| --- | --- | --- | --- |
| A | `20261215180000_support_and_notifications.sql` | `supabase link` + `db push` | ☐ blocked |
| B | Local DR only (`pnpm dr:local`) — cloud B-BACKUP-1 separate | Scratch project restore | ☐ blocked |
| C | `20261215190000_admin_verification_moderation.sql` | `db push` | ☐ blocked |
| D | `20261215200000_cms_coupons_expenses.sql` | `db push` | ☐ blocked |
| E–H | P&L/tax/credits/billing/commissions — schema already in tree; confirm remote list | `migration list` remote == local | ☐ blocked |
| I | Settlement notes `20261215210000_settlement_notes.sql` + marketplace/campaigns/regional tables from earlier | Confirm applied | ☐ blocked |
| J | No new migration — honesty/docs only | — | n/a |
| Adoption | `20261215170000_product_adoption.sql` | Confirm applied | ☐ blocked |
| Agency write path | `20261202160000`…`20261202220000` | Confirm applied | ☐ blocked |

```bash
# Human only — linked project
npx supabase migration list
npx supabase db push
```

---

## 2. Secrets & env (never commit)

| Secret / flag | Where | Needed for | Status |
| --- | --- | --- | --- |
| Staging host URL | `SMOKE_STAGING_URL` / `STAGING_URL` | `pnpm smoke:staging` exit 0 | ☐ |
| GitHub Environment `staging` | host secrets | Deploy website/dashboard/admin | ☐ |
| GitHub Environment `production` | host secrets + approval | `PRODUCTION_DEPLOY_ENABLED` | ☐ |
| Supabase cloud URL + keys | staging/prod apps | Auth, RLS, APIs | ☐ |
| Google OAuth client + redirect URIs | Supabase Auth | SCRUM-66 cloud | ☐ |
| Cloud SMTP / Resend | dashboard | Invite email | ☐ |
| `OPENAI_API_KEY` | dashboard | AI Studio live generate | ☐ |
| `N8N_LEAD_WEBHOOK_URL` + `SECRET` | dashboard | Outbound lead hooks only | ☐ |
| Meta app id/secret, webhook verify, token encryption | dashboard | IG/WA scaffolding → live | ☐ |
| `META_APP_REVIEW_STATUS=approved` | env **after** App Review evidence | Live send | ☐ |
| WABA phone / business ids | dashboard | WhatsApp live | ☐ |
| `RAZORPAY_KEY_ID` / `SECRET` (test) | staging | `pnpm smoke:razorpay-sandbox` | ☐ |
| `RAZORPAY_WEBHOOK_SECRET` | staging | Webhook verify | ☐ |
| `GROWEXA_PRICES_APPROVED` | after founder+CA lock | Price honesty → checkout path | ☐ |
| GA4 / Meta insights | optional | Analytics modules | ☐ |

Fail-closed today (Batch J re-check 2026-12-15):

| Check | Result |
| --- | --- |
| `pnpm smoke:staging` | Exit **2 BLOCKED** — no URL |
| `pnpm smoke:razorpay-sandbox` | Exit **2 BLOCKED** — keys ABSENT |
| `OPENAI_API_KEY` | **ABSENT** |

---

## 3. DNS / SSL / deploy

| Gate | Doc | Status |
| --- | --- | --- |
| Domain ownership + DNS | `docs/DOMAINS.md` | ☐ |
| TLS at host | `docs/DOMAINS.md` | ☐ |
| Staging deploy (`STAGING_DEPLOY_ENABLED`) | `docs/DEPLOYMENT.md`, `STAGING_SMOKE.md` | ☐ |
| Production deploy Environment approval | `docs/DEPLOYMENT.md` | ☐ |
| Prod smoke `E2E_WEBSITE_URL=… pnpm test:smoke` | SCRUM-288 | ☐ |

---

## 4. Provider approvals (fail-closed — do not flip)

See `docs/PROVIDER_APPROVALS.md`.

| Module | Flags stay **off** until | Status |
| --- | --- | --- |
| Instagram messaging | Meta App Review + creds | ☐ |
| WhatsApp Cloud API | App Review + WABA | ☐ |
| Razorpay live charges | Test smoke → price lock → live keys | ☐ |
| Marketplace writes | Founder + compliance | ☐ |
| Campaigns create/settle | Founder + compliance | ☐ |
| Regional media import | Authorized dataset (SCRUM-227 Gujarat) | ☐ |
| `billingLive` / `financeLive` / `paymentsProvider` | Explicit founder evidence | ☐ |

---

## 5. Brand & price lock

| Gate | Doc | Status |
| --- | --- | --- |
| Founder brand lock (Volt Lattice default; Harbor Forge = kill-switch) | `docs/BRAND_IDENTITY.md`, marketing brand docs | ☐ silence ≠ approval |
| Domain / trademark | `docs/marketing/DOMAIN_TRADEMARK.md` | ☐ |
| List price lock → `GROWEXA_PRICES_APPROVED` | Pricing + CA | ☐ |
| Homepage / commercial visual sign-off | `docs/assets/*` screenshots | ☐ |

---

## 6. Human compliance gates (B-*)

| ID | Topic | Doc | Status |
| --- | --- | --- | --- |
| B-BACKUP-1 | Cloud scratch restore (beyond local `pnpm dr:local`) | `DISASTER_RECOVERY.md`, `BACKUP_RECOVERY.md` | ☐ |
| B-GST-1 | GST / marketplace tax filings | `GST_COMPLIANCE.md` | ☐ |
| B-IP-1 | Employer IP assignment | `EMPLOYER_IP.md` | ☐ |
| B-N8N-1 | n8n commercial / OEM (visual builder stays Unavailable) | `N8N_SANDBOX.md`, `COMPLIANCE.md` | ☐ |

---

## 7. Pilots & revenue (SCRUM-299…304)

| Gate | Rule | Status |
| --- | --- | --- |
| Real pilot tenants | No invented customers | ☐ |
| Collected revenue ledger | Still **₹0** until real payments | ☐ |
| ₹1–5L/mo model | Pursuit target — **not** a guarantee | n/a |

---

## 8. After each owner unlock — re-validate

```bash
# Staging smoke (expect exit 0 only with real URL)
pnpm smoke:staging

# Razorpay sandbox (test keys only; keep billingLive=false)
pnpm smoke:razorpay-sandbox

# Local mirror (Docker Supabase)
pnpm seed:local
E2E_SUPABASE_READY=1 pnpm exec playwright test \
  crm-seeded agency-clients-seeded agency-team-invites-seeded \
  agency-approvals-seeded agency-tasks-seeded agency-reports-seeded \
  agency-branding-seeded agency-settings-seeded billing automation \
  support-seeded adoption-seeded \
  --project=dashboard-chromium --workers=1
pnpm --filter @growexa/website build
pnpm --filter @growexa/dashboard build
pnpm --filter @growexa/admin build
```

Update `docs/RELEASE_VALIDATION.md` with date + exit codes. Do **not** mark SCRUM-285/288/191 Done without evidence.

---

## 9. Explicit non-actions for engineering

- No inventing staging hosts, Razorpay keys, Meta approvals, Gujarat directory rows, or pilot GMV
- No `billingLive` / `marketplaceLive` / `campaignsLive` / `regionalMediaLive` / Meta live-send flips without founder+provider evidence
- No false Jira Done on externally blocked tickets
- Prefer owner-unblocking Batch K+ over more honesty-only code batches

---

## Sources

- Batches A–J commits through Batch J (post–`9b1c33a`)
- `docs/PRODUCT_GAP_AUDIT.md`, `PRODUCTION_READINESS_AUDIT.md`, `PROJECT_STATE.md`
- SCRUM-32 / SCRUM-56 release-gate text (Jira)
