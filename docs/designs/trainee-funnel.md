# Trainee Admissions Funnel — Technical Design

**Status:** implemented and verified locally (2026-12-05). Not yet deployed to the host.
**Verified:** `tsc --noEmit` clean · `eslint` clean · 64 unit tests pass · 6 Playwright tests pass
(desktop + Pixel 7) · `build:static` OK with `/admissions`, `/admissions/thank-you`, `admission.php`
· ACE audit 0 failures · a real submission stored a lead, mailed nothing, and created a candidate
in the workers DB whose `created_at` equals the submission instant.
**Repo:** `/Users/santosh/Desktop/projects/MITT/website` · **Live:** `https://metkan.in` (static export on Hostinger/Apache + PHP 8.3)
**Goal:** let a prospective trainee request a **free practical trade test / skill assessment** from a phone, in under 60 seconds, and make sure a human hears about it.

---

## 1. Evidence — what exists today

| Location | Exact text | Why it matters |
|---|---|---|
| `src/content/site.ts:65` | `whatsapp: null as string \| null,` | No WhatsApp link can render. Any primary WhatsApp CTA needs a defined fallback. |
| `src/content/site.ts:79` | `primary: "Discuss Your Workforce Requirement",` | The only site-wide CTA is employer-facing. |
| `src/content/site.ts:96` | `export const orgTypes = [` … `{ value: "employer" … }` | The enquiry form's world model starts at "organisation". |
| `src/lib/validation.ts:24` | `export const HONEYPOT_FIELD = "website";` | Existing anti-bot field name; the new form must reuse it. |
| `src/lib/validation.ts:27` | `export const MIN_RENDER_DELAY_MS = 2500;` | Minimum time between render and submit. |
| `src/lib/validation.ts:37` | `export const REFERENCE_PATTERN = /^MITT-\d{6}-[A-Z2-7]{6}$/;` | The reference format every confirmation and every test already asserts. |
| `src/lib/validation.ts:43` | `export const ORG_TYPES = ["employer", "agency", "other"] as const;` | Employers only — no trainee identity anywhere in the schema. |
| `src/components/forms/EnquiryForm.tsx:38-40` | comment: static export posts to `/enquiry.php` via `NEXT_PUBLIC_ENQUIRY_ENDPOINT` | The endpoint is a build-time switch, not a runtime one. A new form must follow the same pattern. |
| `next.config.ts:36` | `const isStaticExport = process.env.NEXT_OUTPUT === "export";` | Selects the artifact. |
| `next.config.ts:81-84` | static mode "has no Node process … the host serves `/enquiry.php` instead" | API routes are dropped from the static artifact by design. |
| `src/app/sitemap.tsx` | `export const dynamic = "force-static";` + the extension note in the docblock | `.tsx` is load-bearing: in static mode `pageExtensions` narrows to `["tsx"]`, so a `.ts` metadata route silently disappears from the artifact. |
| `scripts/build-static.sh:38-39` | `export NEXT_OUTPUT=export` / `NEXT_PUBLIC_ENQUIRY_ENDPOINT=/enquiry.php` | Exactly how the static artifact is produced. |
| `scripts/build-static.sh:77-78` | fails if `public/enquiry.php` is missing | The build already refuses to ship a form whose endpoint is absent — the new endpoint must join this check. |
| `public/enquiry.php` (docblock) | contract order: parse → honeypot + render age → rate limit → validate → durable append → staff mail → 201 | The PHP twin must be contract-identical, or the two artifacts diverge. |
| `public/enquiry-config.php` | "no MX, no SPF TXT, no DMARC record … Gmail frequently files as spam" | Measured on 2026-11-01 and still true: mail deliverability, not the form, is the top lead-loss risk. |

---

## 2. What a trainee hits today

