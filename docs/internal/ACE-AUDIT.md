# ACE Audit — SEO / AEO / EEAT

**Standard:** every Sai Ameya website must ACE SEO, AEO and EEAT. This is a standing requirement, not a
launch checkbox.

**Tool:** `node scripts/ace-audit.mjs out` — measures the **built HTML**, not source files, because that
is what crawlers and answer engines receive. Exits non-zero on failures.

## Baseline, 1 Nov 2026 (before this pass)

```
FAIL  0
WARN  31   across 10 content pages
```

Four classes of gap, all fixable:

| # | Gap | Pages |
|---|---|---|
| 1 | Title too short to carry keywords (`"About · MITT"` = 12 chars) | 7 |
| 2 | Meta description over 165 chars (truncated in SERPs) | 7 |
| 3 | No visible "reviewed/updated" date (EEAT) | 10 |
| 4 | No 40-60 word answer block near the top (AEO) | 10 |

Also missing: JSON-LD on `/` and `/contact`, and `Course` markup for the five programmes.

## Targets (exact strings — implement verbatim)

### Titles (30-60 chars)

| Route | Title |
|---|---|
| `/` | `Technical Training & Skilled Workforce \| MITT Visakhapatnam` |
| `/for-employers` | `Hire Skilled Tradespeople \| MITT Workforce Coordination` |
| `/capabilities` | `Welding, Pipe Fitting & Fabrication Trades \| MITT` |
| `/training` | `Welding & Pipe Fitting Courses, Visakhapatnam \| MITT` |
| `/our-process` | `How MITT Coordinates Hiring, Step by Step` |
| `/about` | `Metkan Institute for Technical Training, Visakhapatnam` |
| `/contact` | `Submit a Workforce Requirement \| MITT` |
| `/privacy` | `Privacy Notice — MITT Website Data Practices` |
| `/terms` | `Website Terms of Use \| Metkan Institute (MITT)` |

### Descriptions (70-165 chars, unique)

| Route | Description |
|---|---|
| `/` | `MITT trains welders, pipe fitters and fabricators in Visakhapatnam and coordinates skilled-worker screening and interviews for industrial employers.` |
| `/for-employers` | `Send MITT your trades, numbers, site and timeline. We screen candidates, coordinate interviews and support trade testing before you commit.` |
| `/capabilities` | `Welding, pipe fitting, structural fabrication, mechanical support, plumbing and construction trades, with trade-specific testing before interview.` |
| `/training` | `Five programmes in Visakhapatnam: structural welding, pipe welding, industrial pipe fitting, structural fitting and corporate upskilling.` |
| `/our-process` | `Eight stages from requirement to outcome, each with its stated limit. Interview and selection are not deployment, and MITT says so plainly.` |
| `/about` | `Formerly St. Patrick Welding Institute, MITT has trained and placed industrial tradespeople from Autonagar, Visakhapatnam for more than 23 years.` |
| `/contact` | `Tell MITT which trades you need, how many positions, the site and your timeline. One form, optional detail, and a direct answer about what is possible.` |
| `/privacy` | `What the MITT website collects through its enquiry form, why, how long it is kept, who can see it, and how to exercise your rights under the DPDP Act.` |
| `/terms` | `The terms that apply to using the MITT website, including acceptable use, intellectual property and why a submitted enquiry creates no contract.` |

### AEO answer block

Every content page opens with a **40-60 word direct answer** in a plain paragraph immediately after the
H1 — the block an answer engine can lift verbatim. Rules:
- Answer the page's question in the first sentence. No preamble, no "welcome to".
- State facts only from `docs/internal/FACTS-FROM-FLYER.md`. No invented figures.
- One idea per sentence; no dependent clauses chained past 25 words.
- Render it as ordinary visible text (never aria-hidden, never inside a card that JS fills).

Suggested openings (implementer may tighten to hit 40-60 words, but may not add claims):

