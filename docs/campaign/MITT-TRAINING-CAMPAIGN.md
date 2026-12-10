# MITT Training Campaign — Fill the Batches

**Prepared:** 2026-12-05 · **Owner:** Sai Ameya Technologies LLP for MITT
**Status:** strategy approved for execution; four owner inputs outstanding (see §11).
**Rule for every person using this document:** if a number is not in this file with a source, it is not published. The institute's own figures are attributed as the institute's.

---

## 1. Where MITT stands today (measured, not assumed)

| Item | State | Source |
|---|---|---|
| Website | Live at `https://metkan.in`, static Next.js export on Hostinger | HTTP 200, 2026-12-05 |
| Its audience | Employers only — every CTA is "Discuss Your Workforce Requirement" | `website/src/content/site.ts:79` |
| Trainee path | **None.** No admission form, no WhatsApp link (`whatsapp: null`, site.ts:65), no fee or batch information | site.ts:65, `validation.ts:43` |
| Lead delivery | Domain has no MX, SPF, DKIM or DMARC; form mails from `website@metkan.in` to a Gmail inbox — expect spam filtering | `public/enquiry-config.php` |
| Measurement | No analytics enabled; no lead counters by source | `NEXT_PUBLIC_ANALYTICS_DOMAIN` unset |
| Google Business Profile | **Exists** — "Metkan Institute For Technical Training", Training center, 5.0, correct phone, website, photos — but almost no reviews and no posts | Google Maps, 2026-12-05 |
| Other presence | No YouTube, no Instagram, no JustDial/IndiaMART/Sulekha listing found | web search, 2026-12-05 |
| Brand search | "MITT" resolves to a Canadian college; "Metkan" to a Turkish HVAC firm | web search |
| Warm database | 8,435 candidates imported from MITT's own recruitment workbooks; 6,686 reachable by phone | `worker-registry-mvp/dataset/work/full/load/candidate.csv`, `candidate_contact.csv` |

Competitors: Human Weld (hostel, AC classrooms, online admission, strong SEO), Kannan Enterprises (20,000 sq ft, 200 trade tests/day), MSME Technology Centre, SDI Vizag (HPCL-backed), and NCVT private ITIs that can advertise government certification. **MITT cannot advertise certification.** That is the constraint the campaign is built around, not against.

---

## 2. The narrative

> **You don't need a certificate. You need a weld that passes.**
> Two months. 14 booths. 80% hands-on. Walk out able to pass a weld test in front of an employer.

Telugu, for spoken and WhatsApp use: **"సర్టిఫికెట్ కాదు — పాస్ అయ్యే వెల్డ్ కావాలి."** (Have MITT staff read every Telugu line before it is sent or printed.)

Why this framing: MITT's one non-copyable asset is workshop time — 14 individual booths and 80% practical training — plus trade-testing equipment employers already trust. A certificate can be bought; a passing weld cannot. Every asset in this campaign says that one thing.

Search-facing line, for titles and the Google Business description:
**"Welding & pipe-fitting training in Autonagar, Visakhapatnam — formerly St. Patrick Welding Institute."**
The old name carries 23 years of local recall and is the only searchable term MITT owns that a Canadian college does not.

---

## 3. Who this is sold to

| # | Segment | Where they are | Trigger that makes them act this month | Will not accept | Disqualifier |
|---|---|---|---|---|---|
| 1 | Young entrant, 18–28, ITI dropout or shop helper | Gajuwaka, Anakapalle, Pendurthi, Autonagar, Steel Plant township | A friend got a Gulf offer; a helper wage that has not moved in two years | A course that costs money and teaches nothing he can show | Wants office work, or cannot attend full-time for two months |
| 2 | **Working welder with Gulf experience who keeps failing a 6G/TIG test** | Anywhere in north AP; already in the registry | A test failure, a returned friend, an agent asking for a "6G certificate" | Beginners' pace; being taught what he already knows | No phone, or no willingness to attend evenings |
| 3 | Fabrication employer / manpower agency | Autonagar estates, Gangavaram and port contractors, shipyard subcontractors | A site deadline with no tested fitters available | Trainees presented as certified | Wants free labour or unpaid "training" |

### Segment 2 is the one that fills rooms first

From the imported registry (`dataset/work/full/load/`):

