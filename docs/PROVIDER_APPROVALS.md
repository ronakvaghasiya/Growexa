# Provider approvals (fail-closed)

Honest activation checklist for live Meta, Razorpay, and marketplace-class modules.  
**No invented approvals. Silence ≠ approval. Product UI never shows SCRUM/Jira IDs.**

Related: `META_APP_SETUP.md`, `META_REVIEW_EVIDENCE.md`, `WHATSAPP_SETUP.md`, `GST_COMPLIANCE.md`, `MARKETPLACE.md`, `CAMPAIGNS.md`, `REGIONAL_MEDIA.md`.

## Rule

Live sends, live charges, discovery, bookings, and settlements stay **off** until **both**:

1. Credentials exist in env (never committed), and  
2. Explicit founder **and** provider approval is recorded (env flags + evidence docs).

Code flags (`FEATURE_FLAGS` / `ADMIN_FEATURE_FLAGS`) and env gates default fail-closed. Flipping them without evidence is a process violation, not a product claim.

## Status legend (operator UI)

| Status | Meaning |
| --- | --- |
| **Not live** | Flag/credentials missing — module unavailable |
| **Pending approval** | Partial config or review not approved |
| **Live** | All gates clear — only after founder + provider evidence |

## Meta — Instagram messaging

| Gate | Expected | Current |
| --- | --- | --- |
| `META_APP_ID` + `META_APP_SECRET` | Set in server env | Pending until provisioned |
| Webhook verify + token encryption | `META_WEBHOOK_VERIFY_TOKEN`, `IG_TOKEN_ENCRYPTION_KEY` | Pending |
| `META_APP_REVIEW_STATUS` | `approved` only after App Review evidence | **pending** (default) |
| Live outbound send | `evaluateMetaGates().liveSendAllowed` | **Blocked** |

Evidence: `docs/META_REVIEW_EVIDENCE.md`. Setup: `docs/META_APP_SETUP.md`.

## Meta — WhatsApp Cloud API

| Gate | Expected | Current |
| --- | --- | --- |
| Meta app configured | Same Meta app credentials | Pending |
| WABA | `WA_PHONE_NUMBER_ID`, `WA_BUSINESS_ACCOUNT_ID`, token path | Pending |
| Encryption | `WA_TOKEN_ENCRYPTION_KEY` or shared IG key | Pending |
| App Review | `META_APP_REVIEW_STATUS=approved` | **pending** |
| Live outbound send | `evaluateWhatsAppGates().liveSendAllowed` | **Blocked** |

Setup: `docs/WHATSAPP_SETUP.md`.

## Razorpay — billing / charges

| Gate | Expected | Current |
| --- | --- | --- |
| Keys | `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` | Pending |
| Webhook secret | `RAZORPAY_WEBHOOK_SECRET` | Pending |
| Price lock | `GROWEXA_PRICES_APPROVED` | **not approved** |
| Live payments | `GROWEXA_PAYMENTS_LIVE` / `BILLING_LIVE` + `RAZORPAY_MODE=live` | **off** |
| Live charges | `evaluateBillingGates().liveChargesAllowed` | **Blocked** |

Sandbox checkout may run with test keys only; never claim live money movement.

### Razorpay sandbox / test readiness checklist (Batch 7)

Do **not** invent keys or flip `billingLive` / `GROWEXA_PAYMENTS_LIVE` / `RAZORPAY_MODE=live`.

