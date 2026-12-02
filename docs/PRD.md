# Growexa Product Requirements Document (PRD)

| Field | Value |
| --- | --- |
| Research date | 2026-12-01; **commercial mandate update 2026-12-02** |
| Tickets | SCRUM-25 (business model), SCRUM-32 (final product scope) |
| Epic | SCRUM-5 — Growexa — Business Research & Planning |
| Status | Draft for founder review — **not brand/pricing approved**; owner product direction recorded 2026-12-02 |
| Related docs | `COMPETITORS.md`, `BUSINESS_RULES.md`, `COST_MODEL.md`, `COMPLIANCE.md`, `VALIDATION.md`, `DESIGN_SYSTEM.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Verified fact** | From a cited public source or inspectable repo state |
| **Assumption** | Working hypothesis; not validated with customers or vendors |
| **Proposed decision** | Draft product/business choice awaiting founder approval |
| **Owner decision** | Explicit owner product direction (2026-12-02) |
| **Pending founder approval** | Explicit gate before committing pricing, brand lock, or live activation |
| **Blocker** | External confirmation or human action required |

---

## 0. Owner-approved product direction (2026-12-02)

**Owner decision:** Deliver the **full commercial Growexa SaaS**, not an MVP-only product.

- All **20 existing epics** remain committed (~280 tasks): public website, role-based dashboard, super admin, AI lead CRM, AI Studio, Instagram and WhatsApp automation, subscription billing, creator and regional media marketplaces, campaign and agency management, analytics, security, deployment, and acquisition.
- **Sprint 17 paid pilot** is an **interim revenue milestone**, not a scope reduction.
- Revenue **target** after commercial launch: **₹1–5 lakh monthly gross** — model costs, margin, and net profit separately; **no guaranteed outcomes**.
- Keep advanced workflows **simple for users**.
- Real authorized frontend/backend/database integration, validated inputs, tenant isolation, responsive accessible UI with loading/empty/error/success states, and actual positive/negative tests are required for implementation completion.
- Mock data, placeholders, sandbox-only integrations, and unverified approvals **do not** constitute production readiness.
- Provider approvals remain mandatory before live Meta / Razorpay / marketplace activation — operator checklist: `docs/PROVIDER_APPROVALS.md` (admin `/admin/settings`, dashboard `/app/settings/integrations`).

---

## 1. Product thesis

**Owner decision + proposed GTM sequencing:** Growexa is an India-first growth operating system for creator-economy businesses.

| Horizon | Focus |
| --- | --- |
| Near-term cash | Agency services (implementation, Lead CRM setup, automation consulting) + Sprint 17 paid pilots |
| Committed product | Full SaaS across all 20 epics (not a permanent MVP subset) |
| Activation gates | Credentials, compliance, and provider approvals before live channel/billing claims |

**Assumption:** Early customers will pay for outcomes (leads captured, pipelines organized, follow-ups automated) before pure self-serve marketplace GMV.

---

## 2. Dual revenue model (SCRUM-25)

### 2.1 Agency services — primary near-term cash

| Element | Definition |
| --- | --- |
| Offer | Discovery → Lead CRM engagement → optional automation setup → retainer |
| Buyer | Agency owners and SMB marketing leads |
| Cash timing | Project fees + monthly retainers (see `BUSINESS_RULES.md`) |
| Success | Signed paid engagements; Sprint 17 pilot is interim milestone |

**Proposed decision:** First paid engagements = **agency Lead CRM** (does not shrink final marketplace / Meta / billing scope).

### 2.2 SaaS subscriptions — committed commercial product

| Element | Definition |
| --- | --- |
| Offer | Subscription access to role dashboards, Lead CRM, AI Studio, automation modules (when approved), analytics, admin |
| Buyer | Agencies, businesses, brands, creators per role entitlements |
| Cash timing | Monthly/annual subscription (pricing **unvalidated**) |
| Gate | Price lock + Razorpay credentials + founder approval before live charges |

### 2.3 Marketplaces & campaigns — committed, fail-closed until ready

Creator–brand matching, regional media, campaigns, escrow/GMV take-rate remain **in final scope**. Live discovery/bookings/settlements stay fail-closed until schema, compliance, and founder/provider gates clear (`docs/PROVIDER_APPROVALS.md`). Commission figures in `BUSINESS_RULES.md` remain unvalidated.

---

## 3. Four customer segments

Shared segment names: **Creators**, **Brands**, **Agencies**, **Businesses**.

### 3.1 Creators

| Field | Content |
| --- | --- |
| Buyer | Individual Instagram/YouTube/etc. creators monetizing audience |
| Problem | Manual DMs, weak lead capture, no simple CRM for brand inquiries |
| Offer (interim) | Agency-assisted Lead CRM; AI Studio when keys/credits configured |
| Offer (final) | Creator dashboard, marketplace profile/services, collabs, automation after Meta approval |
| Success metric | Paid creator engagement **or** creator-sourced lead converting to agency/business revenue |
| Evidence note | Competitor creator pricing on Influish / Manychat — see `COMPETITORS.md`. **No Growexa WTP interviews completed.** |

### 3.2 Brands

| Field | Content |
| --- | --- |
| Buyer | Brand marketing / influencer marketing managers |
| Problem | Fragmented creator outreach, campaign tracking, lead follow-up |
| Offer (interim) | Often as **client of an agency** on Growexa Lead CRM |
| Offer (final) | Brand dashboard, campaigns, marketplace posting, regional media booking |
| Success metric | Measurable campaign ops + spend discipline; no fabricated GMV |
| Evidence note | Brand marketplace competitors documented in `COMPETITORS.md`. |

### 3.3 Agencies

| Field | Content |
| --- | --- |
| Buyer | Digital / influencer / performance agency founders or ops leads |
| Problem | Client leads in sheets/DMs; no shared pipeline; hard to prove ROI |
| Offer (interim + final) | **Lead CRM** + multi-client workspaces + reporting; automation on authorized instances |
| Success metric | **Paid pilot / retainer signed**; pipeline stage usage; path to SaaS seats |
| Evidence note | **Primary near-term buyer.** Pricing unvalidated (`BUSINESS_RULES.md`). |

### 3.4 Businesses

| Field | Content |
| --- | --- |
| Buyer | SMB owners / in-house growth leads |
| Problem | Inbound web/IG/WA leads not systematically followed up |
| Offer | Business dashboard + Lead CRM (direct or via agency) |
| Success metric | Paid monthly engagement **or** SaaS subscription with documented usage |
| Evidence note | Messaging automation competitor: Manychat (`COMPETITORS.md`). |

---

## 4. Final product scope vs interim milestones (SCRUM-32)

### 4.1 Committed final product (all 20 epics)

| Module | Acceptance posture |
| --- | --- |
| Public website | Conversion-focused; brand-first; no fabricated proof; no internal ticket IDs in UI |
| Customer dashboard | Role-based nav; progressive disclosure; real empty/loading/error/success |
| Super admin | Dense tables; filters; auditability; least privilege + MFA where required |
| AI Lead CRM | Authorized CRUD + pipeline + follow-ups + import; tenant isolation |
| AI Studio | Live model calls only with keys/credits; no fake generations |
| Instagram / WhatsApp | Scaffolding OK; **live messaging only after Meta App Review / approvals** |
| Billing | Razorpay live charges only after keys + price lock |
| Creator / regional marketplaces + campaigns | Schema + gated UI; live flips require approval |
| Agency management | Multi-client workspaces with explicit permissions |
| Analytics / security / deploy / acquisition | Real metrics or honest zeros; secrets never fabricated |

### 4.2 Interim — Sprint 17 paid pilot

| Element | Rule |
| --- | --- |
| Purpose | Revenue + learning milestone |
| Does **not** | Remove marketplace, Meta, billing, or other epics from backlog |
| Honesty | UI must not claim live Meta/marketplace/billing when gated |

### 4.3 Module acceptance (measurable)

For each shipped module:

1. Authorized FE/BE/DB path (or documented fail-closed gate).
2. Tenant isolation verified for multi-tenant data.
3. Loading / empty / error / success states present.
4. Automated or scripted positive + negative tests exist for critical paths.
5. No mock customer data presented as production truth.

---

## 5. Release gates

| Gate | Owner | Blocker if unmet |
| --- | --- | --- |
| Founder brand lock (fonts/colors) | Founder | Marketing polish provisional |
| Pricing / public list prices | Founder + CA path | Misleading offers |
| Razorpay live | Founder + keys | No live charges |
| n8n deployment mode | Founder + license@n8n.io if needed | IP/license risk |
| Meta App Review before IG/WA product claims | Eng + Founder | Policy violation |
| Marketplace / regional / campaigns live flip | Founder + compliance | Fake inventory / GMV risk |
| Paid pilot evidence log | Founder | Fake traction |
| Cost / P&L claims | Founder + CA | Misleading financials |
| Production-ready declaration | Eng + Founder | **Requires evidence** — never claim without audits/tests |

---

## 6. UI quality standard (SCRUM-9/10/11)

- Audit real screens before redesign; cohesive brand system (see `DESIGN_SYSTEM.md` Graphite Signal default).
- Website: conversion; Dashboard: simple advanced workflows; Admin: dense + auditable.
- Never expose SCRUM/Jira/sprint/Cursor/debug copy in product UI or public metadata.
- Capture before/after screenshots; no market-superiority claims without evidence.

---

## 7. Assumptions

1. India is the primary GTM geography (INR billing).
2. Agencies convert faster than pure creators for near-term B2B cash.
3. Lead CRM alone can sell a paid pilot without Meta scale features.
4. Full epic backlog remains the definition of done for commercial launch.

---

## 8. Pending founder approval

1. Brand typefaces/palette lock (Graphite Signal vs Harbor Forge).
2. Pilot SKU name, duration, price band (`BUSINESS_RULES.md`).
3. Public claims language (no Meta “approved partner” unless true).
4. n8n posture for client automation.
5. Live activation order for marketplace / Meta / Razorpay.

---

## 9. Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-PRD-1 | No customer validation interviews yet | Run scripts in `VALIDATION.md` |
| B-PRD-2 | Pricing unvalidated | Founder sets prices; CA reviews GST |
| B-PRD-3 | n8n commercial confirmation | Email license@n8n.io with intended architecture |
| B-PRD-4 | Meta IG/WA scale blocked | App Review + Business Verification before launch claims |
| B-PRD-5 | Marketplace economics unvalidated | Do not publish take-rate without CA |
| B-PRD-6 | Production readiness unproven | Close audit gaps; never declare ready without evidence |

---

## 10. Evidence / sources used for positioning context

| Source | URL | Used for |
| --- | --- | --- |
| Influish pricing | https://influish.com/pricing | Creator tool price anchors |
| Influish brand | https://influish.com/brand | Brand campaign positioning |
| Manychat pricing | https://manychat.com/pricing | Messaging automation anchors |
| Collabstr pricing | https://collabstr.com/pricing | Marketplace alternative anchors |
| n8n License FAQ | https://docs.n8n.io/n8n-community-license/community-license/license-faq | Automation delivery constraints |
| Meta IG Messaging | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api | Why Meta live needs approval |
| Meta WA pricing | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing | Pass-through messaging cost awareness |

---

## 11. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial draft for SCRUM-25 + SCRUM-32 (MVP-framed) |
| 2026-12-02 | Owner commercial mandate: full 20-epic scope; Sprint 17 interim; ₹1–5L/mo target (no guarantee); UI quality + production evidence gates |
