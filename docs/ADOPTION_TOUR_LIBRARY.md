# Product tour library choice

| Field | Value |
| --- | --- |
| Decision date | 2026-12-15 |
| Choice | **Driver.js** (`driver.js`, MIT) |
| Alternatives | React Joyride (`react-joyride`, MIT) |
| Constraint | Prefer lightweight MIT-compatible; Next.js 15 App Router |

## Comparison (summary)

| Criterion | Driver.js | React Joyride |
| --- | --- | --- |
| License | MIT | MIT |
| Bundle | ~5 KB gzip, zero deps | ~25 KB gzip + deps (much larger unpacked) |
| Framework | Vanilla DOM — works in client components | React-only |
| Next 15 App Router | Dynamic `import()` inside `"use client"` | Works behind `"use client"`; SSR caveats |
| a11y | Keyboard + labeled close; we wrap with focus restore / Esc / `prefers-reduced-motion` | Stronger built-in `alertdialog` / focus trap |
| Multi-route | Persist step index server-side; resume after navigation | Same pattern required |

## Why Driver.js

1. **Smallest MIT footprint** — no React Joyride / floater tree; matches repo preference for lean commercial chrome.
2. **App Router safe** — load only when a tour starts; no hydration coupling.
3. **Shared dashboard + admin** — same spotlight API for both apps without React-version friction.
4. **Reduced motion** — disable animate/smoothScroll when `prefers-reduced-motion: reduce`.

Joyride’s stronger default a11y is real; we compensate with explicit keyboard controls (Next / Back / Skip / Esc), live region step text, and focus return after destroy.

## Repo deps

Neither library was present before this batch. No Shepherd / Intro.js (Intro.js AGPL risk).

## Sources

- [Driver.js docs — React / Next](https://driverjs.com/docs/react-and-vue)
- [Wakeline: Driver.js vs React Joyride](https://wakeline.io/compare/driver-js-vs-react-joyride)
