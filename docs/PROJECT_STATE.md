# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Batch H (2026-12-15):** Commissions + payouts honesty — `commissionsReadLive` unlocks rules/snapshots reads; `payoutsReadLive` unlocks earnings/settlements + estimated settlement notes (`platform_settlement_notes`, migration `20261215210000`); never claims Razorpay paid-out; `marketplaceLive`/`paymentsProvider`/`billingLive` still off. Staging + Razorpay smokes exit 2 BLOCKED; OPENAI absent. Local verified **~53%**; production **~0%**. **NOT production-ready.**
- **Batch G (2026-12-15):** Billing catalog honesty — `billingCatalogLive` unlocks plans/pricing/subscription reads with draft vs `prices_approved` filters; `transactionsReadLive` unlocks payment-event reads; dashboard subscription intent stays non-live; payouts/`billingLive`/`paymentsProvider` still off.
- **Batch F (2026-12-15):** Admin AI credits (`aiCreditsLive`) — schema accounts/ledger + manual/estimated `ai_credit_grant` (not Razorpay); API usage (`apiUsageLive`); automation dispatch logs (`automationLogsLive`, n8n still off); refunds reads (`refundsReadLive`, provider execution still off).
- **Batch E (2026-12-15):** Schema-derived admin P&L (`pnlLive`) from paid `billing_invoices` (ex-GST) + `platform_expenses`; tax planning (`taxPlanningLive`) with period filters + CSV export; GST filings stay Unavailable (B-GST-1). Nav unlocked without `financeLive`/`billingLive`.
- **Batch D (2026-12-15):** CMS draft/publish + versions (`cms_documents`), coupon catalog + atomic redeem (`billing_coupons`), platform expense ledger (`platform_expenses`) — migration `20261215200000`; admin CRUD; public blog reads published-only via anon RLS when Supabase configured. Flags: `cmsLive` / `couponsLive` / `expensesLive` = true; `billingLive` / `financeLive` / marketplace still off.
- **Batch C (2026-12-15):** Staging + Razorpay sandbox smokes fail-closed; admin verification + review moderation writes (migration `20261215190000`); `supportTicketsLive=true`.
- **Batch B (2026-12-15):** Local DR dump→scratch restore (`pnpm dr:local`); CI/docs hardened. Cloud B-BACKUP-1 still open. No Meta/Razorpay/marketplace/`billingLive` flips.
- **Batch A (2026-12-15):** Real support tickets + in-app notifications — migration `20261215180000`; Help Centre + admin queue; `notificationsBackend=true`.
- **Final-product audits (2026-12-15):** Local verified ACs **~53%** (post–Batch H); production **~0%**. **NOT production-ready.** SCRUM-227 Gujarat still externally blocked.
- **Product adoption batch (2026-12-15):** Welcome/tours/checklist/Help Centre/`@growexa/adoption`; migration `20261215170000`. Library: `docs/ADOPTION_TOUR_LIBRARY.md`.
- **Objective:** Full commercial Growexa SaaS (all 20 epics / ~280 tasks). Sprint 17 paid pilot = interim milestone. Revenue target ₹1–5L/mo modeled separately — no guarantees.
- **Website redesign (2026-12-02):** Compared Volt Lattice vs Harbor Forge; **selected Volt Lattice** (Space Grotesk + Plus Jakarta Sans, teal/steel/signal); Harbor Forge retained as kill-switch. Original logo/favicon; product/solutions nav dropdowns; simulated demos (IG/WA/AI/CRM) + workflow illustrations; shared tokens across website/dashboard/admin; before/after shots in `docs/assets/website-redesign/`.
- **Homepage interactive deep pass (2026-12-02):** Full conversion homepage (18 sections) — signature hero with IG/WA/CRM play·pause·replay demos, integrations, pain/outcome, product demos, marketplace, campaigns, audience tabs, onboarding, verified proof only, pricing preview, FAQ, final CTA + dark footer. Screenshots: `docs/assets/homepage-interactive/{before,after}/`. **Pending owner visual approval** (not declared complete).
- **Commercial Batch 1 (2026-12-02):** Gap audit `docs/PRODUCT_GAP_AUDIT.md` (20/20 epics) + `docs/TEMPLATE_EVAL.md` (MIT-only adopt; no paid templates). Shared `BrandMark` in `@growexa/ui`; favicon/mark on website/dashboard/admin; shell brand parity; residual MVP jargon scrub in product-adjacent docs.
- **Commercial Batch 2 (2026-12-02):** Public website secondary-page CRO — mega-menu polish, BrandMark heroes, capability marquee + border-beam (MIT Magic UI patterns / CSS only), page CTA bands, SEO/OG default image, reduced-motion preserved. Homepage interactive still **pending owner visual approval** (not rewritten). Screenshots: `docs/assets/commercial-batch-2/{before,after}/`.
- **Commercial Batch 3 (2026-12-02):** Customer dashboard commercial chrome — sectioned sidebar (Kiranism/TailAdmin patterns), collapse persist, BrandMark shell, ModuleStatusStrip + honest gated empties for agency/business/creator/brand, onboarding BrandMark + role labels, settings/studio subnav density, product jargon scrub (no flag names / “Soon” / backend leak). Screenshots: `docs/assets/commercial-batch-3/`. No Meta/Razorpay/marketplace/campaign live flips.
- **Commercial Batch 4 (2026-12-02):** Super admin depth — org/user mutation polish (status filters, restore membership, success banners), schema-backed read surfaces (plans/pricing/billing/transactions/refunds/commissions/payouts/AI credits/API usage/automation), CMS/P&L/expenses/tax/support/coupons stay honest Unavailable, FilterBar/StatusChip density. Screenshots: `docs/assets/commercial-batch-4/`. Finance numbers not invented; live charges still gated.
- **Commercial Batch 5 (2026-12-02):** Module fills — agency workspace settings write (RPC + UI + API); invite accept/redeem via one-time out-of-band link (no fake SMTP); CRM follow-up cancel/reschedule DB actions; AI Studio remains honest not-configured vs live when `OPENAI_API_KEY` present; admin login AAL1 → `/mfa` direct redirect. Notes: `docs/assets/commercial-batch-5/`.
- **Commercial Batch 6 (2026-12-02):** Backend integration verification — local migrations through `20261202220000` + re-seed; provider fail-closed audit (Meta/Razorpay/marketplace/campaigns/OPENAI/Resend); seeded CRM/agency E2E 18/18 + website smoke 24/24; CSP/health probe local; clients E2E quota isolation fix. Matrix: `docs/INTEGRATION_VERIFICATION.md`. No live provider flag flips.
- **Commercial Batch 7 (2026-12-02):** Commercial readiness — funnel events (`auth.signup`, `onboarding.completed`, `billing.subscription_intent`); admin `/admin/commercial` ₹0-honest metrics (Unavailable for missing ledgers); pricing draft labeling; Razorpay sandbox + staging CRM/agency + SMTP checklists in `PROVIDER_APPROVALS.md` / `INTEGRATION_VERIFICATION.md`. Notes: `docs/assets/commercial-batch-7/`. No live Meta/Razorpay/marketplace/campaign flips.
- **Commercial Batch 8 (2026-12-02):** Local release validation — db reset+seed, sequential prod builds, dashboard seeded E2E 18/18, website smoke/a11y desktop+mobile, admin unit+ephemeral AAL2, CSP nonce on `next start`. Razorpay sandbox + staging smoke **blocked** (no keys/URL). Report: `docs/RELEASE_VALIDATION.md`. No live provider flips; not production-ready.
- **Batch A (2026-12-02):** Design direction Graphite Signal selected as provisional default; product-facing SCRUM/MVP copy scrub; commercial rule/doc updates; shared token + shell font pass.
- **Batch B (2026-12-02):** Website conversion pass (hero/audiences/pricing/contact); dashboard CRM chrome (leads/pipeline/follow-ups); admin dense tables/filters; website `dev` port-arg launcher.
- **Batch C (2026-12-02):** CRM detail/import/export panel depth; admin campaigns FilterBar + roles density; Harbor Forge kill-switch decision point documented (brand lock still pending); gated-module UI scrub (no env/flag leakage).
- **Batch D (2026-12-02):** Non-CRM dashboard shells (agency/settings/studio/clients) → PageHeader + SectionPanel density; studio/settings gate + OPENAI env copy scrub; website secondary pages brand-first hero; BRAND_IDENTITY synced to Graphite Signal; Harbor Forge kill-switch retained.
- **Batch E (2026-12-02):** Local Auth Admin seed (`pnpm seed:local`) — operator + empty agency/business tenant (no fake leads/GMV); CRM/agency a11y pass (skip link, labels, focus, ink-muted contrast); Harbor Forge kill-switch retained.
- **Batch F (2026-12-02):** Removed `/app/**/loading.tsx` to fix Next App Router `#S:*` vs `#main` stuck-hidden Suspense; seeded CRM E2E (lead → pipeline → follow-up); MFA enroll documented for operator shots (no invented TOTP secrets).
- **Batch G (2026-12-02):** Admin `/mfa` enroll UX surfaces QR + manual secret once via action state (never logged/URL); incomplete-factor cancel; optional ephemeral AAL2 admin screenshots + unenroll cleanup; Harbor Forge kill-switch retained (founder brand lock still pending).
- **Batch H (2026-12-02):** Provider-approval fail-closed path — `docs/PROVIDER_APPROVALS.md` + admin/dashboard checklists (`/admin/settings`, `/app/settings/integrations`); paid-pilot CRM/agency empty-state honesty (no invented GMV); admin nav section `mvp`→`core`; Harbor Forge kill-switch retained.
- **Batch I (2026-12-02):** Agency client link write path — security-definer create/revoke RPCs + server actions + `/app/clients` UI + session-scoped API; unit + seeded E2E; Harbor Forge kill-switch retained.
- **Batch J (2026-12-02):** Agency team invite persistence — security-definer create/revoke RPCs + server actions + `/app/agency/team` UI + session-scoped API; invite email marked pending SMTP (no fake send); unit + seeded E2E; Harbor Forge kill-switch retained.
- **Batch K (2026-12-02):** Agency approvals write path — security-definer create/decide RPCs + server actions + `/app/agency/approvals` UI + session-scoped API; versioned decisions; cross-tenant fail-closed; unit + seeded E2E; Harbor Forge kill-switch retained.
- **Batch L (2026-12-02):** Agency tasks write path — security-definer create/status RPCs + server actions + `/app/agency/tasks` UI + session-scoped API; activity log; cancel/complete via transitions; cross-tenant fail-closed; unit + seeded E2E; Harbor Forge kill-switch retained.
- **Batch M (2026-12-02):** Agency reports write path — security-definer create/publish/archive RPCs + server actions + `/app/agency/reports` UI + session-scoped API; draft→published→archived; empty-honest metrics (no fabricated GMV); cross-tenant fail-closed; unit + seeded E2E; Harbor Forge kill-switch retained.
- **Batch N (2026-12-02):** Agency branding write path — security-definer upsert RPC + server action + `/app/agency/branding` UI + session-scoped API; display name / logo path / colors / disclosure / white-label; remote logos rejected; Growexa disclosure required; tenant-only (does not flip Harbor Forge / product brand); unit + seeded E2E; Harbor Forge kill-switch retained.
- **Batch O (2026-12-02):** CSP nonce pipeline — middleware + root layouts for website/dashboard/admin; `script-src 'nonce-…' 'strict-dynamic'` (no script `unsafe-inline`); E2E strip-CSP gated behind `E2E_STRIP_CSP=1`; Harbor Forge kill-switch retained.
- **Paused / waiting:** Provider approvals (Meta, Razorpay), cloud secrets/DNS, **founder brand lock** (Volt Lattice provisional; Harbor Forge = documented kill-switch — no invented approval), GST/n8n/IP human gates, paid pilots (SCRUM-300/304).
- **Recently Done (board):** Website / dashboard / admin shells and many scaffolding epics marked Done historically — treat Done as provisional until Batch A+ audits prove production readiness (no mocks/placeholders).

