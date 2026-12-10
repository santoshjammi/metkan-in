# MITT-WEB-001 — Trainee admissions funnel

**Date:** 2026-12-05 · **Status:** implemented, verified locally, not deployed
**Scope:** the website repository only (`/Users/santosh/Desktop/projects/MITT/website`)
**Related:** `docs/designs/trainee-funnel.md` (design), WR-CR-033 (registry side)

## Why

The website served employers only. Every call to action read "Discuss Your Workforce Requirement" and the one
form asked for organisation type, headcount band and employment type. A person searching *welding course
Visakhapatnam* had no path: no admission form, no trade-test request, no WhatsApp link, no fee or batch statement.

MITT needs trainees in seats. This change adds the one route written for them, and the mechanism the campaign
points at: a **free 30-minute practical trade test** at the workshop.

## What changed

| Area | Change |
|---|---|
| Route | `/admissions` — programmes, the three-step trade test, and the request form |
| Route | `/admissions/thank-you` — reference-bearing confirmation, `noindex` |
| Content | `src/content/admissions.ts` — all copy and option lists in one file |
| Form | `src/components/forms/AdmissionsForm.tsx` — name, phone, trade required; experience, timing, source, email optional; consent required |
| Node endpoint | `src/app/api/admissions/route.ts` |
| Static twin | `public/admission.php` + `public/admission-config.php` (contract-identical, fails closed on a failed write) |
| Handoff | HMAC-signed POST to the registry; never fails the visitor's request |
| Navigation | "Admissions" in the header; trainee CTA block on `/training` |
| SEO | sitemap entry, robots rules, `Course` + `BreadcrumbList` JSON-LD, reviewed date |
| Gates | `build:static` refuses to ship without `admission.php`; preflight checks the admissions store and the handoff |

## Claims discipline

No fee, batch date, seat count or testimonial is published. The copy says fees and dates are "confirmed
directly with MITT". No certification, affiliation, job or visa guarantee is claimed anywhere. The 100,000+
placed figure is not used on this route at all.

## Evidence (commands actually run)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npm run lint` | clean |
| `npm run test` | 64 passed (17 new admissions tests) |
| `npx playwright test tests/e2e/admissions.spec.ts` | 6 passed (desktop + Pixel 7) |
| `npm run build:static` | OK; `/admissions`, `/admissions/thank-you`, `admission.php` present |
| `node scripts/ace-audit.mjs out` | FAIL 0, WARN 0 |
| PHP endpoint (php:8.2-cli container) | 201 + JSONL + counters; honeypot 400; missing consent 400; 503 on unwritable store |
| End to end | site → registry: candidate created with `created_at` = submission instant, contact and trade rows, `promoted_at` null |

## Risk and rollback

Additive: new routes, new endpoint, no change to existing enquiry behaviour. Rollback is deleting the two
routes, `admission.php`, and reverting the nav/sitemap/preflight edits. The lead store is a file outside the
docroot, so a code rollback never touches stored leads.

## Open gates (not this change)

- Deployment needs the Hostinger account user and docroot.
- Registry must be reachable, with `MITT_REGISTRY_INGEST_SECRET` set on both sides, for the handoff to be `sent`
  rather than `not-configured`.
- Staff mail requires SPF/DKIM/DMARC on `metkan.in`, or authenticated SMTP.

## Corrections found by running it (2026-12-10)

| Defect | Why it mattered | Fix |
|---|---|---|
| Mobile rule disagreed between runtimes | The browser and Node route accepted 7 characters; `admission.php` requires 10–13 digits and rejects repeated ones. A lead could pass on a laptop and disappear on the host. | `isValidMobile()` is the single rule; PHP mirrors it; both covered by tests. |
| Review date was global | `/admissions` said "1 November 2026" in the hero and "5 December 2026" in its copy — one of them untrue. | `ReviewNote` accepts a label; the page states its own date. |
| Retried handoff labelled "duplicate" | The registry's insert can take ~3s while it refreshes projections; the 3s timeout fired, the retry hit the idempotency branch, and a fresh lead was recorded as someone else's. | 5s timeout; a 200 on a retry is our own success. |
| Local notification untestable | Proving the alert path needed a real mailbox. | `scripts/dev-sink.mjs` + `scripts/dev-env.sh` (Keychain), so lead → alert → candidate runs end to end locally. |
