# Growexa Sitemap & Route Inventory

| Field | Value |
| --- | --- |
| Design date | 2026-12-01 |
| Ticket | SCRUM-35 (T-011) |
| Epic | SCRUM-6 — UI/UX Design & Wireframes |
| Status | **Provisional** — based on draft `PRD.md` (not founder-approved) |
| Related | `PRD.md`, `USER_FLOWS.md`, `WIREFRAMES.md`, `DESIGN_SYSTEM.md` |
| Artifact note | Text design spec only — **no Figma file claimed** |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **MVP** | In first shippable pilot path per `PRD.md` §4.1 |
| **Deferred** | Documented for navigation completeness; out of MVP |
| **Proposed decision** | Awaiting founder approval of MVP scope |
| **Assumption** | Working UX choice not yet validated with users |

---

## 1. Roles (access model)

Aligns with PRD admin stories (`super_admin`, `org_admin`, `member`) plus public anonymous.

| Role | Scope | Notes |
| --- | --- | --- |
| `anonymous` | Public marketing + auth entry | No tenant data |
| `member` | Own org Lead CRM + dashboard | Cannot manage billing/users |
| `org_admin` | Org settings, invites, export, client workspaces (agency) | Tenant-bound |
| `super_admin` | Cross-tenant admin panel | Growexa operators only |
| `creator` / `brand` (future) | Role-flavored dashboards | **Deferred** — feature-gated; not MVP SKUs |

**Proposed decision:** Agency and Business orgs share the same Lead CRM shell; Agency adds multi-client workspace switcher. Creator/Brand shells stay behind feature flags until post-MVP.

---

## 2. Route inventory

### 2.1 Public (anonymous)

| Route | Nav | Access | MVP? | Notes |
| --- | --- | --- | --- | --- |
| `/` | Primary | public | **MVP** | Home — agency + Lead CRM positioning |
| `/for/agencies` | Primary | public | **MVP** | Audience page |
| `/for/businesses` | Primary | public | **MVP** | Audience page |
| `/for/creators` | Secondary | public | Deferred content OK | Soft CTA; no marketplace promises |
| `/for/brands` | Secondary | public | Deferred | Or omit from nav until scope approved |
| `/features` | Primary | public | **MVP** | Lead CRM + agency delivery only |
| `/pricing` | Primary | public | **MVP*** | *Must not show live INR list until `BUSINESS_RULES.md` approved — show “pilot inquiry” CTA |
| `/contact` | Primary | public | **MVP** | Pilot inquiry form |
| `/privacy` | Footer | public | Stub MVP | Legal stubs acceptable |
| `/terms` | Footer | public | Stub MVP | Legal stubs acceptable |
| `/login` | Header CTA | public | **MVP** | |
| `/register` | Header / login link | public | **MVP** | Org signup for pilot tenants |
| `/forgot-password` | Auth | public | **MVP** | |
| `/reset-password` | Auth (token) | public + token | **MVP** | |
| `/verify-email` | Auth (token) | public + token | **MVP** | |

### 2.2 Authenticated — shared app shell

Base: `/app/*` — requires session; redirects to `/login` if anonymous.

| Route | Nav (sidebar) | Roles | MVP? | Notes |
| --- | --- | --- | --- | --- |
| `/app` | — | any authed | **MVP** | Role-based redirect to default home |
| `/app/settings/profile` | Account menu | any | **MVP** | |
| `/app/settings/security` | Account menu | any | **MVP** | Password change |
| `/app/forbidden` | — | any | **MVP** | Permission-denied landing |

### 2.3 Business / Agency Lead CRM (MVP core)

| Route | Nav | Roles | MVP? | Notes |
| --- | --- | --- | --- | --- |
| `/app/leads` | Leads | member+ | **MVP** | List + filters |
| `/app/leads/new` | Leads | member+ | **MVP** | Manual create |
| `/app/leads/:id` | Leads | member+ | **MVP** | Detail, notes, stage |
| `/app/pipeline` | Pipeline | member+ | **MVP** | Stage board/table |
| `/app/follow-ups` | Follow-ups | member+ | **MVP** | Due actions |
| `/app/automation` | Automation | org_admin | **MVP** | Overview + “agency-managed” empty/gated states — no Meta scale claims |
| `/app/reports` | Reports | org_admin | **MVP** | Basic counts; no fabricated metrics |
| `/app/export` | Reports / Leads | org_admin | **MVP** | CSV export confirm |
| `/app/clients` | Clients | org_admin (agency) | **MVP** | Multi-client list |
| `/app/clients/:clientId` | Clients | org_admin (agency) | **MVP** | Client workspace context |
| `/app/settings/org` | Settings | org_admin | **MVP** | Org profile |
| `/app/settings/team` | Settings | org_admin | **MVP** | Invites |

