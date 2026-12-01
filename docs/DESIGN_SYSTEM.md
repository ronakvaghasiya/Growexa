# Growexa Design System

| Field | Value |
| --- | --- |
| Design date | 2026-12-01 |
| Ticket | SCRUM-44 (T-020) + decision hub for SCRUM-35–46 |
| Epic | SCRUM-6 — UI/UX Design & Wireframes |
| Status | **Provisional** tokens — not brand-approved; **no Figma library claimed** |
| Related specs | `SITEMAP.md`, `USER_FLOWS.md`, `WIREFRAMES.md`, `UI_SPEC.md` |
| Product context | `PRD.md` (draft), MVP = agency + Lead CRM |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Provisional** | Design default until founder/brand sign-off |
| **Proposed decision** | Needs explicit approval before marketing polish |
| **Assumption** | Implementation convenience |

---

## 0. Spec index (epic SCRUM-6)

| Ticket | Deliverable |
| --- | --- |
| SCRUM-35 | `SITEMAP.md` |
| SCRUM-36 | `USER_FLOWS.md` |
| SCRUM-37–43 | `WIREFRAMES.md` |
| SCRUM-44 | This file (tokens / components / a11y) |
| SCRUM-45–46 | `UI_SPEC.md` |

---

## 1. Design principles (provisional)

1. **Brand-first public surfaces** — “Growexa” is a hero-level signal on marketing pages; one composition per viewport.
2. **Pilot honesty** — No marketplace/Meta scale chrome in MVP; gates over fake features.
3. **CRM clarity** — Dense data UI (tables, filters) over decorative cards; cards only when interaction needs a container.
4. **India-first ops** — Forms tolerate phone + email; copy in clear English (Gujarati localization = future).
5. **Accessible by default** — WCAG 2.2 AA contrast targets for text/UI.

---

## 2. Typography

**Proposed stack** (avoid Inter/Roboto/Arial/system-only):

| Role | Family (provisional) | Fallback | Notes |
| --- | --- | --- | --- |
| Display / brand | `"Fraunces"` or `"Literata"` | `Georgia, serif` | Marketing hero + wordmark |
| UI / body | `"Source Sans 3"` | `Segoe UI, sans-serif` | App chrome, forms, tables |
| Mono / data | `"IBM Plex Mono"` | `ui-monospace, monospace` | IDs, payloads, audit |

| Token | Size | Line | Weight | Use |
| --- | --- | --- | --- | --- |
| `--text-display` | 40–56 / 32–40 mobile | 1.15 | 600 | Hero brand/headline |
| `--text-title` | 24–28 | 1.25 | 600 | Page titles |
| `--text-subtitle` | 18–20 | 1.35 | 500 | Section heads |
| `--text-body` | 16 | 1.5 | 400 | Body |
| `--text-sm` | 14 | 1.45 | 400 | Table secondary, hints |
| `--text-xs` | 12 | 1.4 | 500 | Labels, badges |

---

## 3. Color — semantic tokens

Direction: **ink + sea-green** (growth / ops), warm sand highlight — **not** purple-indigo AI cliché, not cream+terracotta brochure cliché.

### 3.1 Light mode

| Token | Hex (provisional) | Role |
| --- | --- | --- |
| `--color-bg` | `#F7F6F2` | Page background (subtle grain OK) |
| `--color-bg-elevated` | `#FFFFFF` | Panels / sheets |
| `--color-bg-muted` | `#ECEAE4` | Zebra, sidebar |
| `--color-ink` | `#14201B` | Primary text |
| `--color-ink-muted` | `#5C6B64` | Secondary text |
| `--color-border` | `#D5D2C8` | Dividers |
| `--color-brand` | `#0F6B5C` | Primary actions, links |
| `--color-brand-hover` | `#0B5549` | Hover |
| `--color-accent` | `#C45C26` | Sparse emphasis (not primary CTA flood) |
| `--color-success` | `#1B7F4A` | Won / success |
| `--color-warning` | `#A67C00` | Due soon |
| `--color-danger` | `#B42318` | Errors / destructive |
| `--color-info` | `#1D5C8F` | Info banners |
| `--color-focus` | `#0F6B5C` | Focus ring (3px outline offset) |

### 3.2 Dark mode

