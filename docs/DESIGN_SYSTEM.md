# Growexa Design System

| Field | Value |
| --- | --- |
| Design date | 2026-12-02 (Website redesign — Volt Lattice; homepage interactive deep pass) |
| Status | **Provisional** — direction selected in-repo; **founder brand lock still required**; homepage redesign **pending owner visual approval** |
| Related | `UI_SPEC.md`, `WIREFRAMES.md`, `@growexa/ui` tokens, `docs/BRAND_IDENTITY.md` |
| Product context | Full commercial SaaS (all 20 epics); Sprint 17 paid pilot = interim milestone |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Provisional** | Default until founder/brand sign-off |
| **Proposed decision** | Needs explicit approval |
| **Assumption** | Implementation convenience |

---

## 0. Visual direction comparison (2026-12-02 redesign)

Two premium automation directions compared before locking fonts/colors. Screenshots: `docs/assets/website-redesign/`.

### Direction A — Volt Lattice (**selected default**)

| Aspect | Choice |
| --- | --- |
| Feel | Precision automation SaaS; cool mesh; brand-first marketing; kinetic workflow demos |
| Display | `Space Grotesk` → Segoe UI |
| UI | `Plus Jakarta Sans` → Segoe UI |
| Mono | `IBM Plex Mono` |
| Light bg / ink | `#F2F5F7` / `#0B1420` |
| Brand / hover | `#0E7C74` / `#0A5F59` |
| Accent / signal | `#1B6B9E` steel · `#C98512` sparse node signal |
| Dark brand | `#2DD4BF` on `#070B10` |

**Why pick:** Replaces serif-heavy Graphite Signal with a modern automation identity; distances from purple dark-mode competitor clichés, cream+terracotta, and broadsheet looks; readable for CRM/admin density.

### Direction B — Harbor Forge (**rejected this pass · kill-switch retained**)

| Aspect | Choice |
| --- | --- |
| Feel | Naval enterprise; heavier authority |
| Display | `Literata` |
| UI | `IBM Plex Sans` |
| Light bg / ink | `#F5F7FA` / `#0B1C2C` |
| Brand / accent | `#0B3A5B` / `#B87333` copper |

**Why not (this pass):** Copper + serif drifts toward brochure warmth; denser navy flattens marketing energy vs Volt Lattice workflow mesh.

**Founder brand-lock decision point (pending — do not invent approval):** Volt Lattice is the **provisional implementation default only**. Harbor Forge remains the documented kill-switch. Until an explicit founder brand lock:

1. Do **not** treat Volt Lattice as final brand IP.
2. Harbor Forge is the **kill-switch** — swap fonts + semantic hex in `@growexa/ui` / app layouts to Direction B; no new product inventing required.
3. Record the lock (or switch) here + `PROJECT_STATE.md` + `BRAND_IDENTITY.md` with date/owner when decided. Silence ≠ approval.

---

## 1. Design principles (provisional)

1. **Brand-first public surfaces** — “Growexa” is a hero-level signal; one composition per viewport; full-bleed atmosphere on marketing heroes.
2. **Honest gates** — Fail-closed modules use clear empty states; no fake metrics; no internal ticket IDs in UI.
3. **Simple advanced workflows** — Progressive disclosure; dashboard chrome stays uncluttered.
4. **Admin density** — Efficient tables, filters, auditability; safe destructive confirms.
5. **Accessible by default** — WCAG 2.2 AA contrast targets; `prefers-reduced-motion` (homepage demos show static final frame + “Static preview”).

### Homepage composition (interactive deep pass — provisional)

Required public homepage section order (apps/website): sticky nav → signature interactive hero → integration ecosystem → manual vs automation → Instagram demo → WhatsApp demo → connected workflow → AI Studio → Lead CRM → creator marketplace → regional media → campaigns → audience use-case tabs → three-step onboarding → verified proof only → pricing preview → FAQs → final CTA + footer. Hero demos are client-simulated with play/pause/replay; Meta channels stay fail-closed. Screenshots: `docs/assets/homepage-interactive/`.

**Product copy rule:** Never expose SCRUM/Jira IDs, sprint labels, Cursor instructions, or debug placeholders in customer-facing or admin UI, metadata, or public routes. Keep ticket refs in internal docs only.

---

## 2. Typography

| Role | Family (provisional) | Fallback | Notes |
| --- | --- | --- | --- |
| Display / brand | `"Space Grotesk"` | `Segoe UI, sans-serif` | Marketing hero + wordmark |
| UI / body | `"Plus Jakarta Sans"` | `Segoe UI, sans-serif` | App chrome, forms, tables |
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

## 3. Color — semantic tokens (Volt Lattice)

Avoid: purple-on-white / purple neon dark clones, cream+terracotta serif, broadsheet hairlines, excessive gradients/glow/pill clusters.

### 3.1 Light mode