| Measure | Count | Reachable by phone |
|---|---|---|
| Candidates with **any Gulf experience** | 4,460 | **4,254** |
| Primary trade = **welding** | 3,349 | **2,892** |
| Fitters | 845 | — |
| Helpers + riggers | 1,645 | — |
| Reached **medical** stage | 1,685 | 1,341 |
| Reached **visa** stage | 991 | 859 |
| **Hold / drop** (pipeline stalled) | 460 | **406** |

These are people who already wanted industrial work, were already processed by MITT, and in 406 cases had their file stall. They do not need a two-month beginner course; they need a test they can pass. That is the fastest revenue in the business and it produces the proof that sells the beginner batches.

---

## 4. The conversion mechanism: Trade Test Day

Nothing in this campaign asks a stranger to buy a course online. Everything asks for one free visit.

**What the candidate gets:** 30–40 minutes on a real booth, a weld they made, a photo of it, a one-page skill-gap sheet (what passed, what failed, what to fix), and a straight answer about which batch fits.

**What MITT gets:** a named, phone-verified person who has physically turned up, and consent to follow up.

**Run sheet — one Saturday a month, 9:00–13:00**

| Time | Who | What |
|---|---|---|
| 08:30 | Staff | Two booths reserved, plates/pipe cut, PPE laid out, register printed, consent forms |
| 09:00–12:30 | Instructor + 1 assistant | Each candidate: 10 min briefing, 15 min welding, 10 min inspection and scoring, 5 min photo + gap sheet |
| 12:30–13:00 | Owner or senior instructor | Group walk-through of the 14 booths and the two-month programme; fee and batch date stated once, plainly |
| Same day | Staff | Every attendee gets one WhatsApp message with their photo, the gap sheet and the next batch date |

**Capacity:** 12–16 candidates per event with two booths. That is a full batch's worth of qualified people per month for near-zero cost.

**Non-negotiable:** the test is free, the answer is honest, and no one is pressured to enrol on the day.

---

## 5. Offer ladder

| Rung | Offer | What is included | Price | How it is sold |
|---|---|---|---|---|
| 0 | **Free trade test / skill assessment** | 30–40 min on a booth, photo of the weld, skill-gap sheet, batch advice | Free | Every channel points here |
| 1 | **Core programme** (Structural Welding / Pipe Welding / Pipe Fitter / Structural Fitter) | 2 months full-time, 80% practical, 14 booths, career support, alumni network | **OWNER INPUT REQUIRED** — plus seat-hold deposit | In person, after the test |
| 2 | **6G/TIG test-prep sprint** for working welders | 3 weeks, evenings, test-condition practice, mock test on MITT's equipment | **OWNER INPUT REQUIRED** — priced against the wage jump, not against rung 1 | By phone, to segment 2 |
| 3 | **Employer cohort + paid trade testing** | Trained and tested to the employer's procedure; they interview only the ones who pass | **OWNER INPUT REQUIRED** — per candidate | One-to-one, B2B |

Pricing logic for the owner to apply: rung 2 should cost roughly what the candidate expects to gain in the first month of a better wage, because that is the comparison he will make. Rung 1 should be priced against the local NCVT ITI alternative, and the honest differentiator is booth hours, not years.

---

## 6. Channels, ranked by what they will actually produce

| # | Channel | Job | Cost | First action | Signal it worked |
|---|---|---|---|---|---|
| 1 | **Google Business Profile** | Capture "welding course near me" | Free | 20 real photos, 5 services with prices marked "call to confirm", 3 posts, 10 review asks | Direction requests, calls, "found you on Google" |
| 2 | **WhatsApp** | Where this audience actually replies | Free | One dedicated business number; click-to-chat on every page; status 3×/week | Chats started, test bookings |
| 3 | **Registry re-engagement** | Fill Trade Test Day with warm people | Free (staff time) | 60 calls/week from the 2,892 welders + 406 hold/drop | Bookings per 100 calls |
| 4 | **YouTube Shorts / Reels** | Make the workshop visible | Free | One filming day → 10 clips, 3/week, Telugu with English captions | Views are not the KPI; profile visits and DMs are |
| 5 | **Alumni referral** | Cheapest trust there is | ₹0–500 per referral | Call 20 alumni; ask for one name each | Referred walk-ins |
| 6 | **Physical, in Telugu** | Autonagar, ITI boards, auto stands | ~₹3–5k print | A5 flyer + ITI poster with QR to WhatsApp | QR scans, calls |
| 7 | **Directories** (JustDial, IndiaMART, Sulekha) | Presence, some leads | ₹0 listing; paid leads later | Free listings only, until the phone is answered reliably | Lead quality, not lead count |
| 8 | **Paid** (Meta/Google, ₹300–500/day, geo-fenced Vizag + north AP) | Amplify what already converts | ₹9–15k/month | Only after 20+ organic walk-ins and a known walk-in→enrol rate | Cost per walk-in < ₹300 |
| 9 | **B2B outreach** | Employer-funded cohorts, paid trade testing | Free | 20 named accounts, one email + one call each | Quotes issued |

