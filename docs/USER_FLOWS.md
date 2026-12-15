# Growexa User Flows

| Field | Value |
| --- | --- |
| Design date | 2026-12-01 |
| Ticket | SCRUM-36 (T-012) |
| Epic | SCRUM-6 |
| Status | **Provisional** — draft PRD scope; not user-tested |
| Related | `SITEMAP.md`, `WIREFRAMES.md`, `PRD.md`, `ADOPTION_TOUR_LIBRARY.md` |
| Artifact note | Text diagrams only — **no Figma claimed** |
| Adoption (2026-12-15) | Role-aware welcome + Driver.js tours + Getting Started checklist + Help Centre; media partner maps to authorized `/app/media` routes (no separate `org_type`) |

Each flow documents **success**, **error**, **empty**, and **permission-denied** paths.

---

## Notation

```
[Screen] → action → [Screen]
! = error / validation
Ø = empty state
✕ = permission denied / forbidden
```

---

## 1. Signup (org registration)

**Actors:** Prospect → becomes `org_admin` of new pilot org.

### Success

```
[/register]
  → enter name, email, password, org name, segment (Agency|Business)
  → submit
[/verify-email] “Check your inbox”
  → click email link
[/register/complete] optional phone / timezone
  → continue
[/app/leads] Ø empty leads with “Import or create first lead”
```

### Error

- Invalid email / weak password → inline field errors; stay on `/register`
- Email already registered → error + link to `/login`
- Network/API failure → toast + retry; form data retained
- Verify token expired → `/verify-email` resend form

### Empty

- N/A on form; post-success CRM empty state as above

### Permission-denied

- Already authenticated user hitting `/register` → redirect `/app`
- Invite-only mode (if founder enables) → `/register` shows “Request pilot via /contact” (✕ self-serve)

---

## 2. Login

### Success

```
[/login] → credentials → [/app] role redirect
  Agency/Business → /app/leads
  super_admin → /admin
```

### Error

- Wrong password → generic “Invalid email or password” (no account enumeration)
- Unverified email → block + resend verification CTA
- Locked / rate-limited → timed message

### Empty

- N/A

### Permission-denied

- Disabled org → “Pilot paused — contact Growexa” full page (not CRM)
- Valid user without role assignment → `/app/forbidden` + support CTA

---

## 3. Password reset

### Success

```
[/forgot-password] → email → “If account exists, email sent”
→ [/reset-password?token=…] → new password → [/login] success banner
```

### Error

- Invalid/expired token → message + link to forgot again
- Password policy fail → inline errors

### Empty / Permission-denied

- N/A beyond anonymous-only pages

---

## 4. Role onboarding (agency / business)

### Success (Agency)

```
First login → [/app/clients] Ø “Add first client workspace”
  → create client
  → switcher shows client
  → [/app/leads] scoped to client
```

### Success (Business)

```
First login → skip clients
  → [/app/leads] Ø org-level leads
  → guided checklist: create lead / connect form webhook (doc link)
```

### Error

- Client create validation → inline
- Switch to deleted client → toast + fallback to last valid / clients list

### Empty

- No clients (agency): Clients empty + disabled Lead CRM write until one client exists (**Proposed decision**)
- No leads: empty list with primary CTA

### Permission-denied

- `member` cannot create clients → ✕ on create; list read-only if granted
- Cross-client deep link without access → `/app/forbidden`

---

## 5. Lead capture (form + manual)

### Success — website inquiry (public)

```
[/contact] → submit pilot form
  → thank-you state
  → (backend) lead in Growexa ops tenant OR notify founders
```

*Per PRD: store + notify within 5 minutes under test — engineering epic owns implementation.*

### Success — authenticated manual

```
[/app/leads/new] → save → [/app/leads/:id]
```

### Success — webhook (documented)

```
External form → POST webhook → lead New stage → appears in list
```

### Error

- Public form validation / spam → field errors or soft fail
- Webhook bad signature / payload → 4xx; no partial lead
- Duplicate contact (**Assumption:** warn, allow create)

### Empty

- Lead list Ø with CTAs: New lead, Import CSV (if enabled), Webhook docs

### Permission-denied

- `member` of other org → impossible via tenant isolation (✕ API)
- Export without `org_admin` → ✕ button hidden + API 403

---

## 6. Lead follow-up & stage change

### Success

```
[/app/leads/:id]
  → change stage (New→Contacted→…)
  → add note / next action + due date
  → [/app/follow-ups] shows due items
```

### Error

- Concurrent edit → conflict toast; reload
- Invalid stage transition (if constrained) → inline

### Empty

- Follow-ups Ø “You’re caught up”
- Notes Ø “No notes yet”

### Permission-denied

- View-only member (if configured) → controls disabled + ✕ tooltip

---

## 7. Campaign-like reporting (MVP = pilot reports, not marketplace campaigns)

**Note:** Full brand campaign flows are **deferred**. MVP “campaign” = agency client reporting over Lead CRM activity.

### Success

```
[/app/reports]
  → filter by client / date
  → see counts by stage / source
  → export CSV confirm → download
```

### Error

- Export timeout → retry message
- Filter yields no rows → empty chart + table Ø

### Empty

- New tenant: “No lead activity in range”

### Permission-denied

- `member` without reports permission → nav hidden; deep link ✕
- Brand marketplace campaign create → deferred gate empty (not MVP)

---

## 8. Admin journeys

### Success — create / disable tenant

```
[/admin/orgs] → Create org → invite org_admin email
[/admin/orgs/:id] → Disable pilot → confirm modal → org users see paused state
```

### Success — audit

```
[/admin/audit] → filter actor/action → read-only detail
```

### Error

- Invite email failure → show retry; org still created
- Disable without confirmation → blocked (must confirm)

### Empty

- No orgs / no audit rows → Ø states with primary create CTA where applicable

### Permission-denied

- Non–super_admin → `/app/forbidden`
- Sensitive finance actions when deferred → button disabled + “Pending CA / finance setup”

---

## 9. Deferred flows (documented, not MVP)

| Flow | Status | Empty / gate behavior |
| --- | --- | --- |
| Creator AI Studio | Deferred | Feature gate empty — no fabricated outputs |
| Brand creator discovery / booking | Deferred | Gate + link to agency Lead CRM narrative |
| Meta IG/WA auto-DM setup | Deferred / compliance-blocked | Gate citing `COMPLIANCE.md` — no “connected” fake state |

---

## 10. Decisions for `DESIGN_SYSTEM.md`

1. Every primary journey has explicit success / error / empty / ✕ treatment.
2. Agency onboarding requires at least one client before CRM write (**Proposed**).
3. Marketplace/campaign brand flows are out of MVP; reports cover CRM activity only.
4. No user research yet — flows are design hypotheses.

---

## 11. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial provisional flows for SCRUM-36 |
