# Growexa Product Requirements Document (PRD)

| Field | Value |
| --- | --- |
| Research date | 2026-12-01 |
| Tickets | SCRUM-25 (business model), SCRUM-32 (MVP scope) |
| Epic | SCRUM-5 — Growexa — Business Research & Planning |
| Status | Draft for founder review — **not approved** |
| Related docs | `COMPETITORS.md`, `BUSINESS_RULES.md`, `COST_MODEL.md`, `COMPLIANCE.md`, `VALIDATION.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Verified fact** | From a cited public source or inspectable repo state |
| **Assumption** | Working hypothesis; not validated with customers or vendors |
| **Proposed decision** | Draft product/business choice awaiting founder approval |
| **Pending founder approval** | Explicit gate before committing product, pricing, or go-to-market |
| **Blocker** | External confirmation or human action required |

---

## 1. Product thesis (proposed)

**Proposed decision:** Growexa is an India-first growth operating system for creator-economy businesses. Near-term revenue is **agency services** (implementation, Lead CRM setup, automation consulting). Medium-term revenue is **SaaS** (Lead CRM + dashboards). **Marketplace** and broader multi-tenant SaaS expansion are **future**, not MVP.

**Assumption:** Early customers will pay for outcomes (leads captured, pipelines organized, follow-ups automated) before they will pay for a self-serve platform alone.

---

## 2. Dual revenue model (SCRUM-25)

### 2.1 Agency services — primary near-term

| Element | Definition |
| --- | --- |
| Offer | Discovery → Lead CRM pilot → optional automation setup → retainer |
| Buyer | Agency owners and SMB marketing leads |
| Cash timing | Project fees + monthly retainers (see `BUSINESS_RULES.md`) |
| Success | Signed paid pilot within validation window (`VALIDATION.md`) |

**Proposed decision:** First paid pilot = **agency Lead CRM engagement** (not marketplace GMV, not Meta automation at scale).

### 2.2 SaaS — later / post-pilot

| Element | Definition |
| --- | --- |
| Offer | Subscription access to Lead CRM, business dashboard, basic admin |
| Buyer | Agencies and businesses that graduate from pilot |
| Cash timing | Monthly/annual subscription (pricing **unvalidated**) |
| Gate | Product-market fit evidence from paid pilots + compliance clearances for channel features |

### 2.3 Marketplace — future (out of MVP)

Creator–brand matching, escrow/GMV take-rate, and campaign marketplace flows are **future**. Do not block MVP release on marketplace economics. See commission placeholders in `BUSINESS_RULES.md` (explicitly unvalidated).

---

## 3. Four customer segments

Shared segment names used across all Growexa planning docs: **Creators**, **Brands**, **Agencies**, **Businesses**.

### 3.1 Creators

| Field | Content |
| --- | --- |
| Buyer | Individual Instagram/YouTube/etc. creators monetizing audience |
| Problem | Manual DMs, weak lead capture from comments/stories, no simple CRM for brand inquiries |
| Offer (MVP) | Agency-assisted Lead CRM setup for inquiry tracking; **not** self-serve Auto-DM at Meta scale |
| Offer (future) | Creator tools, collab applications, optional marketplace access |
| Success metric | ≥1 paid creator pilot **or** creator-sourced lead that converts into agency/business pilot (`VALIDATION.md`) |
| Evidence note | Competitor creator pricing observed on Influish / Manychat — see `COMPETITORS.md`. **No Growexa WTP interviews completed.** |

### 3.2 Brands

| Field | Content |
| --- | --- |
| Buyer | Brand marketing / influencer marketing managers |
| Problem | Fragmented creator outreach, campaign tracking, and lead follow-up across tools |
| Offer (MVP) | Out of primary pilot path; brand may appear as **client of an agency** using Growexa Lead CRM |
| Offer (future) | Brand dashboard, campaign workflows, marketplace posting |
| Success metric | Brand is a **downstream beneficiary** of agency pilot KPIs (leads organized, response SLA), not a separate MVP SKU |
| Evidence note | Brand marketplace competitors (Influish brand page, Collabstr) documented in `COMPETITORS.md`. |

### 3.3 Agencies

| Field | Content |
| --- | --- |
| Buyer | Digital / influencer / performance agency founders or ops leads |
| Problem | Client leads live in sheets/DMs; no shared pipeline; hard to prove ROI |
| Offer (MVP) | **Paid Lead CRM pilot** + optional n8n-backed automation **on client-owned or agency-owned instances** per `COMPLIANCE.md` |
| Offer (future) | Multi-client SaaS seats, white-label reporting, marketplace tooling |
| Success metric | **First paid pilot signed**; pilot delivers measurable lead capture + pipeline stage usage |
| Evidence note | **Primary MVP buyer.** Pricing proposals unvalidated (`BUSINESS_RULES.md`). |

### 3.4 Businesses

| Field | Content |
| --- | --- |
| Buyer | SMB owners / in-house growth leads (e-commerce, local services, D2C) |
| Problem | Inbound Instagram/WhatsApp/web leads not systematically followed up |
| Offer (MVP) | Business dashboard + Lead CRM (direct or via Growexa agency engagement) |
| Offer (future) | Self-serve SaaS + channel automations after Meta/n8n gates clear |
| Success metric | Business pilot converts to paid monthly engagement **or** SaaS trial with documented usage |
| Evidence note | Direct competitor for messaging automation: Manychat (`COMPETITORS.md`). |

---

## 4. MVP vs future boundary (locked for planning)

### 4.1 In scope — MVP

| Capability | Notes |
| --- | --- |
| Public website | Marketing site: positioning, contact/pilot CTA, legal stubs as separate tickets allow |
| Basic admin | Super-admin: users, tenants/clients, feature flags for pilot |
| Business dashboard | Pipeline views, lead list, stage changes, basic reporting |
| Lead CRM pilot | Capture → qualify → assign → follow-up tasks; import/export; audit log light |
| Agency delivery playbook | Manual + light automation ops run by Growexa (not self-serve Meta scale) |

### 4.2 Out of scope — MVP (future)

| Capability | Why deferred |
| --- | --- |
| Creator–brand marketplace / GMV | Future revenue stream; needs separate compliance + trust design |
| Full AI Studio | High cost/variance; wait for pilot learning (`COST_MODEL.md`) |
| Instagram / WhatsApp automation **at scale** | Blocked on Meta App Review, permissions, messaging policy (`COMPLIANCE.md`) |
| End-user n8n workflow builder inside Growexa SaaS | Likely needs commercial/OEM license (`COMPLIANCE.md`) |
| Multi-region enterprise SSO / SOC2 claims | Not required for first pilots |

---

## 5. MVP feature scope detail (SCRUM-32)

### 5.1 Public website

**User stories**

1. As a visitor, I can understand Growexa’s agency + Lead CRM offer in one scroll without marketplace promises that are not shippable.
2. As a prospect, I can submit a pilot inquiry (name, email/phone, segment, problem).
3. As a visitor, I can open Privacy / Terms pages when those tickets ship (linked stubs acceptable until then).

**Measurable acceptance**

- Homepage states **agency services + Lead CRM pilot** as current offer; marketplace labeled future or omitted.
- Inquiry form stores submission and notifies founders (email or CRM) within 5 minutes under test.
- Mobile viewport ≥375px: CTA and form usable without horizontal scroll.

**Release gate:** Content approved by founder; no fabricated customer logos or testimonials.

### 5.2 Basic admin

**User stories**

1. As a super admin, I can create an organization (agency/business) and invite users.
2. As a super admin, I can disable a pilot tenant without deleting audit history.
3. As a super admin, I can see pilot lead volume per tenant (count only).

**Measurable acceptance**

- Role model: at least `super_admin`, `org_admin`, `member`.
- Invite/disable flows covered by automated or scripted QA checklist.
- No cross-tenant lead leakage in test suite.

**Release gate:** Auth + tenant isolation review complete (security ticket path preserved; not claimed Done here).

### 5.3 Business dashboard

**User stories**

1. As an org admin, I can see leads by stage and filter by owner/source/date.
2. As a member, I can update lead stage and add a note.
3. As an org admin, I can export leads to CSV.

**Measurable acceptance**

- Stages configurable for pilot (default proposed: New → Contacted → Qualified → Won → Lost).
- Dashboard loads ≤3s p95 on staging with ≤1k leads (**Assumption:** staging hardware similar to base cost scenario).
- CSV export matches on-screen filter for a gold-path test.

### 5.4 Lead CRM pilot

**User stories**

1. As an agency operator, I can create a lead manually or via website form webhook.
2. As an agency operator, I can assign an owner and due date for follow-up.
3. As a founder, I can run a 14–30 day pilot with ≤3 tenants and measure conversion.

**Measurable acceptance**

- Lead fields (MVP proposed): name, contact, source, stage, owner, next action, notes.
- Webhook/form intake documented with sample payload.
- Pilot scorecard filled weekly per `VALIDATION.md` (empty until real pilots).

**Release gate:** At least one **internal** dry-run completed; external paid pilot is a business gate, not a code gate.

---

## 6. Release gates (MVP)

| Gate | Owner | Blocker if unmet |
| --- | --- | --- |
| Founder approves MVP in/out list in this PRD | Founder | Scope creep into marketplace / Meta scale |
| Pricing placeholders marked unvalidated; no public price page live without `BUSINESS_RULES` approval | Founder + CA path | Misleading offers |
| n8n deployment mode confirmed for any client automation (`COMPLIANCE.md`) | Founder + license@n8n.io if gray | IP/license risk |
| Meta App Review **not** required for CRM-only MVP; required before IG/WA product claims | Eng + Founder | Policy violation |
| Paid pilot experiment designed; evidence log empty until real data (`VALIDATION.md`) | Founder | Fake traction |
| Cost model reviewed for pilot burn (`COST_MODEL.md`); CA review for P&L claims | Founder + CA | Misleading financials |

---

## 7. Assumptions

1. India is the primary GTM geography for pilots (INR billing later).
2. Agencies convert faster than pure creators for B2B cash.
3. Lead CRM alone (without Meta automation) is valuable enough for a paid pilot.
4. Repo currently has no production workflow templates to relicense (see `COMPLIANCE.md` provenance).

---

## 8. Pending founder approval

1. Confirm dual-revenue sequencing: **agency first → SaaS → marketplace**.
2. Confirm first pilot SKU name, duration, and price band (`BUSINESS_RULES.md`).
3. Confirm whether Brands are sold direct in MVP or only via Agencies.
4. Approve public website claims language (no Meta “approved partner” claims unless true).
5. Decide n8n posture for MVP: **agency-owned backend only** vs client-owned installs.

---

## 9. Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-PRD-1 | No customer validation interviews yet | Run scripts in `VALIDATION.md` |
| B-PRD-2 | Pricing unvalidated | Founder sets pilot price; CA reviews GST treatment |
| B-PRD-3 | n8n commercial confirmation not obtained | Email license@n8n.io with intended architecture |
| B-PRD-4 | Meta IG/WA product features blocked for scale | App Review + Business Verification before launch claims |
| B-PRD-5 | Marketplace economics deferred | Do not publish take-rate without `BUSINESS_RULES` + CA |

---

## 10. Evidence / sources used for positioning context

| Source | URL | Used for |
| --- | --- | --- |
| Influish pricing | https://influish.com/pricing | Creator tool price anchors (observed competitor) |
| Influish brand | https://influish.com/brand | Brand campaign positioning (observed) |
| Manychat pricing | https://manychat.com/pricing | Messaging automation competitor anchors |
| Collabstr pricing | https://collabstr.com/pricing | Marketplace alternative anchors |
| n8n License FAQ | https://docs.n8n.io/n8n-community-license/community-license/license-faq | Automation delivery constraints |
| Meta IG Messaging | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api | Why Meta scale is out of MVP |
| Meta WA pricing | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing | Pass-through messaging cost awareness |

---

## 11. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial draft for SCRUM-25 + SCRUM-32 |