**Rule:** never run two new channels in the same week. Two people cannot service five channels and the leads rot.

---

## 7. 90-day sequence

| Phase | Weeks | Focus | Exit test |
|---|---|---|---|
| 0 — Fix | 1 | Trainee path live, DNS/mail fixed, WhatsApp number connected, lead counters on | A stranger can request a test from a phone and staff hear about it within the hour |
| 1 — Harvest | 2–4 | GBP activation, registry calls, alumni asks, flyers, **Trade Test Day #1** | 12+ attended, 5+ enrolments, first 5 reviews |
| 2 — Create | 5–8 | Shorts 3×/week, 3 SEO pages, **Trade Test Day #2**, first B2B quotes | 20+ attended, cost per walk-in known per channel |
| 3 — Scale | 9–12 | Double the one channel that produced enrolments; add paid only if the maths clears | Batch #2 filled before it starts |

Week by week: W1 fix · W2 GBP + calls · W3 flyers + calls · W4 **TTD #1** · W5 publish first Shorts · W6 SEO pages + B2B emails · W7 calls + referral push · W8 **TTD #2** · W9 review week: keep two channels, kill the rest · W10–11 paid test (₹300/day) if cost per walk-in is known · W12 **TTD #3** and batch #2 confirmed.

---

## 8. Content matrix (30 items)

| # | Idea | Pillar | Format | One job | CTA | Lang |
|---|---|---|---|---|---|---|
| 1 | A 6G root pass, close-up, sparks | Solution | Short | Prove the skill level taught | Book the free test | TE |
| 2 | Pan across the 14 booths | Proof | Short | Show scale nobody else has locally | Visit the workshop | TE |
| 3 | Instructor fixes a bead: "this 2 mm fails the test" | Problem | Short | Name the reason people fail | Free test | TE |
| 4 | TIG walk-the-cup, slow motion | Solution | Short | Make TIG look learnable | Free test | EN |
| 5 | A student's first weld vs week 8 | Proof | Short | Show progress in 8 weeks | Next batch date | TE |
| 6 | Pipe fitter reading an isometric drawing | Solution | Short | Show fitters are thinkers, not helpers | Pipe fitter course | EN |
| 7 | "We don't sell certificates" — instructor to camera | Conversion | Short | Own the constraint | Free test | TE |
| 8 | PPE, ventilation, safe workshop | Proof | Short | Answer the mother's question | Visit | TE |
| 9 | Alumnus on site (with written consent) | Proof | Short | Show the destination | Ask about batches | TE |
| 10 | Trade Test Day invitation | Conversion | Short | Fill the date | Book Saturday | TE |
| 11 | "Welding course in Visakhapatnam" | Problem | SEO page | Rank for the money phrase | Request a test | EN |
| 12 | "6G pipe welding training in Visakhapatnam" | Solution | SEO page | Catch the upskiller | Call about the sprint | EN |
| 13 | "Pipe fitter course Visakhapatnam" | Solution | SEO page | Second trade, same funnel | Request a test | EN |
| 14 | "TIG welding course Vizag" | Solution | SEO page | Catch the process-specific search | Request a test | EN |
| 15 | "Trade testing for welders, Visakhapatnam" | Proof | SEO page | B2B entry point | Employer enquiry | EN |
| 16 | "What a welding course costs in Visakhapatnam — and what you get" | Conversion | SEO page | Honest answer to the fee search | Call for the current fee | EN |
| 17 | Monday: weld close-up + next test date | Conversion | Status | Keep the date in front of people | Reply "TEST" | TE |
| 18 | Wednesday: graduate at site | Proof | Status | Social proof | Ask about the next batch | TE |
| 19 | Friday: seats left in the batch | Conversion | Status | Scarcity that is true | Call today | TE |
| 20 | Sunday: batch start date | Conversion | Status | Deadline | Reserve a seat | TE |
| 21 | A5 flyer: "6G test fail? Three weeks to fix it." | Problem | Flyer | Catch working welders at the estate gate | QR → WhatsApp | TE |
| 22 | ITI notice-board poster | Problem | Poster | Catch school-leavers | QR → WhatsApp | TE |
| 23 | Auto-stand card, Gajuwaka route | Problem | Card | Local repetition | Call | TE |
| 24 | Employer one-pager: trained and trade-tested cohort | Proof | Print/PDF | B2B credibility | Book a call | EN |
| 25 | Incoming enquiry: first 30 seconds | Conversion | Phone script | Convert a call into a booking | Book Saturday | TE/EN |
| 26 | Registry call: "your file is on hold" | Conversion | Phone script | Re-open 406 stalled files | Book Saturday | TE |
| 27 | Alumni ask: "who else should be here?" | Proof | Phone script | One referral per call | Referral booked | TE |
| 28 | Local Facebook job/ITI group post | Problem | Community | Reach where they already talk | Comment/DM | TE |
| 29 | JustDial / IndiaMART listing copy | Conversion | Listing | Presence at the moment of search | Call | EN |
| 30 | Google Business post: "Free trade test this Saturday" | Conversion | GBP post | Surface in Maps | Directions/Call | EN |