1. Lands on `/` from a search for "welding course Visakhapatnam". The H1 is "Skilled Hands. Stronger Industries." and the primary CTA is "Discuss Your Workforce Requirement".
2. Opens `/training`, reads five programmes — and finds no price, no date, no start, and no way to apply.
3. Opens `/contact`. The form asks organisation type, headcount band, employment type and timeline. There is no honest option; "other organisation" is the only escape.
4. If they submit anyway, the lead is stored — and mailed from `website@metkan.in` on a domain with no SPF/DMARC, so it may never be read.

Three failures, in order: wrong message, no path, silent lead.

---

## 3. Target funnel

### Routes

| Route | Change | Indexable |
|---|---|---|
| `/admissions` | **New.** The trainee page: what the course is, the free trade test, the form. | Yes |
| `/training` | Add a trainee CTA block above the programme list: "Not sure which programme? Book a free trade test." Link to `/admissions`. | Yes |
| `/admissions/thank-you` | **New.** Separate confirmation so `/thank-you` (which speaks to employers) stays truthful. | No |
| `/` | Add one secondary link under the hero: "Looking to train? Start here." | Yes |
| `sitemap.tsx`, `robots.tsx` | Add `/admissions`; keep both thank-you routes disallowed. | — |

### Copy skeleton for `/admissions`

**Title (42 chars):** `Welding & Pipe Fitting Course, Visakhapatnam | MITT`
**Description (148 chars):** `Two-month welding, pipe fitting and fabrication courses at MITT, Autonagar, Visakhapatnam. 14 booths, 80% hands-on. Book a free practical trade test.`

**H1:** Train on 14 booths in Autonagar. Leave with a weld you can prove.

**Answer block (52 words — the AEO lift):**
> MITT trains welders, pipe fitters and structural fabricators in Autonagar, Visakhapatnam. Core programmes run two months, full-time, with 80% practical work on 14 individual welding booths. Before you enrol, you can take a free practical trade test at the workshop and see exactly where your welding stands.

**Three steps:**
1. **Request a test** — name and phone number, nothing else.
2. **Weld for 30 minutes** — on a real booth, with our instructor watching, at a time we agree with you.
3. **Get a straight answer** — a photo of your weld, a one-page skill report, and which batch fits you.

**What happens after you submit:** "We call you within one working day. If you would rather talk now, call 74163 42020."

**Fees and dates:** "Programme fees, batch dates and seats are confirmed directly with MITT — we do not publish a price we cannot stand behind. Nothing is payable to book the test."

**Reviewed line:** `Last reviewed 5 December 2026` (the ACE audit requires a visible reviewed date).

**JSON-LD:** `Course` entries for the four core programmes, reusing the existing pattern on `/training`.

### CTA hierarchy

| Priority | Element | Behaviour | Fallback |
|---|---|---|---|
| 1 | WhatsApp button | `https://wa.me/<number>?text=<urlencoded first line>` | **While `site.whatsapp` is null, do not render a dead button** — render the call button in its place and keep the WhatsApp slot for the day the number exists. One content edit turns it on. |
| 2 | Call | `tel:` from `site.phone` | — |
| 3 | Form | posts to the admissions endpoint | PHP twin on the static host |

Sticky mobile bar (≤640px): Call on the left, "Free trade test" on the right, 44px minimum height, safe-area padding.

---

## 4. Form specification

| Field | Type | Required | Validation | Error message |
|---|---|---|---|---|
| `fullName` | text | yes | 2–80 chars, trimmed | "Please enter your name." |
| `phone` | tel | yes | digits/space/+/-, 10–15 digits after normalisation; must not be all one digit | "Enter a mobile number we can call you on." |
| `trade` | select | yes | one of `structural-welding`, `pipe-welding`, `pipe-fitter`, `structural-fitter`, `not-sure` | "Choose a trade, or pick 'not sure yet'." |
| `experience` | select | no | `none`, `under-1`, `1-3`, `3-plus` | — |
| `when` | select | no | `this-month`, `next-month`, `evenings-only` | — |
| `heard` | select | no | `google`, `whatsapp`, `friend`, `flyer`, `walk-in`, `other` | — |
| `email` | email | no | valid if present | "That email does not look right." |
| `website` | text (honeypot) | must be empty | hidden from AT with `aria-hidden` + `tabindex="-1"` | generic rejection |
| `renderMs` | hidden number | yes | `>= MIN_RENDER_DELAY_MS` (2500) | generic rejection |
| `consent` | checkbox | yes | literal `true`; label links `/privacy` | "Please confirm we may contact you about your enquiry." |

