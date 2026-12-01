# Growexa Low-Fidelity Wireframes

| Field | Value |
| --- | --- |
| Design date | 2026-12-01 |
| Tickets | SCRUM-37–43 (T-013–T-019) |
| Epic | SCRUM-6 |
| Status | **Provisional** low-fi text wireframes — **not Figma** |
| Related | `SITEMAP.md`, `USER_FLOWS.md`, `DESIGN_SYSTEM.md`, `UI_SPEC.md` |

Layouts use ASCII blocks. Breakpoints: mobile ≤767, tablet 768–1023, desktop ≥1024 (see `UI_SPEC.md`).

Primary CTAs called out per screen. Empty / gated states included; **no fabricated live metrics**.

---

## A. Public website (SCRUM-37 / T-013)

### A1. Home `/`

**Primary CTA:** Request pilot  
**Secondary:** Log in

```
Desktop
┌──────────────────────────────────────────────────────────┐
│ Logo    Features  Pricing  Agencies  Businesses  Contact │
│                                      [Log in] [Pilot CTA]│
├──────────────────────────────────────────────────────────┤
│ HERO (full-bleed atmosphere — not card collage)          │
│ Brand: GROWEXA (dominant)                                │
│ One headline · one support line                          │
│ [Request pilot]  [See Lead CRM]                          │
├──────────────────────────────────────────────────────────┤
│ Section: Who it’s for (Agencies / Businesses) — one job  │
├──────────────────────────────────────────────────────────┤
│ Section: How pilot works (3 steps, no stat strip)        │
├──────────────────────────────────────────────────────────┤
│ Section: What’s deferred (marketplace / Meta scale)      │
├──────────────────────────────────────────────────────────┤
│ Footer: Privacy · Terms · Contact                        │
└──────────────────────────────────────────────────────────┘

Mobile: hamburger; hero stacks CTA full-width; no horizontal overflow.
```

**Copy constraint:** Agency services + Lead CRM pilot as current offer; marketplace labeled future or omitted (`PRD.md`).

### A2. Audience `/for/agencies`, `/for/businesses`

**Primary CTA:** Request pilot

```
┌ Header ┐
│ Title + one problem statement                          │
│ Pain → Pilot offer → Outcomes (qualitative, no fake #s)│
│ [Request pilot]                                        │
└────────┘
```

### A3. Features `/features`

Focus: Lead list, pipeline, follow-ups, agency multi-client, admin — **not** AI Studio / marketplace.

### A4. Pricing `/pricing`

**Until `BUSINESS_RULES` approval:** no INR table.

```
│ “Pilot pricing on inquiry”                             │
│ [Request pilot]  — primary                             │
│ Note: published list prices pending founder + CA       │
```

### A5. Contact `/contact`

```
│ Form: name · email/phone · segment · problem           │
│ [Submit inquiry]                                       │
│ Success: thank-you · Error: field + form-level         │
```

---

## B. Authentication (SCRUM-38 / T-014)

Shared centered auth shell; accessible labels; errors linked via `aria-describedby`.

### B1. Login

```
│ GROWEXA                                                │
│ Email [           ]                                    │
│ Password [        ]  (show/hide)                       │
│ ! Error region (polite live)                           │
│ [Log in]                                               │
│ Forgot password · Create account                       │
```

### B2. Register

```
│ Name · Email · Password · Org name · Segment select    │
│ [Create account]                                       │
│ Field errors + password requirements list              │
```

### B3. Forgot / Reset

```
Forgot: Email → [Send reset link] → confirmation copy
Reset: New password · Confirm → [Update password]
Token error state: expired → resend path
```

### B4. Verify email

```
Pending: “Check inbox” + [Resend]
Success: auto-continue / [Go to app]
Error: invalid token
```

---

## C. Creator dashboard (SCRUM-39 / T-015) — **DEFERRED / GATED**

MVP bias: not primary pilot. Wireframe exists for IA completeness.

```
┌ Sidebar: Overview · AI Studio 🔒 · Collabs 🔒 · Automation 🔒 ┐
│ Overview                                                     │
│ Ø Empty: “Creator workspace not in current pilot.”           │
│    CTA: Talk to Growexa about Lead CRM for inquiries         │
│ NO fabricated follower/engagement metrics                    │
│ Feature gates: Studio / Collabs / Automation show lock +     │
│ reason (cost / marketplace / Meta compliance)                │
└──────────────────────────────────────────────────────────────┘
```

---

## D. Brand dashboard (SCRUM-40 / T-016) — **DEFERRED / GATED**