### Filming day — 10 Shorts from one session

Equipment: one phone, one tripod, shop lights plus daylight, one instructor, two trainees. Shoot in this order and shoot vertical.

1. Booths wide shot, slow walk down the aisle.
2. Close-up: arc start, first sparks.
3. Instructor's hands adjusting a torch angle.
4. Over-shoulder: grinding a joint before welding.
5. TIG close-up, slow motion, 5 seconds.
6. Pipe joint being fitted and tacked.
7. Instructor holds up a failed weld and explains the flaw.
8. Trainee inspects his own bead with a gauge.
9. Wide shot of the full workshop with everyone working.
10. Instructor to camera: "శనివారం ఉచిత టెస్ట్. మీ వెల్డ్ మీరే చూడండి." (Saturday, free test. See your own weld.)

Publish 3 per week. No music over the instructor's voice. Caption every clip in Telugu, subtitle in English.

---

## 9. Outreach templates

**A. Registry re-engagement (WhatsApp, service-framed, under 60 words)**

> Namaste {name} garu, MITT (formerly St. Patrick Welding Institute), Autonagar. Your welding file is with us{ — it was on hold, / and you have Gulf experience}. We are running a **free welding trade test this Saturday** — you weld, we score it, you get the report. No fee, no obligation. Reply YES and I will book your slot. — {staff name}, 74163 42020. Reply STOP to opt out.

Telugu: **"నమస్తే {name} గారు, MITT (గతంలో సెయింట్ ప్యాట్రిక్ వెల్డింగ్ ఇన్‌స్టిట్యూట్), ఆటోనగర్. మీ వెల్డింగ్ ఫైల్ మా దగ్గర ఉంది. ఈ శనివారం ఉచిత వెల్డింగ్ టెస్ట్ — మీరు వెల్డ్ చేయండి, మేము స్కోర్ చేస్తాం, రిపోర్ట్ ఇస్తాం. ఫీజు లేదు. YES అని పంపండి. — {staff name}, 74163 42020."**

**B. Phone script — incoming enquiry (first 30 seconds)**

> "MITT, Autonagar. Welding and pipe fitting training — are you calling about the course or about the trade test?" → four questions: which trade, any experience, can you attend full-time for two months, when can you come for the free test? → "Bring nothing. Come Saturday at 10, we will put you on a booth for half an hour."

**C. Trade Test Day announcement (WhatsApp broadcast + status)**

> **Free welding trade test — this Saturday, 10 AM, MITT Autonagar.** 30 minutes on a real booth, your weld photographed, a skill report in your hand, and a straight answer on which batch fits you. 12 slots only. Call 74163 42020 to book. No fee.

**D. No-show re-book**

> "You missed Saturday's test — no problem. Next one is {date}. Shall I keep a slot at 10 or 11?" Do not scold, do not discount.

**E. Alumni referral**

