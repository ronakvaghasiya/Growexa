# INTEGRATION_VERIFICATION (Batch 6)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Scope | FE ↔ BE ↔ DB honesty for shipped modules; provider fail-closed audit |
| HEAD baseline | `6fb34e8` (Batch 5) + Batch 6 verification fixes |
| Local stack | Docker Supabase healthy · apps on `:3000`/`:3001`/`:3002` |
| Rule | Pass ≠ production-ready. No Meta/Razorpay/marketplace/campaign live flips. |

---

## Legend

| Result | Meaning |
| --- | --- |
| **pass** | Exercised locally with evidence |
| **fail** | Broken then fixed in this batch (see Fixes) |
| **blocked** | External credential / approval / infra |
| **n/a** | Intentionally gated / out of scope |

---

## 1. Database / migrations

| Check | Result | Evidence |
| --- | --- | --- |
| `supabase db reset` applies all migrations incl. `20261202220000_agency_workspace_settings_write.sql` | **pass** | Local reset log; `agency_upsert_workspace_settings` + `agency_workspace_settings` present |
| Migration list local == remote (Docker) through `20261202220000` | **pass** | `npx supabase migration list` |
| `pnpm seed:local` operator + empty agency tenant | **pass** | Seed log (no invented GMV) |
| Cloud `db push` / linked project | **blocked** | Human Supabase link |

---

## 2. Seeded FE↔BE↔DB E2E (dashboard)

Command (after rebuild + seed; shared-tenant safe with `--workers=1`):

```bash
E2E_SUPABASE_READY=1 pnpm exec playwright test \
  crm-seeded agency-clients-seeded agency-team-invites-seeded \
  agency-approvals-seeded agency-tasks-seeded agency-reports-seeded \
  agency-branding-seeded agency-settings-seeded billing automation \
  --project=dashboard-chromium --workers=1
```

| Suite | Result | Notes |
| --- | --- | --- |
| `crm-seeded` — create lead → pipeline → follow-up | **pass** | |
| `agency-clients-seeded` — create → revoke (+ quota cleanup) | **pass** | Starter limit = 3; E2E now revokes leftovers first |
| `agency-team-invites-seeded` — create → revoke | **pass** | No fake SMTP success |
| `agency-approvals-seeded` — create → approve | **pass** | |
| `agency-tasks-seeded` — create → start → complete | **pass** | |
| `agency-reports-seeded` — draft → publish → archive | **pass** | Empty metrics honest |
| `agency-branding-seeded` — save → reload | **pass** | |
| `agency-settings-seeded` — save → reload + invalid TZ API | **pass** | Required fresh dashboard build post–Batch 5 |
| `billing` — no live charges / auth gate | **pass** | |
| `automation` — CRM routes gated without live providers | **pass** | |
| Unauthenticated agency API writes | **pass** | 401/403/503 across clients/invites/approvals/tasks/reports/branding/settings |

**Totals:** 18/18 dashboard seeded+gate specs passed (~26s, workers=1).

---

## 3. Provider / module gates (fail-closed honesty)

| Path | Flag / gate | UI honesty | Live action | Unit evidence | Result |
| --- | --- | --- | --- | --- | --- |
| Meta Instagram send | `instagramAutomationLive` + Meta gates | Connected accounts: Not connected / Not live | Blocked without creds + App Review | `instagram/gates.test.ts` | **pass** |
| Meta WhatsApp send | `whatsappAutomationLive` + WA gates | Same pattern | Blocked without WABA + review | `whatsapp/gates.test.ts` | **pass** |
| Razorpay charges | `billingLive=false` + `liveChargesAllowed` | Subscription: Not live | Blocked | `@growexa/billing` `gates.test.ts` | **pass** |
| Marketplace discovery/settlements | `marketplaceLive=false` | Unavailable / gated panels | Blocked | `marketplace.test.ts` | **pass** |
| Regional media | `regionalMediaLive=false` | Unavailable | Blocked | Gate + pages | **pass** |
| Campaigns | `campaignsLive=false` | Unavailable | Blocked | Gate + pages | **pass** |
| AI Studio generate | `aiStudioLive=true` + OpenAI | “provider not configured” without key | No fake generations | `studio/generators.test.ts` | **pass** |
| CRM follow-up email | Resend | Unavailable until configured | `email_gated` | Lead detail copy | **pass** |
| Agency invite email | SMTP | “Email delivery pending SMTP”; OOB redeem flash | No fake sent | Team page + invites E2E | **pass** |
| Agency client quota | starter `clients_limit=3` | Error banner on limit | Create denied at limit | E2E hit then cleanup | **pass** |
| Google OAuth | stub | Honest pending | No fake connect | Auth stub | **pass** / **blocked** live |
| Analytics email / GA4 / Meta insights | credentials | Fail-closed | Blocked | `@growexa/analytics` providers tests | **pass** |
| Provider checklist UI | `/app/settings/integrations`, `/admin/settings` | Live / Pending / Not live | Read-only | `provider-approvals.ts` | **pass** |

