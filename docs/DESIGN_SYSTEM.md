# Growexa Design System

| Field | Value |
| --- | --- |
| Design date | 2026-12-02 (Batch A redesign prep) |
| Status | **Provisional** — direction selected in-repo; **founder brand lock still required** |
| Related | `UI_SPEC.md`, `WIREFRAMES.md`, `@growexa/ui` tokens |
| Product context | Full commercial SaaS (all 20 epics); Sprint 17 paid pilot = interim milestone |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Provisional** | Default until founder/brand sign-off |
| **Proposed decision** | Needs explicit approval |
| **Assumption** | Implementation convenience |

---

## 0. Visual direction comparison (2026-12-02)

Two cohesive premium directions proposed before locking fonts/colors. Screenshots of live apps should be captured when browsers are available; selection below is **implementation default**, not founder approval.

### Direction A — Graphite Signal (**selected default**)

| Aspect | Choice |
| --- | --- |
| Feel | Cool ops SaaS; calm density; brand-first marketing |
| Display | `Newsreader` → Georgia |
| UI | `Manrope` → Segoe UI |
| Mono | `IBM Plex Mono` |
| Light bg / ink | `#F3F5F7` / `#0F1720` |
| Brand / hover | `#0B6E6A` / `#085652` |
| Accent | `#3D5A80` (steel — sparse) |
| Dark brand | `#3ECFCB` on `#0B1118` |

**Why pick:** Distances from cream+terracotta and purple-indigo AI clichés; readable tables for admin/CRM; teal brand still reads “growth” without tropical gradient noise.

### Direction B — Harbor Forge (**rejected this pass · kill-switch retained**)

| Aspect | Choice |
| --- | --- |
| Feel | Naval enterprise; heavier authority |
| Display | `Literata` |
| UI | `IBM Plex Sans` |
| Light bg / ink | `#F5F7FA` / `#0B1C2C` |
| Brand / accent | `#0B3A5B` / `#B87333` copper |

**Why not (this pass):** Copper accent drifts toward brochure warmth; denser navy can flatten marketing hero energy.

**Founder brand-lock decision point (pending — do not invent approval):** Graphite Signal is the **provisional implementation default only**. Harbor Forge remains the documented alternate. Until an explicit founder brand lock:

1. Do **not** treat Graphite Signal as final brand IP.
2. Harbor Forge is the **kill-switch** — if the founder prefers banking/naval authority, swap fonts + semantic hex in `@growexa/ui` / `globals.css` to Direction B and re-theme shells; no new product inventing required.
3. Record the lock (or switch) here + `PROJECT_STATE.md` with date/owner when decided. Silence ≠ approval.

---

## 1. Design principles (provisional)

1. **Brand-first public surfaces** — “Growexa” is a hero-level signal; one composition per viewport.
2. **Honest gates** — Fail-closed modules use clear empty states; no fake metrics, no internal ticket IDs in UI.
3. **Simple advanced workflows** — Progressive disclosure; dashboard chrome stays uncluttered.
4. **Admin density** — Efficient tables, filters, auditability; safe destructive confirms.
5. **Accessible by default** — WCAG 2.2 AA contrast targets.

**Product copy rule:** Never expose SCRUM/Jira IDs, sprint labels, Cursor instructions, or debug placeholders in customer-facing or admin UI, metadata, or public routes. Keep ticket refs in internal docs only.

---

## 2. Typography

| Role | Family (provisional) | Fallback | Notes |
| --- | --- | --- | --- |
| Display / brand | `"Newsreader"` | `Georgia, serif` | Marketing hero + wordmark |
| UI / body | `"Manrope"` | `Segoe UI, sans-serif` | App chrome, forms, tables |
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

## 3. Color — semantic tokens (Graphite Signal)

Avoid: purple-on-white, cream+terracotta, broadsheet hairlines, excessive gradients/glow/pill clusters.

### 3.1 Light mode

| Token | Hex (provisional) | Role |
| --- | --- | --- |
| `--color-bg` | `#F3F5F7` | Page background |
| `--color-bg-elevated` | `#FFFFFF` | Panels / sheets |
| `--color-bg-muted` | `#E6EAEF` | Zebra, sidebar |
| `--color-ink` | `#0F1720` | Primary text |
| `--color-ink-muted` | `#4A5563` | Secondary text (AA+ on light surfaces) |
| `--color-border` | `#CFD6DE` | Dividers |
| `--color-brand` | `#0B6E6A` | Primary actions, links |
| `--color-brand-hover` | `#085652` | Hover |
| `--color-accent` | `#3D5A80` | Sparse emphasis |
| `--color-success` | `#1B7F4A` | Success |
| `--color-warning` | `#9A6B00` | Warning |
| `--color-danger` | `#B42318` | Errors / destructive |
| `--color-info` | `#1D5C8F` | Info |
| `--color-focus` | `#0B6E6A` | Focus ring |