> "You trained with us in {year}. We are filling a batch now. Is there one person you would send here — a helper or a younger brother who wants to weld? Send me his number, and both of you get {incentive, owner to decide}."

**F. Employer B2B email**

> Subject: Trained, trade-tested welders and fitters — Visakhapatnam
> "We train and trade-test welders and pipe fitters at our Autonagar workshop on 14 booths. For {employer}, we can run a cohort to your procedure and present only the candidates who pass the test, so your supervisors interview against a known standard instead of a CV. We also test candidates you already have. MITT has trained tradespeople in Visakhapatnam for over 23 years, formerly as St. Patrick Welding Institute. Can we send a one-page capability note and a test report sample?"

---

## 10. Scoreboard and weekly loop

| KPI | Definition | Where it comes from |
|---|---|---|
| Enquiries by source | Count per channel per week | Lead JSONL `source` field / GBP calls |
| Walk-ins booked | Named people with a date | Register sheet |
| Walk-ins attended | Turned up | Register signature |
| Trade tests done | Tests scored | Gap sheets |
| Enrolments | Deposits or seats confirmed | Owner's ledger |
| Batch fill % | Seats taken ÷ seats offered | Owner's ledger |
| Cost per walk-in | Channel spend ÷ walk-ins | Spend sheet ÷ register |

Friday, 30 minutes: fill the table, name the channel that produced the most enrolments, name the one that produced none. **Decide-next rule:** double the winner; give a new channel three weeks before judging; kill anything with zero walk-ins after three weeks; if all channels are flat, the offer or the price is wrong — change that before spending more.

No views, likes, followers or impressions appear on this scoreboard.

---

## 11. Owner inputs required before anything is sent

1. **Fee** for each core programme, and the seat-hold deposit.
2. **Next batch start date, seats, timings** — and whether an evening batch can run.
3. **A dedicated WhatsApp Business number** (not a personal number).
4. **Who answers a lead, and within what time** — so the site and the templates can state it truthfully.
5. **Will MITT run the 3-week 6G/TIG test-prep sprint?** (Segment 2 is 4,254 reachable people; this is the fastest fill.)
6. **May we contact the registry numbers**, service-framed and with opt-out — or does this need a consent round first?
7. **Hostel or accommodation available?** If not, outreach must stay within daily-commute distance.

---

## 12. Anti-claims — never say these

| Never | Say instead |
|---|---|
| "Guaranteed job" / "100% placement" | "Placement assistance and interview preparation" |
| "We will get you a Gulf visa" | "We prepare you for the trade test employers use" |
| "Government certified" / "NCVT" / "NSDC" | "Practical training and a trade-test report" — and nothing else |
| "100,000 placed" as a promise | "MITT states it has placed 100,000+ candidates overseas" **plus** their caveat: "Placement performance may vary depending on trainee eligibility, skills, experience, employer requirements, and available vacancies." |
| "One of the best institutes" as our claim | "MITT states that it is one of the oldest technical training institutes in Autonagar" |
| "Free course" | "Free trade test. Course fees confirmed directly with MITT." |
| "Certified welders available" (to employers) | "Trained and trade-tested candidates, assessed against your procedure" |
| "Limited seats" when it is not true | State the real number |
| Testimonials before consent | Nothing until written consent exists |
| "MITT Canada" ambiguity in ads | Always "MITT — Metkan Institute, Autonagar, Visakhapatnam" |

---

## 13. Next ten days

| Day | Action | Owner |
|---|---|---|
| 1 | Answer the seven inputs in §11 | Santosh / MITT owner |
| 1–2 | Add MX, SPF, DKIM, DMARC for `metkan.in`; point enquiries at a monitored inbox; submit a real test enquiry and confirm it lands | Engineering |
| 2–4 | Ship the trainee path (design: `../designs/trainee-funnel.md`) | Engineering |
| 4 | Google Business Profile: 20 photos, services, 3 posts, first 10 review asks | MITT staff |
| 5 | Filming day — 10 clips | MITT + agency |
| 6 | 60 registry calls begin; alumni referral calls begin | MITT staff |
| 7 | Announce Trade Test Day #1 on WhatsApp, GBP and status | MITT staff |
| 8–9 | Publish first 3 Shorts; print 500 Telugu flyers | Agency |
| 10 | **Run Trade Test Day #1**; score every candidate; message every attendee the same evening | MITT |

The only number that matters at the end of day ten: **how many people stood at a booth.**
