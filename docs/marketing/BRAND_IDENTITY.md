# Brand Identity Assets (SCRUM-291 / T-267)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Status | **Provisional** — aligned with `docs/DESIGN_SYSTEM.md` Graphite Signal; founder brand sign-off pending |
| Assets | `apps/website/public/brand/*` |
| Usage rights | Original SVG wordmark/mark authored for Growexa in-repo; no third-party stock logos |

## Integrity

No purchased icon packs. No claimed trademark registration. Contrast checked against WCAG 2.2 AA targets for primary pairs.

**Kill-switch:** Harbor Forge remains the documented alternate in `docs/DESIGN_SYSTEM.md`. Do **not** flip fonts/palette without an explicit founder brand lock.

---

## 1. Logo

| Asset | Path | Notes |
| --- | --- | --- |
| Wordmark (light) | `apps/website/public/brand/growexa-wordmark.svg` | Ink on transparent |
| Mark (mono) | `apps/website/public/brand/growexa-mark.svg` | “G” monogram in brand fill |
| Favicon | `apps/website/public/brand/favicon.svg` | Same mark, 32-friendly |

**Clear space:** ≥ 0.25× mark height on all sides.  
**Minimum size:** wordmark ≥ 96px wide digital; mark ≥ 24px.

**Do not:** stretch, recolor outside palette, add drop shadows/glow, place on low-contrast photos.

---

## 2. Color (provisional — Graphite Signal)

Source of truth: `packages/ui/src/globals.css` / `docs/DESIGN_SYSTEM.md`.

| Token | Hex | Role |
| --- | --- | --- |
| `--color-bg` | `#f3f5f7` | Page |
| `--color-bg-elevated` | `#ffffff` | Panels |
| `--color-bg-muted` | `#e6eaef` | Subtle fill |
| `--color-ink` | `#0f1720` | Text |
| `--color-ink-muted` | `#4a5563` | Secondary |
| `--color-border` | `#cfd6de` | Rules |
| `--color-brand` | `#0b6e6a` | Primary CTA / teal |
| `--color-accent` | `#3d5a80` | Steel accent |
| `--color-focus` | `#0b6e6a` | Focus ring |

Direction: **graphite + teal/steel** — not purple-indigo, not cream+terracotta brochure cliché.

---

## 3. Typography (provisional — Graphite Signal)

| Role | Family | Notes |
| --- | --- | --- |
| Display / brand | Newsreader | Website + dashboard shells |
| UI / body | Manrope | Website + dashboard shells |
| Mono | IBM Plex Mono | Apps / code |

Harbor Forge alternate (kill-switch only): Fraunces + Source Sans 3 — see `DESIGN_SYSTEM.md`.

---

## 4. Voice

- Direct, expert, India-first ops English.
- Label **pilot / planned / gated** honestly.
- No guaranteed results, fake social proof, or invented metrics.
- No SCRUM/Jira/sprint/debug strings in product or marketing UI.

---

## 5. Usage rights log

| Asset | Rights | License |
| --- | --- | --- |
| Growexa SVG mark/wordmark | Created for this repo | All rights reserved Growexa project |
| Newsreader / Manrope | Google Fonts OFL | OFL — attribution via font vendor |
| Competitor logos | **Do not use** without permission | N/A |

---

## 6. Owner approval checklist

- [ ] Approve Graphite Signal **or** flip kill-switch to Harbor Forge.
- [ ] Approve SVG mark/wordmark as interim brand.
- [ ] Confirm whether a designer pass / Figma library is required before ads.

**Blocker B-MKT-291:** Founder brand approval before treating assets as final. Silence ≠ approval.