- `/` — "MITT — Metkan Institute for Technical Training — is a technical training institute in Autonagar, Visakhapatnam. It trains welders, pipe fitters and structural fabricators, screens skilled workers against an employer's requirement, coordinates interviews and supports trade testing before selection."
- `/for-employers` — "To hire through MITT, send four things: the trades you need, the approximate number of positions, the site or project location, and when you need people on site. MITT reviews the requirement, clarifies it, identifies and screens candidates, and coordinates interviews for your team."
- `/capabilities` — "MITT works across welding, pipe fitting, structural fabrication, mechanical and industrial support, plumbing and construction trades. Listing a trade does not mean candidates are available today: availability is confirmed only after MITT reviews a specific employer requirement."
- `/training` — "MITT runs five training programmes from its Visakhapatnam workshop: structural welding, pipe welding mastery, industrial pipe fitting, structural fitting, and corporate upskilling. The four core programmes run two months full-time and accept beginners, working professionals and people upskilling in a new process."
- `/our-process` — "A MITT engagement runs in eight stages: requirement received, requirement clarified, candidates identified and screened, interview coordinated, employer assessment and selection, skill preparation where required, documentation and readiness, and outcome confirmation. Selection is not deployment; a candidate becomes a confirmed join only when the employer confirms it."
- `/about` — "Metkan Institute for Technical Training, formerly St. Patrick Welding Institute, has trained and placed industrial tradespeople from Autonagar, Visakhapatnam for more than 23 years. The institute runs fourteen individual welding booths and a trade-testing facility used by employers to assess practical skill before selection."
- `/contact` — "This form goes to MITT's enquiry review, not to a recruitment queue. Only five details are required — name, organisation, work email, organisation type and consent. Trades, numbers, site location and timeline are optional but make the first reply more useful."
- `/privacy` — "This notice covers the MITT marketing website and its employer enquiry form. It explains what the form collects, why, how long it is kept, who can see it, and how to ask for access, correction or deletion under India's Digital Personal Data Protection Act, 2023."
- `/terms` — "These terms cover use of the MITT informational website. Submitting an enquiry does not create a contract, a placement obligation or a guarantee of workers, training or interviews; service availability varies by trade, employer, assignment and jurisdiction."

### EEAT additions

1. **Visible review date** on every content page: `Last reviewed 1 November 2026`. Add a one-line
   editorial note beside it: "Reviewed periodically; figures are MITT's own published numbers."
2. **Source line under the figures band** (homepage): state plainly that the four numbers come from
   MITT's published capability brochure, so an attributed figure has a named source rather than a vague
   "MITT's published figure".
3. **Entity linking**: `/about` and `/contact` should carry `EducationalOrganization` with
   `address`, `telephone`, `url` — and `ContactPage` on `/contact`. Do **not** add `sameAs` social
   profiles or `aggregateRating`: none exist, and inventing them is exactly what EEAT punishes.

### Structured data to add

| Route | Schema |
|---|---|
| `/` | `EducationalOrganization` (already in the footer set — move/ensure it is emitted once) + `WebSite` |
| `/contact` | `ContactPage` + `EducationalOrganization` reference |
| `/training` | `ItemList` of five `Course` entries: `name`, `description`, `provider` (the Organization), `educationalLevel`, `timeRequired` (P1-P4 only), `teaches` from the key skills |
| `/capabilities` | `Service` with `hasOfferCatalog` listing the seven trade categories |
| `/our-process` | `HowTo` with the eight `HowToStep` entries already rendered on the page |

Rule already in force: **no markup may describe content that is not visibly on the page.**

## Acceptance for this pass

```
node scripts/ace-audit.mjs out   ->   0 FAIL, and:
  - 0 warnings of class "title too short" on content pages
  - 0 warnings of class "description outside 70-165"
  - 0 warnings of class "no visible updated/reviewed date"
  - 0 warnings of class "first paragraph ... answer block"
```

Plus unchanged: `tsc` 0, `lint` 0, 38 Playwright, axe 0 violations, and the claim rules in
`docs/internal/FACTS-FROM-FLYER.md` still hold (no new statistic, certification, testimonial or affiliation).
