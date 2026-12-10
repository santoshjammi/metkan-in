# Campaign assets — MITT training

These are the marketing artefacts for `/admissions`: the plan, the Google Business and WhatsApp copy, and the printed flyer that points at the page.

They live here, in the website repository, because they describe **this** site. A campaign that drifts from the page it advertises is how a flyer ends up promising a batch date the site never confirms.

| File | What it is |
|---|---|
| `MITT-TRAINING-CAMPAIGN.md` | The full plan: the narrative, three ICPs, the offer ladder, nine ranked channels, the 90-day sequence, a 30-item content matrix, the Trade Test Day run sheet, the weekly scoreboard, and the ten-day start. |
| `LAUNCH-KIT-admissions.md` | The paste-ready pack: Google Business description, services, five posts, Q&A, review scripts, WhatsApp broadcast and status lines (English and Telugu), the week-one calendar. |
| `flyer-a5.html` | Print source. A5, two sides, Telugu headline, QR to `metkan.in/admissions?src=flyer`. |
| `flyer-a5.pdf` | The print artifact (exactly 148 × 210 mm). |
| `assets/qr-admissions-*.png` | QR codes for the flyer, the Google post and WhatsApp — each tagged with a different `?src=` so a lead can be attributed. |
| `assets/preview/` | Rendered previews of the two flyer sides, for review without opening the PDF. |

## Rules that apply to every file here

1. **No fee, batch date, seat count or testimonial** until MITT confirms it in writing. The copy says "confirmed directly with MITT" on purpose.
2. **No certification, affiliation, job or visa guarantee.** MITT has none published, and the competitors' certificates cannot be matched — the campaign sells booth time and a live trade test instead.
3. **The 100,000+ placed figure is the institute's own** and always carries their caveat: *"Placement performance may vary depending on trainee eligibility, skills, experience, employer requirements, and available vacancies."*
4. **Telugu must be read by MITT staff** before it is printed or sent. The lines here are spoken Andhra Telugu, not literary, and a native check costs nothing.
5. **Regenerate the PDF** after editing the HTML — the two are a pair:
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --print-to-pdf=flyer-a5.pdf --no-pdf-header-footer "file://$PWD/flyer-a5.html"`

## What the campaign points at

The conversion mechanism is not the form. It is a free 30-minute practical trade test at the workshop, run monthly. Everything in these files exists to put a person at a booth; enrolment happens in person, after they have seen their own weld.