| Step | Owner | Status |
| --- | --- | --- |
| Create Razorpay **test** mode key pair (dashboard → API Keys → Test) | Founder / ops | Pending |
| Set `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in staging secrets only | Ops | Pending |
| Set `RAZORPAY_WEBHOOK_SECRET` + webhook URL to staging `/api/billing/webhooks` (or equivalent) | Ops | Pending |
| Keep `RAZORPAY_MODE=sandbox` (default when not `live`) | Ops | Required |
| Founder + CA price lock → `GROWEXA_PRICES_APPROVED` | Founder + CA | **Blocked** |
| Confirm UI: `/app/settings/subscription` shows **Not live**; Manage billing disabled | QA | Fail-closed code path |
| Confirm admin `/admin/billing` + `/admin/pricing` draft / Unavailable without live gates | QA | Fail-closed code path |
| Optional: sandbox checkout smoke **after** test keys exist — record evidence date here | QA | **Blocked** Batch C (2026-12-15) — `pnpm smoke:razorpay-sandbox` exit **2**; no `RAZORPAY_KEY_*` in env; see `scripts/smoke-razorpay-sandbox.mjs` |
| Live mode (`RAZORPAY_MODE=live` + payments flags) | Founder + provider | **Do not flip in Batch C** |

Operator surfaces: `/admin/settings`, `/app/settings/integrations`, `/app/settings/subscription`.

## Module live flags (code + env)

| Module | Code flag (dashboard / admin) | Env override (examples) | Default |
| --- | --- | --- | --- |
| Marketplace | `marketplaceLive` | `GROWEXA_MARKETPLACE_LIVE` | **off** |
| Campaigns | `campaignsLive` / `campaignModerationLive` | `GROWEXA_CAMPAIGNS_LIVE` | **off** |
| Regional media | `regionalMediaLive` | `GROWEXA_REGIONAL_MEDIA_LIVE` | **off** |
| Billing chrome | `billingLive` | `BILLING_LIVE` | **off** |
| OAuth connections | `oauthConnectionsLive` | — | **off** |

Sub-gates (applications, settlements, bookings, import) stay off until their dedicated env flags clear — see package/app `gates.ts` files.

## Operator surfaces

| Surface | Path |
| --- | --- |
| Admin checklist | `/admin/settings` → Provider approvals |
| Dashboard checklist | `/app/settings/integrations` |
| Meta connection UX | `/app/settings/connected-accounts` |
| Subscription / Razorpay | `/app/settings/subscription` |

## Founder flip procedure (do not shortcut)

1. Archive provider evidence (Meta review IDs, Razorpay live mode confirmation, GST/price lock notes).  
2. Set secrets in the target environment only.  
3. Set approval env flags (`META_APP_REVIEW_STATUS=approved`, `GROWEXA_PRICES_APPROVED`, etc.).  
4. Flip the matching code/DB feature flag with audited admin confirm + email reauth.  
5. Smoke-test fail paths still deny when any single gate is removed.  
6. Update this doc’s **Current** column with dated evidence links — never rewrite history as “always approved.”

## Staging CRM / agency push checklist (Batch 7)

Human-owned cloud steps — local Docker already verified in Batch 6.

| Step | Notes |
| --- | --- |
| `supabase link` to staging project | Human credentials |
| `supabase db push` through `20261202220000_agency_workspace_settings_write.sql` (and later) | Confirm RPC list matches local |
| `pnpm seed:local` equivalent for staging **or** create empty pilot orgs | No invented GMV |
| Smoke CRM: lead → pipeline → follow-up | Same as seeded E2E |
| Smoke agency: clients / team invite create-revoke / settings | Invite redeem works out-of-band without SMTP |
| Health + CSP probe on staging hosts | After DNS |

## Invite SMTP readiness note

| Item | Status |
| --- | --- |
| Agency invite **create/revoke/redeem** | Shipped locally (Batch 5/J) — redeem via one-time link |
| Invite **email send** | **Blocked** until cloud SMTP (or Resend) configured |
| Product copy | “Email delivery pending SMTP” — never claim sent |
| Operator action | Configure Supabase Auth SMTP or transactional provider; then send invite emails; do not fake delivery in UI |

## Paid pilot (Sprint 17 interim)

Pilot readiness does **not** require Meta/Razorpay live. Lead CRM + agency client paths run on seeded empty tenants (`pnpm seed:local`). Do not invent GMV, customers, or “approved” provider status for pilot decks.