## Decisions (active)

- pnpm + Turborepo; apps: website / dashboard / admin
- Shared `@growexa/ui` + auth/env/security/billing/observability/analytics packages
- Auth via Supabase (email/password + Google stub + admin MFA AAL2)
- Tenant isolation via `organization_id` + force RLS
- **Design:** Volt Lattice tokens in `@growexa/ui` (Space Grotesk + Plus Jakarta Sans + teal/steel/signal); Harbor Forge documented as founder brand-lock **kill-switch** alternate; lock still pending (silence ≠ approval)
- Live marketplace / regional media / campaigns / Meta messaging / Razorpay charges stay fail-closed without credentials + approvals — see `docs/PROVIDER_APPROVALS.md`
- Agency clients + Lead CRM primary live paths when Supabase configured
- No SCRUM/Jira/sprint/debug strings in product UI

## Blockers

- Optional cloud Supabase `link`/`db push` (human)
- Staging/production host secrets + DNS (human)
- Google OAuth / cloud SMTP (human)
- `OPENAI_API_KEY`, Resend, n8n webhooks, Meta/WA, GA4 — optional until features go live
- Razorpay keys + price lock; marketplace/campaign live flips + GST-TDS review
- Authorized Gujarat media directory source (SCRUM-227)
- B-GST-1, B-N8N-1, B-IP-1, B-BACKUP-1 human reviews
- Marketing: brand/domain/TM approvals; real pilots; revenue ledger still ₹0 collected
- Auth’d admin screenshots: enroll UX shipped; lasting operator AAL2 still needs a human authenticator (or ephemeral screenshot helper that unenrolls) — no invented TOTP secrets in git
- Do not invent pilot/customer metrics for screenshots — seed starts empty-tenant; CRM E2E may create real leads in local DB only
- Agency client link write path shipped locally (create/revoke); staging/cloud still needs human Supabase push
- Agency team invite persistence shipped locally (create/revoke); email delivery still pending cloud SMTP; staging/cloud needs human Supabase push
- Agency approvals write path shipped locally (create/approve/deny/cancel); staging/cloud needs human Supabase push
- Agency tasks write path shipped locally (create/start/complete/cancel); staging/cloud needs human Supabase push
- Agency reports write path shipped locally (create/publish/archive); staging/cloud needs human Supabase push
- Agency branding write path shipped locally (upsert name/logo/colors/disclosure); staging/cloud needs human Supabase push
- Agency workspace settings write + invite redeem shipped locally; invite **email** still pending cloud SMTP; OPENAI/Resend optional until keys present; staging/cloud needs human Supabase push (`20261202220000_…`)

## Next action

- **Batch H shipped (local):** Commissions/payouts reads + estimated settlement notes; smokes still BLOCKED without URL/keys; OPENAI absent
- **Batch I:** Staging host secrets → real `pnpm smoke:staging`; and/or Razorpay test keys → `pnpm smoke:razorpay-sandbox`; else OPENAI Studio polish if key present; cloud `db push` of Batch A–H migrations; creator/campaign gated-shell polish
- Owner visual review of homepage + commercial shots; founder brand lock (Volt Lattice vs Harbor Forge)
- Staging secrets + cloud `db push` (adoption + Batch A–H migrations); Razorpay test keys then sandbox only
- Still no Meta/marketplace/campaign/`billingLive`/`financeLive`/`paymentsProvider` flips without founder+provider evidence
- B-BACKUP-1 **cloud** / B-GST-1 / B-IP-1 / B-N8N-1 human gates
- Harbor Forge kill-switch retained until explicit brand decision
