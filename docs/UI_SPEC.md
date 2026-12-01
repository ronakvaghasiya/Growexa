# Growexa High-Fidelity UI & Responsive Specification

| Field | Value |
| --- | --- |
| Design date | 2026-12-01 |
| Tickets | SCRUM-45 (T-021), SCRUM-46 (T-022) |
| Epic | SCRUM-6 |
| Status | **All dimensions & visuals provisional** — wireframes not founder-approved |
| Related | `WIREFRAMES.md`, `DESIGN_SYSTEM.md`, `SITEMAP.md` |
| Artifact note | Component-level text spec — **no Figma / no pixel mockups claimed** |

---

## Integrity

This document **translates** low-fi wireframes into implementable measurements and states. It does **not** claim design approval. Treat every px value as a starting default for engineering (Architecture epic).

---

## Part I — High-fidelity UI specification (SCRUM-45)

### 1. Breakpoints & shells

| Name | Width | App chrome |
| --- | --- | --- |
| Mobile | 320–767 | Top bar 56px + hamburger → NavDrawer |
| Tablet | 768–1023 | Collapsible sidebar 72px icons or drawer |
| Desktop | ≥1024 | Sidebar 240px expanded (collapsible to 72px) |

| Shell region | Desktop | Mobile |
| --- | --- | --- |
| Top bar (app) | 56px height; workspace switcher + user menu | 56px; menu + title |
| Sidebar | 240px; item height 40px; icon 20px | Drawer overlay 100%×100%, max 320px panel |
| Content max | 1200px for forms; full bleed for tables | 100% with `--space-4` gutter |
| Auth shell | Card max-width 420px, centered | Full width gutters 16px |
| Marketing | Full-bleed hero; content measure ~720px for prose | Stack |

### 2. Reusable component dimensions

#### Button

| Size | Height | Pad X | Type |
| --- | --- | --- | --- |
| sm | 32 | 12 | `--text-sm` |
| md (default) | 40 | 16 | `--text-body` |
| lg (marketing CTA) | 48 | 24 | `--text-subtitle` |

States: default · hover · active · focus-visible · loading (spinner 16px) · disabled (opacity 0.5, no pointer).

#### Form controls

| Control | Height | Notes |
| --- | --- | --- |
| Text input | 40 | Radius `--radius-md`; border 1px |
| Select | 40 | |
| Textarea | min 96 | |
| Checkbox/radio | 18×18 | Align with label baseline |

Error text: `--text-sm` + `--color-danger`; 4px gap below control.

#### Table

| Element | Spec |
| --- | --- |
| Header row | 44px; `--text-sm` medium; sticky optional |
| Body row | 48px desktop; 56px+ touch mobile card |
| Cell pad | 12–16px |
| Loading | 3–5 skeleton rows (neutral pulse) |
| Empty | EmptyState block centered in table region |

#### Modal / ConfirmDialog

| Element | Spec |
| --- | --- |
| Width | 400–480px (danger confirms 420) |
| Overlay | ink @ 40% opacity |
| Actions | Cancel secondary left/ghost; confirm primary or danger right |
| Focus | Initial focus on primary **or** cancel for destructive (**Proposed:** cancel for destructive) |

#### Status chips (lead stages)

| Stage | Light bg / ink (provisional) |
| --- | --- |
| New | muted bg / ink |
| Contacted | info soft |
| Qualified | brand soft |
| Won | success soft |
| Lost | danger soft |

Always include text label — color is not sole cue.

### 3. Screen-level notes (MVP priority)

#### Public home

- Hero min-height: `min(100svh, 820px)` desktop; content vertically centered in first viewport.
- First viewport budget: brand, one headline, one support sentence, CTA group, dominant visual plane — no stats strip.
- CTA group gap: 12px.

#### Lead list

- Filter bar: wrap; controls 40px; sticky under top bar on desktop optional.
- Primary action “New lead” always visible in PageHeader.

#### Lead detail

- Two-column desktop: main 1fr + aside 320px (meta/stage); stack on mobile.
- Notes: composer sticky bottom of notes panel.

#### Agency workspace switcher

- Trigger height 36–40; menu max-height 320; search if >8 clients (**Assumption**).

#### Admin disable org

- Confirm: text field must match org name; confirm disabled until match.

### 4. State matrix (shared)

| State | UI treatment |
| --- | --- |
| Loading | Skeletons for lists; button spinner on submit |
| Empty | Illustration optional later; title + body + CTA now |
| Error (inline) | Field level |
| Error (page) | Banner + retry |
| Permission denied | Dedicated `/app/forbidden` or inline FeatureGate |
| Feature deferred | FeatureGate with reason + no fake data |

### 5. Provisional marking

**Proposed decision:** Engineering may implement from this spec, but marketing visual QA waits on founder brand approval (`DESIGN_SYSTEM.md` §9).

---

## Part II — Responsive design specification (SCRUM-46)

### 1. Goals

Layouts at **mobile / tablet / desktop** without horizontal page overflow (except intentional table scroll regions).

### 2. Desktop sidebar

```
Width 240 (expanded) / 72 (icon rail)
Items: icon + label; active = brand left bar 3px + muted bg
Section label: `--text-xs` uppercase tracking optional — keep subtle
Footer of sidebar: settings + collapse control
```

### 3. Mobile navigation

```
Top bar: [☰]  Page title                 [Avatar]
Drawer: open from left; focus trap; Esc/scrim closes
Primary CTAs that were sidebar-adjacent move into PageHeader overflow menu (⋯) if needed
Workspace switcher: in drawer top for agency
```

### 4. Tables

| Breakpoint | Behavior |
| --- | --- |
| Desktop | Full columns; optional sticky first column |
| Tablet | Hide low-priority columns (source, updated); still table |
| Mobile | **Card stack**: name + stage chip + owner; tap → detail; **or** horizontal scroll with `min-width` on table + sticky name column |

**Proposed default:** card stack for Lead list on &lt;768 to avoid overflow; admin user tables may use horizontal scroll.

Overflow rule: page `body` never scrolls horizontally; only designated `overflow-x: auto` regions.

### 5. Forms

| Breakpoint | Behavior |
| --- | --- |
| Desktop | Single column max 560px for auth; detail forms up to 720 / split |
| Tablet | Same, gutters 24 |
| Mobile | Full width; stacked fields; submit full-width; avoid multi-column |

Labels above fields (not only placeholder). Autocomplete attributes set in implementation epic.

### 6. Marketing responsive

- Hero image/background: full-bleed; typography scales `--text-display` 32→48.
- Nav: collapse to hamburger ≤1023.
- Footer: stack links.

### 7. Verification checklist

- [ ] 375×812: home, login, leads, lead detail, admin orgs — no horizontal page overflow
- [ ] 768×1024: sidebar/drawer usable; tables readable
- [ ] 1280×800: sidebar + content; filters don’t collide
- [ ] Focus order matches visual order
- [ ] Zoom 200%: critical flows usable

---

## Ticket acceptance mapping

| AC | Coverage |
| --- | --- |
| SCRUM-45: responsive dimensions, states, reusable components; provisional | Parts I §§1–5 |
| SCRUM-46: desktop sidebar, mobile nav, tables, forms; three widths; no overflow | Part II |
| Record in DESIGN_SYSTEM | Linked from hub; D-06 |

---

## Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial provisional UI + responsive spec (SCRUM-45, 46) |