```
┌ Sidebar: Campaigns · Discover 🔒 · Media 🔒 · Approvals 🔒 ┐
│ Campaign overview (gated empty)                            │
│ Budget / status / approval: shown as FUTURE pattern:       │
│   Campaign row: name | budget placeholder | status |       │
│   [Submit for approval] → confirm modal (spec only)        │
│ Ø “Brand tools ship after agency Lead CRM pilots.”         │
└────────────────────────────────────────────────────────────┘
```

**Budget/status/approval:** represented as deferred UI pattern, not live product.

---

## E. Agency dashboard (SCRUM-41 / T-017) — **MVP**

### E1. Shell + workspace switcher

```
┌────────┬───────────────────────────────────────────────┐
│ GROWEXA│ Workspace: [ Client A ▾ ]  [+ Client]  Avatar │
│────────│                                               │
│ Leads  │  Page content scoped to selected client       │
│ Pipe…  │                                               │
│ Follow │  Boundary: switching client clears prior      │
│ Auto…  │  table selection / draft forms                │
│ Report │                                               │
│ Clients│                                               │
│ Settings                                               │
└────────┴───────────────────────────────────────────────┘
```

**Role actions:** `org_admin` — create client, export, invite; `member` — lead CRUD within assigned client(s).

### E2. Clients list

```
│ Clients                         [Add client]           │
│ Ø empty: “Add first client to start CRM”               │
│ Table: name · status · lead count · last activity      │
```

### E3. Campaign reporting (MVP = client CRM report)

```
│ Filters: client · date range                           │
│ Stage counts (real data only; Ø if none)               │
│ [Export CSV] → confirm                                 │
```

---

## F. Business dashboard / Lead CRM (SCRUM-42 / T-018) — **MVP**

No client switcher; org-level leads.

### F1. Lead list `/app/leads`

```
│ Leads          [New lead]  Filters: stage·owner·source │
│ Ø “No leads yet” + New / Webhook docs                  │
│ Table: name · contact · stage · owner · next action    │
│ Row → detail                                           │
```

### F2. Lead detail

```
│ Name                          Stage [▾]                │
│ Contact · Source · Owner                               │
│ Next action · Due date                                 │
│ Notes thread                                           │
│ [Save]                                                 │
```

### F3. Pipeline

```
│ Columns or grouped table: New|Contacted|Qualified|Won|Lost │
│ Drag optional later — MVP: stage control on detail OK      │
```

### F4. Follow-ups

```
│ Due today / overdue / upcoming                         │
│ Ø “You’re caught up”                                   │
```

### F5. Automation overview

```
│ Status: Agency-managed / Not connected                 │
│ Ø Gate: no fake “Connected to Instagram”               │
│ Link to compliance posture (internal doc)              │
```

### F6. Notifications (in-app)

```
│ Bell menu: follow-up due · assignment · system         │
│ Ø “No notifications”                                   │
│ Permission: only own-org events                        │
```

---

## G. Super admin (SCRUM-43 / T-019) — **MVP core**

**Admin-only nav** under `/admin` (see sitemap). Never mixed into customer sidebar.

### G1. Organizations

```
│ Orgs                    [Create organization]          │
│ Table: name · type · status · lead volume (count)      │
│ Detail: feature flags · [Disable pilot]                │
│ Disable → CONFIRM modal (type org name) — required     │
```

### G2. Users

```
│ Search · role filter                                   │
│ Invite / disable user → confirm for disable            │
```

### G3. Billing (stub)

```
│ Ø “Billing admin deferred — no live charges UI”        │
```

### G4. Moderation (stub)

```
│ Ø empty queue                                          │
```

### G5. Audit

```
│ Filters: actor · action · date                         │
│ Read-only rows                                         │
```

### G6. Finance (deferred)

```
│ Badge: Deferred · Pending CA / COST_MODEL              │
│ No P&L claims                                          │
```

**Sensitive actions requiring confirmation:** disable org, disable user, hard delete (if any — prefer soft disable), export all-tenant data (if ever).

---

## H. Cross-cutting wireframe notes

| Concern | Spec |
| --- | --- |
| Primary CTAs | Pilot request (public); New lead / Add client (app); Create org (admin) |
| Responsive | Sidebar → drawer on mobile; tables → card stack or horizontal scroll with sticky first col (`UI_SPEC.md`) |
| Metrics | Only real or explicitly “—” ; never placeholder vanity numbers |
| Pricing UI | Inquiry CTA until approved |
| Figma | **Not created** — this markdown is the deliverable |

---

## I. Ticket traceability

| Ticket | Section |
| --- | --- |
| SCRUM-37 | A |
| SCRUM-38 | B |
| SCRUM-39 | C |
| SCRUM-40 | D |
| SCRUM-41 | E |
| SCRUM-42 | F |
| SCRUM-43 | G |

---

## J. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial provisional wireframes SCRUM-37–43 |