**Workspace rule:** Agency routes require `workspace` / `clientId` context in session or query; switching client must not leak previous client data in UI state (**Assumption:** enforced in Architecture epic).

### 2.4 Creator dashboard (deferred)

| Route | Nav | Roles | MVP? | Notes |
| --- | --- | --- | --- | --- |
| `/app/creator` | Overview | creator | **Deferred** | Feature gate → empty “Coming after pilot” |
| `/app/creator/studio` | AI Studio | creator | **Deferred** | Gate hard — out of MVP |
| `/app/creator/collabs` | Collaborations | creator | **Deferred** | Marketplace-adjacent |
| `/app/creator/automation` | Automation | creator | **Deferred** | Meta scale blocked |

### 2.5 Brand dashboard (deferred)

| Route | Nav | Roles | MVP? | Notes |
| --- | --- | --- | --- | --- |
| `/app/brand` | Campaigns | brand | **Deferred** | |
| `/app/brand/creators` | Discover | brand | **Deferred** | Marketplace |
| `/app/brand/media` | Media booking | brand | **Deferred** | Regional media future |
| `/app/brand/approvals` | Approvals | brand | **Deferred** | |

### 2.6 Super admin

Prefix: `/admin/*` — `super_admin` only; others → `/app/forbidden`.

| Route | Nav | MVP? | Notes |
| --- | --- | --- | --- | --- |
| `/admin` | Overview | **MVP** | Tenant/pilot counts only |
| `/admin/users` | Users | **MVP** | |
| `/admin/orgs` | Organizations | **MVP** | Create / disable pilot tenants |
| `/admin/orgs/:id` | Organizations | **MVP** | Feature flags, lead volume count |
| `/admin/billing` | Billing | Stub / Deferred UI | No live pricing claims |
| `/admin/moderation` | Moderation | Deferred light | Placeholder for abuse reports |
| `/admin/audit` | Audit | **MVP** | Read-only log |
| `/admin/finance` | Finance | Deferred | Pending CA / COST_MODEL |

---

## 3. Primary navigation maps

### 3.1 Public header

`Logo | Features | Pricing* | For Agencies | For Businesses | Contact | Log in | Request pilot`

\*Pricing page = inquiry CTA until prices approved.

### 3.2 App sidebar — Agency / Business (MVP)

```
[Workspace switcher — Agency only]
Leads
Pipeline
Follow-ups
Automation (gated copy)
Reports
Clients (Agency only)
────────
Settings
```

### 3.3 Admin sidebar

```
Overview
Organizations
Users
Audit
Billing (stub)
Moderation (stub)
Finance (deferred badge)
```

### 3.4 Deferred nav (hidden unless feature flag)

Creator / Brand primary nav items are **not** shown in MVP chrome. If a flagged user lands on deferred route, show empty state + “Not in current pilot” — never fake metrics.

---

## 4. Redirect & access rules

| Condition | Behavior |
| --- | --- |
| Anonymous → `/app/*` or `/admin/*` | Redirect `/login?next=…` |
| Authed member → `/admin/*` | `/app/forbidden` |
| Authed without org | Onboarding incomplete → `/register/complete` (see flows) |
| Org disabled by admin | Session valid but app shows “Pilot paused” full-page |
| Deferred route without flag | Empty gated state (200) or 404 — **Proposed:** gated empty (clearer for pilots) |

---

## 5. Deferred pages (explicit)

Do not block MVP IA on:

- Marketplace discovery / booking
- AI Studio
- Instagram / WhatsApp self-serve automation builders
- Public list-price tables
- Creator/Brand full dashboards
- Finance admin beyond stubs

---

## 6. Decisions recorded for `DESIGN_SYSTEM.md`

1. MVP IA centers **public site + auth + Lead CRM + agency clients + super admin**.
2. Creator/Brand routes exist in inventory as **deferred**, feature-gated.
3. Pricing route stays inquiry-only until business rules approval.
4. No Figma artifact produced for this ticket.

---

## 7. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial provisional sitemap for SCRUM-35 |