### 3.2 Dark mode

| Token | Hex (provisional) | Role |
| --- | --- | --- |
| `--color-bg` | `#0B1118` | Page |
| `--color-bg-elevated` | `#121A22` | Panels |
| `--color-bg-muted` | `#18222C` | Sidebar |
| `--color-ink` | `#E8EEF4` | Text |
| `--color-ink-muted` | `#9AA8B5` | Secondary |
| `--color-border` | `#2A3642` | Dividers |
| `--color-brand` | `#3ECFCB` | Actions |
| `--color-brand-hover` | `#5FDAD6` | Hover |
| `--color-accent` | `#7EA0C4` | Emphasis |
| `--color-success` | `#3DDC84` | |
| `--color-warning` | `#E6B84D` | |
| `--color-danger` | `#F97066` | |
| `--color-info` | `#7AB7E0` | |
| `--color-focus` | `#3ECFCB` | |

### 3.3 Contrast targets

| Pair | Target |
| --- | --- |
| Body text on `--color-bg` | ≥ 4.5:1 |
| Large display text | ≥ 3:1 |
| Brand button text on brand fill | ≥ 4.5:1 (use white / near-white on light brand) |

**Assumption:** Final hex may shift after brand pass; keep semantic names stable. Implemented in `packages/ui/src/globals.css` + Tailwind preset.

---

## 4. Spacing & radius

| Token | Value |
| --- | --- |
| `--space-1` … `--space-8` | 4, 8, 12, 16, 24, 32, 48, 64 px |
| `--radius-sm` / `md` / `lg` | 6 / 8 / 12 px |
| `--radius-pill` | Avoid for primary chrome |

App density: vertical rhythm `--space-4`; table cells `--space-2` / `--space-3`. Admin may tighten one step.

---

## 5. Elevation & motion

- Prefer borders + background shift over multi-layer shadows.
- Motion (public): 2–3 intentional — hero fade/slide, CTA hover, form success. 150–280ms `ease-out`.
- Respect `prefers-reduced-motion: reduce`.

---

## 6. Surface roles

| Surface | Intent |
| --- | --- |
| Website | Conversion; brand-first; audience pages + CTAs; no internal jargon |
| Dashboard | Role nav; progressive disclosure; actionable empty states |
| Admin | Dense tables; filters; bulk/safe destructive; auditability |

---

## 7. Components (inventory)

Shared primitives live in `@growexa/ui`. Cards only when they contain interaction.

| Component | Notes |
| --- | --- |
| Button / Input / Badge / EmptyState | Semantic tokens only |
| AppFrame / PageShell / Container | Shell layout |
| Feature gates | User-facing badge: `Unavailable` (not ticket IDs) |

---

## 8. Accessibility checklist

- Focus visible on interactive elements
- Hit target ≥ 44×44 CSS px on mobile for primary actions
- Forms: label association; errors announced
- Modals: Escape; return focus
- Color not sole status indicator
- Skip link on app + marketing
- Dark/light meet contrast targets

---

## 9. Decisions log

| ID | Decision | Status |
| --- | --- | --- |
| D-01 | Full commercial IA across 20 epics; pilot = interim revenue gate | Owner direction 2026-12-02 |
| D-02 | Marketplace / Meta live flips stay fail-closed until approvals | Active — checklist in `docs/PROVIDER_APPROVALS.md` + admin/settings integrations UI |
| D-03 | Pricing page = inquiry until business rules approved | Pending founder |
| D-05 | Token theme = Graphite Signal (A over B); Harbor Forge = kill-switch alternate | Provisional — founder brand lock pending |
| D-09 | Brand lock decision point documented; no invented founder approval | Active (Batch C) |
| D-08 | No SCRUM/Jira/sprint/debug copy in product UI | Active |

---

## 10. Pending founder approval

1. **Brand lock:** confirm Graphite Signal **or** flip kill-switch to Harbor Forge (fonts + palette). Not locked as of Batch D.
2. Public nav audience mix and marketing claims language.
3. Publish any list prices.
4. Live Meta / Razorpay / marketplace activation.

---

## 11. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial ink + sea-green system |
| 2026-12-02 | Compared A/B; selected Graphite Signal; commercial product language; UI copy rule |
| 2026-12-02 | Batch C: Harbor Forge documented as founder brand-lock kill-switch (no invented approval) |
| 2026-12-02 | Batch D: BRAND_IDENTITY synced to Graphite Signal; Harbor Forge kill-switch retained (no invented approval) |
| 2026-12-02 | Batch E: ink-muted light `#4A5563` for AA+; Harbor Forge kill-switch retained; local Auth seed docs |
| 2026-12-02 | Batch G: admin MFA enroll QR/secret UX; Harbor Forge kill-switch retained (founder brand lock still pending) |
| 2026-12-02 | Batch H: provider-approval checklists in admin + dashboard settings; Harbor Forge kill-switch retained |