| Token | Hex (provisional) | Role |
| --- | --- | --- |
| `--color-bg` | `#F2F5F7` | Page background |
| `--color-bg-elevated` | `#FFFFFF` | Panels / sheets |
| `--color-bg-muted` | `#E4EAEF` | Zebra, sidebar |
| `--color-ink` | `#0B1420` | Primary text |
| `--color-ink-muted` | `#4A5568` | Secondary text (AA+ on light surfaces) |
| `--color-border` | `#C8D2DC` | Dividers |
| `--color-brand` | `#0E7C74` | Primary actions, links |
| `--color-brand-hover` | `#0A5F59` | Hover |
| `--color-accent` | `#1B6B9E` | Sparse emphasis |
| `--color-signal` | `#C98512` | Workflow node signal (sparse) |
| `--color-success` | `#1B7F4A` | Success |
| `--color-warning` | `#9A6B00` | Warning |
| `--color-danger` | `#B42318` | Errors / destructive |
| `--color-info` | `#1D5C8F` | Info |
| `--color-focus` | `#0E7C74` | Focus ring |

### 3.2 Dark mode

| Token | Hex (provisional) | Role |
| --- | --- | --- |
| `--color-bg` | `#070B10` | Page |
| `--color-bg-elevated` | `#0F161E` | Panels |
| `--color-bg-muted` | `#16202A` | Sidebar |
| `--color-ink` | `#E8EEF4` | Text |
| `--color-ink-muted` | `#9AA8B5` | Secondary |
| `--color-border` | `#2A3642` | Dividers |
| `--color-brand` | `#2DD4BF` | Actions |
| `--color-brand-hover` | `#5EEAD4` | Hover |
| `--color-accent` | `#5BA3D9` | Emphasis |
| `--color-signal` | `#F0B429` | Node signal |
| `--color-success` | `#3DDC84` | |
| `--color-warning` | `#E6B84D` | |
| `--color-danger` | `#F97066` | |
| `--color-info` | `#7AB7E0` | |
| `--color-focus` | `#2DD4BF` | |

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
- Motion (public): hero fade/slide, demo tab pulses, CTA hover, lattice atmosphere. 150–280ms `ease-out`.
- Simulated product demos must be labeled; respect `prefers-reduced-motion: reduce`.

---

## 6. Surface roles

| Surface | Intent |
| --- | --- |
| Website | Conversion; brand-first; product/solutions dropdowns; audience pages + CTAs; no internal jargon |
| Dashboard | Role nav; progressive disclosure; actionable empty states |
| Admin | Dense tables; filters; bulk/safe destructive; auditability |

---

## 7. Components (inventory)

Shared primitives live in `@growexa/ui`. Cards only when they contain interaction.

| Component | Notes |
| --- | --- |
| BrandMark | Shared SVG mark for website/dashboard/admin shells |
| Button / Input / Badge / EmptyState | Semantic tokens only |
| AppFrame / PageShell / Container | Shell layout |
| Feature gates | User-facing badge: availability labels (not ticket IDs) |
| Website demos / illustrations | Original SVGs + CSS-timed demos; labeled simulated |
| MarketingPageHero / PageCtaBand | Brand-first secondary heroes + dark conversion bands |
| CapabilityMarquee / BorderBeam / Reveal | MIT Magic UI–style CSS motion; `prefers-reduced-motion` safe |

---

## 8. Accessibility checklist

- Focus visible on interactive elements
- Hit target ≥ 44×44 CSS px on mobile for primary actions
- Forms: label association; errors announced
- Modals / menus: Escape; return focus
- Color not sole status indicator
- Skip link on marketing + apps
- Dark/light meet contrast targets

---

## 9. Decisions log

| ID | Decision | Status |
| --- | --- | --- |
| D-01 | Full commercial IA across 20 epics; pilot = interim revenue gate | Owner direction 2026-12-02 |
| D-02 | Marketplace / Meta live flips stay fail-closed until approvals | Active — checklist in `docs/PROVIDER_APPROVALS.md` |
| D-03 | Pricing page = inquiry until business rules approved | Pending founder |
| D-05 | Token theme = Volt Lattice (A over Harbor Forge B); Harbor Forge = kill-switch | Provisional — founder brand lock pending |
| D-08 | No SCRUM/Jira/sprint/debug copy in product UI | Active |
| D-09 | Brand lock decision point documented; no invented founder approval | Active |
| D-10 | Growexa mark/wordmark/favicon under `apps/*/public/brand/` + `packages/ui` `BrandMark` | Provisional |

---

## 10. Pending founder approval

1. **Brand lock:** confirm Volt Lattice **or** flip kill-switch to Harbor Forge (fonts + palette).
2. Public nav audience mix and marketing claims language.
3. Publish any list prices.
4. Live Meta / Razorpay / marketplace activation.

---

## 11. Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial ink + sea-green system |
| 2026-12-02 | Compared A/B; selected Graphite Signal; Harbor Forge kill-switch |
| 2026-12-02 | Website redesign: Volt Lattice selected over Harbor Forge; sans display stack; shared tokens + logo + demos |
| 2026-12-02 | Batch 1: BrandMark in `@growexa/ui`; favicon/mark mirrored to dashboard/admin; jargon scrub |
| 2026-12-02 | Batch 2: secondary marketing CRO; mega menu; OG default; CSS motion primitives (no paid templates) |