| Token | Hex (provisional) | Role |
| --- | --- | --- |
| `--color-bg` | `#0E1512` | Page |
| `--color-bg-elevated` | `#18211C` | Panels |
| `--color-bg-muted` | `#1F2A24` | Sidebar |
| `--color-ink` | `#E8EDE9` | Text |
| `--color-ink-muted` | `#9AA89F` | Secondary |
| `--color-border` | `#2C3A33` | Dividers |
| `--color-brand` | `#3DBFA8` | Actions (lighten for contrast) |
| `--color-brand-hover` | `#5FCFBC` | Hover |
| `--color-accent` | `#E08A55` | Emphasis |
| `--color-success` | `#3DDC84` | |
| `--color-warning` | `#E6B84D` | |
| `--color-danger` | `#F97066` | |
| `--color-info` | `#7AB7E0` | |
| `--color-focus` | `#3DBFA8` | |

### 3.3 Contrast targets

| Pair | Target |
| --- | --- |
| Body text on `--color-bg` | ≥ 4.5:1 |
| Large display text | ≥ 3:1 |
| UI borders for non-text | ≥ 3:1 against adjacent bg where meaning depends on edge |
| Brand button text on brand fill | ≥ 4.5:1 (use white/`#F7F6F2` on `--color-brand` light) |

**Assumption:** Final hex may shift after brand pass; keep semantic names stable.

---

## 4. Spacing & radius

| Token | Value |
| --- | --- |
| `--space-1` … `--space-8` | 4, 8, 12, 16, 24, 32, 48, 64 px |
| `--radius-sm` | 4px |
| `--radius-md` | 8px |
| `--radius-lg` | 12px |
| `--radius-pill` | Avoid for primary chrome; use sparingly for status chips only |

App density: default vertical rhythm `--space-4`; table cell padding `--space-2` / `--space-3`.

---

## 5. Elevation & motion

- Prefer borders + background shift over multi-layer shadows.
- Motion (public): 2–3 intentional — hero fade/slide, CTA hover, form success. Duration 150–280ms; `ease-out`.
- Respect `prefers-reduced-motion: reduce` → instant or opacity-only.

---

## 6. Components (inventory)

| Component | Variants / states | Notes |
| --- | --- | --- |
| Button | primary, secondary, ghost, danger; sm/md; loading; disabled | Primary = brand fill |
| Link | standalone, inline | Underline on focus/hover |
| Input / Textarea / Select | default, focus, error, disabled | Visible label always |
| Checkbox / Radio | | |
| FormField | label + control + hint + error | Error in `role="alert"` or polite live |
| Badge / StatusChip | stage colors mapped semantically | New/Contacted/… |
| Table | sortable header, empty, loading skeleton | |
| Pagination | | |
| Modal / ConfirmDialog | required for destructive | Focus trap |
| Toast | success/error | |
| Sidebar / NavDrawer | desktop / mobile | |
| WorkspaceSwitcher | agency | |
| EmptyState | title, body, CTA | |
| FeatureGate | lock reason | Deferred features |
| Tabs | | Reports filters |
| PageHeader | title + actions | |

---

## 7. Accessibility checklist

- [ ] Focus visible on all interactive elements
- [ ] Hit target ≥ 44×44 CSS px on mobile for primary actions
- [ ] Forms: label association; errors announced
- [ ] Modals: Escape closes; return focus
- [ ] Color not sole status indicator (icon/text too)
- [ ] Skip link to main content on app + marketing
- [ ] Dark/light both meet contrast targets above

---

## 8. Cross-ticket decisions log

| ID | Decision | Source tickets | Status |
| --- | --- | --- | --- |
| D-01 | MVP IA = public + auth + Lead CRM + agency clients + super admin | SCRUM-35 | Provisional |
| D-02 | Creator/Brand dashboards deferred with feature gates | SCRUM-35, 39, 40 | Provisional |
| D-03 | Pricing page = inquiry CTA until business rules approved | SCRUM-37, PRD | Pending founder |
| D-04 | Agency needs ≥1 client before CRM write | SCRUM-36, 41 | Proposed |
| D-05 | Token theme ink + sea-green + sparse warm accent | SCRUM-44 | Provisional |
| D-06 | Hi-fi dimensions in `UI_SPEC.md` marked provisional | SCRUM-45, 46 | Provisional |
| D-07 | No Figma artifacts produced in SCRUM-6 pass | All | Verified (repo docs only) |

---

## 9. Pending founder approval

1. Brand typefaces and final palette.
2. Whether `/for/brands` and `/for/creators` appear in public nav for MVP.
3. Confirm agency-must-have-client rule (D-04).
4. Approve publishing any price figures (block until then).

---

## 10. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial design system + epic decision hub (SCRUM-44) |
