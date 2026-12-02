# Brand Identity Assets (SCRUM-291 / T-267)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Status | **Provisional** — aligned with `docs/DESIGN_SYSTEM.md`; founder brand sign-off pending |
| Assets | `apps/website/public/brand/*` |
| Usage rights | Original SVG wordmark/mark authored for Growexa in-repo; no third-party stock logos |

## Integrity

No purchased icon packs. No claimed trademark registration. Contrast checked against WCAG 2.2 AA targets for primary pairs.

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

## 2. Color (provisional — from design system)

| Token | Hex | Role | Contrast notes (calc 2026-12-02) |
| --- | --- | --- | --- |
| `--color-ink` | `#14201B` | Text on light | 15.51:1 on `#F7F6F2` |
| `--color-bg` | `#F7F6F2` | Page | — |
| `--color-brand` | `#0F6B5C` | Primary CTA | 5.92:1 on bg; white on brand 6.41:1 |
| `--color-ink-muted` | `#5C6B64` | Secondary | 5.19:1 on bg |
| `--color-accent` | `#C45C26` | Sparse emphasis | Not for long body text |
| Dark brand | `#3DBFA8` on `#0E1512` | Dark actions | 8.12:1 |

Direction: **ink + sea-green**, warm accent sparingly — not purple-indigo or cream+terracotta brochure cliché.

---

## 3. Typography

| Role | Family | Already on website |
| --- | --- | --- |
| Display / brand | Fraunces | `apps/website` layout |
| UI / body | Source Sans 3 | `apps/website` layout |
| Mono | IBM Plex Mono (apps) | Design system |

---

## 4. Voice

- Direct, expert, India-first ops English.
- Label **pilot / planned / gated** honestly.
- No guaranteed results, fake social proof, or invented metrics.

---

## 5. Usage rights log

| Asset | Rights | License |
| --- | --- | --- |
| Growexa SVG mark/wordmark | Created for this repo | All rights reserved Growexa project |
| Fraunces / Source Sans 3 | Google Fonts OFL | OFL — attribution via font vendor |
| Competitor logos | **Do not use** without permission | N/A |

---

## 6. Owner approval checklist

- [ ] Approve palette + typefaces for marketing polish.
- [ ] Approve SVG mark/wordmark as interim brand.
- [ ] Confirm whether a designer pass / Figma library is required before ads.

**Blocker B-MKT-291:** Founder brand approval before treating assets as final.