**No lie states found** that claimed send/charge/discovery success without providers. Quota denial surfaces an honest error (not silent success).

---

## 4. Local health + CSP probe

| Check | Result | Evidence |
| --- | --- | --- |
| `GET :3000/api/health` | **pass** | `ok` · website · supabase skip |
| `GET :3001/api/health` | **pass** | `ok` · dashboard · supabase pass |
| `GET :3002/api/health` | **pass** | `ok` · admin · supabase pass |
| Website CSP nonce + `strict-dynamic` | **pass** | Local `Content-Security-Policy` header |
| Dashboard CSP nonce + frame-ancestors none | **pass** | Login response headers |
| Admin CSP nonce | **pass** | Login response headers |
| Style nonce (still `unsafe-inline` styles) | **n/a** | Known residual from Batch O |
| Production CSP after deploy | **blocked** | Needs hosted domain |

---

## 5. Website smoke (local)

| Check | Result |
| --- | --- |
| Public routes `@smoke` (desktop + mobile) | **pass** 24/24 |
| Contact validation without live submit | **pass** |
| robots/sitemap + secret-free health | **pass** |

---

## Fixes landed in Batch 6

1. **Stale dashboard build** — Batch 5 settings form missing from `.next`; rebuilt so agency settings E2E hits real FE↔RPC path.
2. **`agency-clients-seeded` isolation** — starter quota (3) filled by parallel agency suites sharing one seed tenant; E2E now revokes leftovers before create; dropped brittle “empty list” assertion after revoke.
3. **Docs** — this matrix + gap-audit / project-state Batch 6 notes.

No provider live flags flipped. No invented Gujarat import / approvals.

---

## Remaining blockers (carry to Batch 8+)

1. Founder brand lock + owner visual approval  
2. Meta App Review + credentials (IG/WA live send)  
3. Razorpay **test keys** + founder `GROWEXA_PRICES_APPROVED` — then sandbox smoke; live flags still off  
4. Marketplace / regional / campaigns live flags (founder + compliance)  
5. Cloud Supabase push, DNS/SSL, staging/prod secrets  
6. Cloud SMTP (invite email) · optional OPENAI / Resend / GA4 / n8n  
7. Authorized Gujarat media directory source  
8. Human reviews: B-GST-1, B-N8N-1, B-IP-1, B-BACKUP-1  
9. Paid pilots / revenue ledger still ₹0  

---

## Batch 7 — commercial readiness (shipped scaffold)

Do **not** flip marketplace/campaigns/`billingLive`. Delivered:

1. Funnel event schema + hooks: `auth.signup`, `onboarding.completed`, `billing.subscription_intent`  
2. Admin `/admin/commercial` — ₹0-honest metrics; Unavailable where ledger missing  
3. Pricing page **Draft — prices not approved** labeling; homepage still no list prices  
4. Razorpay sandbox checklist + staging CRM/agency + SMTP notes in `PROVIDER_APPROVALS.md`  
5. Evidence notes: `docs/assets/commercial-batch-7/`

### Commercial checklist evidence

| Check | Result |
| --- | --- |
| Analytics funnel event names in `@growexa/analytics` | **pass** (unit) |
| Commercial metrics builder zeros / Unavailable | **pass** (unit) |
| Admin commercial nav unlocked without `financeLive` | **pass** (nav unit) |
| Public pricing draft badge when `publicPricesApproved=false` | **pass** (content) |
| Razorpay live flags still false | **pass** (no flip) |
| Sandbox keys / staging `db push` / SMTP send | **blocked** (owner) |

## Batch 8 — local release validation

Full matrix: **`docs/RELEASE_VALIDATION.md`** (2026-12-02, baseline `35239af`).

| Check | Result |
| --- | --- |
| Local db reset + seed + sequential prod builds | **pass** |
| Dashboard seeded E2E 18/18 (`workers=1`) | **pass** |
| Website smoke/a11y desktop+mobile | **pass** |
| Admin unit 25/25 + ephemeral AAL2 smoke | **pass** |
| CSP nonce on local `next start` | **pass** |
| Razorpay sandbox smoke | **blocked** (no test keys) |
| Staging URL smoke / cloud `db push` | **blocked** |
| Release-blocking code fixes | **none** |

Still no Meta/marketplace/campaign/`billingLive` flips. Pass ≠ production-ready.

---

## Sources

- Local Docker Supabase + Playwright dashboard seeded suite (2026-12-02)  
- Unit: dashboard IG/WA/marketplace/agency/studio gates; `@growexa/billing` / `@growexa/analytics`  
- `docs/PRODUCT_GAP_AUDIT.md`, `docs/PROVIDER_APPROVALS.md`, `docs/PROJECT_STATE.md`, `docs/RELEASE_VALIDATION.md`
