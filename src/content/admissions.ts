/**
 * Admissions — the trainee side of the site.
 *
 * Every string here is either a facility fact (14 booths, 80% practical, two
 * months) or an honest statement about what happens next. There is deliberately
 * no fee, no batch date and no seat count: those are confirmed by MITT on the
 * phone, and inventing them here would put a number on a page the institute
 * cannot stand behind.
 */

export const TRADES = [
  "structural-welding",
  "pipe-welding",
  "pipe-fitter",
  "structural-fitter",
  "not-sure",
] as const;

export const TRADE_OPTIONS = [
  { value: "structural-welding", label: "Structural welding (1G–4G, stick, MIG)" },
  { value: "pipe-welding", label: "Pipe welding (TIG, 6G)" },
  { value: "pipe-fitter", label: "Pipe fitting" },
  { value: "structural-fitter", label: "Structural fitting / fabrication" },
  { value: "not-sure", label: "Not sure yet — advise me" },
] as const;

export const EXPERIENCE = ["none", "under-1", "1-3", "3-plus"] as const;

export const EXPERIENCE_OPTIONS = [
  { value: "none", label: "No experience" },
  { value: "under-1", label: "Under a year" },
  { value: "1-3", label: "1–3 years" },
  { value: "3-plus", label: "More than 3 years" },
] as const;

export const WHEN = ["this-month", "next-month", "evenings-only"] as const;

export const WHEN_OPTIONS = [
  { value: "this-month", label: "This month" },
  { value: "next-month", label: "Next month" },
  { value: "evenings-only", label: "Evenings only — I work in the day" },
] as const;

export const HEARD = [
  "google",
  "whatsapp",
  "friend",
  "flyer",
  "walk-in",
  "other",
] as const;

export const HEARD_OPTIONS = [
  { value: "google", label: "Google search" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "friend", label: "A friend or family member" },
  { value: "flyer", label: "A flyer or poster" },
  { value: "walk-in", label: "I visited the workshop" },
  { value: "other", label: "Somewhere else" },
] as const;

/** Map a `?src=` value onto a `heard` option. Unknown values stay unknown. */
export function heardFromSource(source: string | null | undefined): string {
  if (!source) return "";
  const value = source.toLowerCase();
  if (value === "gmb" || value === "google") return "google";
  if (value === "wa" || value === "whatsapp") return "whatsapp";
  if (value === "flyer" || value === "qr") return "flyer";
  return "other";
}

export const admissionCopy = {
  title: "Welding & Pipe Fitting Course, Visakhapatnam | MITT",
  description:
    "Two-month welding, pipe fitting and fabrication courses at MITT, Autonagar, Visakhapatnam. 14 booths, 80% hands-on. Book a free practical trade test.",
  eyebrow: "Admissions",
  h1: "Train on 14 booths in Autonagar. Leave with a weld you can prove.",
  /**
   * 40–60 words, plain, and directly after the H1: the block an answer engine
   * can lift verbatim. Counted by the ACE audit, so keep it in range.
   */
  answer:
    "MITT trains welders, pipe fitters and structural fabricators in Autonagar, Visakhapatnam. Core programmes run two months, full-time, with 80% practical work on 14 individual welding booths. Before you enrol, you can take a free practical trade test at the workshop and see exactly where your welding stands.",
  lede: "Five programmes, taught in a working workshop rather than a classroom. Beginners, helpers moving up, working welders and company teams all start the same way: a booth, a plate, and someone who knows what a passing weld looks like.",
  steps: [
    {
      title: "Request a test",
      body: "Your name and a mobile number. Nothing else is required.",
    },
    {
      title: "Weld for 30 minutes",
      body: "On a real booth, with an instructor watching, at a time we agree with you.",
    },
    {
      title: "Get a straight answer",
      body: "A photo of your weld, a one-page skill report, and which batch fits you.",
    },
  ],
  afterSubmit:
    "We call you within one working day. If you would rather talk now, call 74163 42020.",
  feeNote:
    "Programme fees, batch dates and seats are confirmed directly with MITT — we do not publish a price we cannot stand behind. Nothing is payable to book the trade test.",
  formHeading: "Request your free trade test",
  formIntro:
    "Two required fields. Everything else helps us put you in the right batch, but is not needed to send this.",
  formNote:
    "A trade test is not an offer of employment, and MITT does not claim government certification or affiliation. Placement assistance and interview preparation are provided.",
  reviewed: "5 December 2026",
} as const;
