# PROJECT_STATE

Keep this file short. Update only when decisions, blockers, or the active ticket change.

## Current

- **Batch L6+/E2E (2026-12-16, uncommitted):** Website demo/enquiry + pricing RPC; post-approval sensitive tools; IG health scaffolding (no invented followers); seeded Playwright `agents-workflows-seeded` **4/4 pass** with `E2E_SUPABASE_READY=1` + `.env.seed`. Local **~73%**; prod **~0%**. **NOT production-ready.**
- **Batch L1–L5 (2026-12-16, uncommitted):** `@growexa/ai` OpenAI client (structured/tool/stream + injection defenses); Sales/Support/Onboarding agents + admin AI Agent Control Centre; local workflow execution engine + 11 industry templates; Integration Centre; sim inbox AI drafts/notes/website channel; marketplace/creator-tools continue from prior L work. Commercial live flags still off.
- **Batch K (2026-12-15):** Local catalog wiring — marketplace/campaigns/regional **Supabase repos** (no more empty-array discovery); `localCatalogWrites` for profile + campaign drafts (commercial `*Live` flags still false); native workflow canvas + `sim_*` inbox; admin regional CSV import + E2E fixture (SCRUM-227 production CSV still owner-gated); categories seed + `pnpm seed:catalog-fixtures`. Local **~62%**; prod **~0%**. **NOT production-ready.** Uncommitted pending owner approval.
- **Batch J (2026-12-15):** Owner launch runbook `docs/OWNER_LAUNCH_CHECKLIST.md`; unified social inbox + visual/n8n builder **Unavailable** honesty; staging/Razorpay/OPENAI re-check still BLOCKED/ABSENT; local release rebuild + seeded E2E. Local **~55%**; prod **~0%**.
- **Batch I (2026-12-15):** Creator marketplace / campaigns / regional media / IG+WA honesty — `creatorsReadLive` / `campaignsReadLive` / `regionalMediaReadLive` (admin) + `marketplaceReadsLive` / `campaignsReadsLive` / `regionalMediaReadsLive` (dashboard) unlock schema-backed reads + honest empties; create/send/pay stay gated; consistent **Not live — pending provider approval** labeling; simulated automation template catalog; never flipped `marketplaceLive`/`campaignsLive`/`regionalMediaLive`/`billingLive`. Staging + Razorpay smokes exit 2 BLOCKED; OPENAI absent. Local verified **~55%**; production **~0%**. **NOT production-ready.**
- **Batch H (2026-12-15):** Commissions + payouts honesty — `commissionsReadLive` unlocks rules/snapshots reads; `payoutsReadLive` unlocks earnings/settlements + estimated settlement notes (`platform_settlement_notes`, migration `20261215210000`); never claims Razorpay paid-out; `marketplaceLive`/`paymentsProvider`/`billingLive` still off.
- **Batch G (2026-12-15):** Billing catalog honesty — `billingCatalogLive` unlocks plans/pricing/subscription reads with draft vs `prices_approved` filters; `transactionsReadLive` unlocks payment-event reads; dashboard subscription intent stays non-live; payouts/`billingLive`/`paymentsProvider` still off.
- **Batch F (2026-12-15):** Admin AI credits (`aiCreditsLive`) — schema accounts/ledger + manual/estimated `ai_credit_grant` (not Razorpay); API usage (`apiUsageLive`); automation dispatch logs (`automationLogsLive`, n8n still off); refunds reads (`refundsReadLive`, provider execution still off).
- **Batch E (2026-12-15):** Schema-derived admin P&L (`pnlLive`) from paid `billing_invoices` (ex-GST) + `platform_expenses`; tax planning (`taxPlanningLive`) with period filters + CSV export; GST filings stay Unavailable (B-GST-1). Nav unlocked without `financeLive`/`billingLive`.
- **Batch D (2026-12-15):** CMS draft/publish + versions (`cms_documents`), coupon catalog + atomic redeem (`billing_coupons`), platform expense ledger (`platform_expenses`) — migration `20261215200000`; admin CRUD; public blog reads published-only via anon RLS when Supabase configured. Flags: `cmsLive` / `couponsLive` / `expensesLive` = true; `billingLive` / `financeLive` / marketplace still off.
- **Batch C (2026-12-15):** Staging + Razorpay sandbox smokes fail-closed; admin verification + review moderation writes (migration `20261215190000`); `supportTicketsLive=true`.
- **Batch B (2026-12-15):** Local DR dump→scratch restore (`pnpm dr:local`); CI/docs hardened. Cloud B-BACKUP-1 still open. No Meta/Razorpay/marketplace/`billingLive` flips.
- **Batch A (2026-12-15):** Real support tickets + in-app notifications — migration `20261215180000`; Help Centre + admin queue; `notificationsBackend=true`.
- **Final-product audits (2026-12-15):** Local verified ACs **~62%** (post–Batch K); production **~0%**. **NOT production-ready.** SCRUM-227 production Gujarat CSV still externally blocked (fixture path exists). Remaining ACs need owner gates (`OWNER_LAUNCH_CHECKLIST.md`).
- **Product adoption batch (2026-12-15):** Welcome/tours/checklist/Help Centre/`@growexa/adoption`; migration `20261215170000`. Library: `docs/ADOPTION_TOUR_LIBRARY.md`.
- **Objective:** Full commercial Growexa SaaS (all 20 epics / ~280 tasks). Sprint 17 paid pilot = interim milestone. Revenue target ₹1–5L/mo modeled separately — no guarantees.
- **Website redesign (2026-12-02):** Compared Volt Lattice vs Harbor Forge; **selected Volt Lattice** (Space Grotesk + Plus Jakarta Sans, teal/steel/signal); Harbor Forge retained as kill-switch. Original logo/favicon; product/solutions nav dropdowns; simulated demos (IG/WA/AI/CRM) + workflow illustrations; shared tokens across website/dashboard/admin; before/after shots in `docs/assets/website-redesign/`.
- **Homepage interactive deep pass (2026-12-02):** Full conversion homepage (18 sections) — signature hero with IG/WA/CRM play·pause·replay demos, integrations, pain/outcome, product demos, marketplace, campaigns, audience tabs, onboarding, verified proof only, pricing preview, FAQ, final CTA + dark footer. Screenshots: `docs/assets/homepage-interactive/{before,after}/`. **Pending owner visual approval** (not declared complete).
- **Commercial Batch 1–8 + Batches A–O (2026-12-02):** See prior PROJECT_STATE history / audits — CRM/agency write paths, CSP, provider checklists, release validation. No Meta/Razorpay/marketplace/campaign live flips.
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
- Agency client/team/approvals/tasks/reports/branding/settings write paths shipped locally; invite email pending cloud SMTP; staging/cloud needs human Supabase push

## Next action

- **Batch L1–L5 implemented (uncommitted):** migration `20261216130000_ai_workforce_automation.sql` applied locally via `supabase db reset`; await owner commit approval; do not deploy
- **Owner-gated next:** `OPENAI_API_KEY` for Studio/Agents; Staging URL → `pnpm smoke:staging`; Razorpay test keys → sandbox smoke; cloud `db push` of Batch A–L migrations; authorized Gujarat CSV; Meta App Review — **code batches alone will not reach 100%**
- Owner visual review of homepage + commercial shots; founder brand lock (Volt Lattice vs Harbor Forge)
- Still no Meta/marketplace/campaign/`billingLive`/`financeLive`/`paymentsProvider` flips without founder+provider evidence
- B-BACKUP-1 **cloud** / B-GST-1 / B-IP-1 / B-N8N-1 human gates
- Harbor Forge kill-switch retained until explicit brand decision