**Rate limit:** 5 requests / 10 min per IP, same in-memory limiter as the enquiry route (documented limitation: single instance, resets on restart).

**Reference:** `MITT-YYMMDD-XXXXXX` using the existing `REFERENCE_PATTERN`.

**Stored record** (`var/admissions/admissions-YYYY-MM.jsonl`, append-only, `0600`, directory `0700`):

```json
{"ref":"MITT-261205-K3M7QA","kind":"admission","fullName":"…","phone":"+91…","trade":"pipe-welding","experience":"1-3","when":"this-month","heard":"google","email":null,"consent":{"version":"2026-12","at":"2026-12-05T09:14:03Z"},"ip":"hashed","ua":"…","createdAt":"2026-12-05T09:14:03Z"}
```

No passport, no Aadhaar, no DOB, no address, no documents. Raw IP is stored only as a salted hash for abuse investigation.

**Response contract (both artifacts):** `201 {ok:true, reference, notified:boolean}` after a durable append; `503` if the store fails (never a false success); `429` with `Retry-After`; `400` with a field map. Staff mail never changes the status code.

---

## 5. Implementation plan

1. **`src/content/admissions.ts`** — all copy (H1, answer block, steps, trade options, CTA labels) in one file, following the repo's content-separation rule.
2. **`src/lib/validation.ts`** — add `ADMISSION_TRADES`, `ADMISSION_EXPERIENCE`, `ADMISSION_WHEN`, `ADMISSION_HEARD` and `admissionSchema`, reusing `HONEYPOT_FIELD`, `MIN_RENDER_DELAY_MS`, `REFERENCE_PATTERN`. Export a `AdmissionFields` type.
3. **`src/components/forms/AdmissionsForm.tsx`** — mirror `EnquiryForm.tsx`: same `FormStatus`, same endpoint switch (`process.env.NEXT_PUBLIC_ENQUIRY_ENDPOINT` family — add `NEXT_PUBLIC_ADMISSIONS_ENDPOINT`), same client-side render timestamp, no client-side validation that the server does not repeat.
4. **`src/app/admissions/page.tsx`** — server component, `metadata` with the title/description above, a 40–60 word answer paragraph directly after the H1, JSON-LD, `lastReviewed`.
5. **`src/app/admissions/thank-you/page.tsx`** — static confirmation; shows the reference from `?ref=` through a client island wrapped in `Suspense` (copy the pattern from `src/app/thank-you/page.tsx`), `robots: {index:false}`. It must say what happens next (a call within one working day) and must not claim an email was sent.
6. **`src/app/api/admissions/route.ts`** — Node artifact only: the same contract as `src/app/api/enquiry/route.ts`.
7. **`public/admission.php` + `public/admission-config.php`** — the static-host twin, contract-identical to `public/enquiry.php`. `admission-config.php` must carry the same SPF/DMARC warning comment and the same "no secret committed" rule.
8. **`scripts/build-static.sh`** — extend the required-file check (line ~77) to `public/admission.php`; add `admission.php` to the artifact assertions at ~107.
9. **`scripts/publish-deploy-branch.sh`, `scripts/deploy-shared.sh`** — add `admission.php` to their required-file lists so a partial deploy fails loudly.
10. **`src/app/training/page.tsx`** — trainee CTA block above the programme list.
11. **`src/app/sitemap.tsx`** — add `/admissions` (keep `.tsx`; see the docblock note).
12. **`src/app/robots.tsx`** — allow `/admissions`; keep `/thank-you` and `/admissions/thank-you` disallowed.
13. **`tests/unit/admissions-schema.test.ts`** — valid/invalid cases, honeypot, render delay, phone normalisation.
14. **`tests/e2e/admissions.spec.ts`** — fill and submit at 320px and 1280px, assert the reference and the thank-you copy.
15. **`tests/php/verify-admission.sh`** — clone of `tests/php/verify-enquiry.sh` pointed at a throwaway lead directory.

