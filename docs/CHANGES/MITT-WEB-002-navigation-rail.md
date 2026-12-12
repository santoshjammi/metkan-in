# MITT-WEB-002 — Navigation moved to a left rail

**Date:** 2026-12-12 · **Status:** implemented and verified; not deployed
**Commit:** `1f105c3` · **Scope:** layout of the site's navigation; no content or claim change

## Why

The menu was a horizontal strip of seven links ordered by when the pages were built. The trainee entry point sat
fourth, the labels competed for width, and the same strip asked an employer's question of every visitor.

## What changed

| Area | Change |
|---|---|
| Data | `src/content/site.ts` — `nav` reordered, `navGroups` (Train / Hire / The institute), `primaryAction(pathname)` |
| Rail | `src/components/layout/SiteRail.tsx` — fixed 240px column from `lg` up |
| Layout | `src/app/layout.tsx` — rail plus `lg:pl-60` content offset |
| Header | `src/components/layout/SiteHeader.tsx` — the small-screen bar; desktop nav removed |
| Mobile | `MobileNav` — the same three groups with labels |
| Page | `/training` hero CTA now points at `/admissions`, matching the header |

## The rule it encodes

`primaryAction(pathname)` returns **Book a trade test → /admissions** on trainee pages and **Discuss a requirement
→ /contact** on employer pages. One button, chosen by where the reader already is, instead of one button that is
wrong for half the audience. `Contact` left the bar because it is that button.

## Fixed in the same pass

- `For employers` and `Our process` wrapped to two lines at 1440px — the legal name under the wordmark was using
  284px of a bar carrying six links. Hidden at `lg` and up; labels `whitespace-nowrap`; every link 44px on one line.
- Sticky columns assumed an 80px top bar (`lg:top-24`) that no longer exists on desktop → `lg:top-10`.
- `/training`'s closing row overflowed by 10px at 1024 once the rail took 240px: a 337px `shrink-0` button in a
  narrow grid column. The row wraps; the button is capped at the column.
- Mobile group labels used the low-contrast `steel` token; now the small-text-on-dark token (4.5:1).

## Verification

`tsc` · `eslint` · 68 unit tests · 36 browser tests (nav targets, overflow at 320–1440) · static build · ACE audit
**0 fail, 0 warn** · manual sweep of 8 routes × 3 desktop widths and 5 routes × 3 phone widths, no overflow.

## Not done

Deployment. `metkan.in` still serves the 1 November build, so `/admissions` is 404 in public.