---

## 6. Analytics without a third-party script

- Plausible-compatible hook stays gated on `NEXT_PUBLIC_ANALYTICS_DOMAIN`; add one event `admission_submitted` with `{trade, heard}`.
- Because most traffic will land on the **static** artifact where no analytics may be configured, the PHP endpoint appends a per-day counter line to `var/admissions/counters/YYYY-MM-DD.jsonl` (`{source, trade, heard}`). Counting leads by source must never depend on a third-party script loading.
- `/admissions` gets a `?src=` passthrough (`gmb`, `wa`, `flyer`, `qr`) so a poster or a GBP post can be attributed. It is written into `heard` when the visitor does not choose one.

---

## 7. Verification (exact commands)

| Command | Evidence it produces |
|---|---|
| `npx tsc --noEmit` | Types across the new schema, form and routes |
| `npm run lint` | No unused imports, no rule escapes |
| `npm run test` | Unit tests including the new schema |
| `npx playwright test` | Form submit at 320/1280, thank-you reference, no horizontal scroll |
| `npm run build` | Node artifact compiles with `/api/admissions` |
| `npm run build:static` | Static artifact contains `admissions/index.html`, `admission.php`, and refuses to build if either is missing |
| `node scripts/ace-audit.mjs out` | Title length, description length, answer block, reviewed date, JSON-LD |
| `bash scripts/check-boundary.sh` | This repo still cannot reach the internal platform |
| `bash tests/php/verify-admission.sh` | The PHP twin stores, rejects bots, rate-limits and returns the documented codes |
| `npm run preflight` | Site URL, contact email and notification channel are configured |

Then: submit one real enquiry from a phone on mobile data and confirm it appears in the inbox — not just in the JSONL.

---

## 8. Risks and traps

| Risk | Why it bites | Mitigation |
|---|---|---|
| Static export drops the API route | `pageExtensions` narrows to `["tsx"]` in export mode; a `.ts` route silently vanishes | New routes are `.tsx`; the PHP twin is the static path |
| Build ships without the endpoint | A form posting to a missing `admission.php` loses every lead with a 404 | Extend the `build-static.sh` required-file check |
| Mail silently lands in spam | `metkan.in` has no MX/SPF/DKIM/DMARC | Fix DNS first; then set an authenticated SMTP sender; verify by sending to a Gmail and an Outlook account |
| Spam on a public form | Phone number + public POST | Honeypot, 2500 ms render delay, 5/10 min rate limit, generic rejection copy |
| Duplicate leads | Same person submits twice | Match on normalised phone within 24h; keep both rows, mark the second `duplicateOf` |
| The confirmation overstates | Static pages cannot know whether mail was sent | Thank-you says "we will call you", never "we emailed you" |
| Boundary guard trips | New files referencing the internal app | Never import or link the registry; run `check-boundary.sh` |
| DPDP | Contacting people who did not ask to be contacted | Consent checkbox with version + timestamp; the registry outreach is a separate decision (see the campaign pack §11) |

---

## 9. Definition of done

A 22-year-old in Gajuwaka, on a mid-range Android phone, searches "welding course Visakhapatnam", lands on `/admissions`, submits name and number in under a minute, sees a reference, and gets a call the same working day — and the person who calls knows which trade he picked and where he found MITT.
