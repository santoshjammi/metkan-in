import { describe, expect, it } from "vitest";
import {
  HONEYPOT_FIELD,
  MIN_RENDER_DELAY_MS,
  REFERENCE_PATTERN,
  admissionFieldsSchema,
  admissionSchema,
  isLikelyBot,
  isValidMobile,
  isValidReference,
  parseAdmission,
} from "@/lib/validation";
import { HEARD, TRADES, heardFromSource } from "@/content/admissions";

/** A payload the admissions form actually sends. */
function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    fullName: "Ravi Kumar",
    phone: "98765 43210",
    trade: "pipe-welding",
    experience: "1-3",
    when: "this-month",
    heard: "google",
    email: "ravi@example.com",
    consent: true,
    ...overrides,
  };
}

describe("mobile number rule", () => {
  /*
   * This rule exists twice — here and in public/admission.php — because the
   * public host runs PHP. A number that passes one and fails the other is a
   * lead that silently disappears on the runtime that matters.
   */
  it("accepts an Indian mobile with or without the country code", () => {
    for (const phone of ["9876543210", "98765 43210", "+91 98765 43210", "+919876543210", "09876543210"]) {
      expect(admissionFieldsSchema.safeParse(validPayload({ phone })).success).toBe(true);
    }
  });

  it("rejects numbers too short to call, and repeated digits", () => {
    for (const phone of ["1234567", "123456789", "9999999999", "0000000000"]) {
      expect(admissionFieldsSchema.safeParse(validPayload({ phone })).success).toBe(false);
    }
  });

  it("exposes the same rule the route uses", () => {
    expect(isValidMobile("9876543210")).toBe(true);
    expect(isValidMobile("12345")).toBe(false);
    expect(isValidMobile("1111111111")).toBe(false);
  });
});

describe("admissionFieldsSchema", () => {
  it("accepts a complete, honest submission", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.fullName).toBe("Ravi Kumar");
      expect(parsed.data.trade).toBe("pipe-welding");
      expect(parsed.data.consent).toBe(true);
    }
  });

  it("accepts the minimum: name, phone, trade and consent", () => {
    const parsed = admissionFieldsSchema.safeParse({
      fullName: "Ravi Kumar",
      phone: "9876543210",
      trade: "not-sure",
      consent: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBeUndefined();
      expect(parsed.data.experience).toBeUndefined();
    }
  });

  it("rejects a name that is too short", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload({ fullName: "R" }));
    expect(parsed.success).toBe(false);
  });

  it("rejects a phone containing letters", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload({ phone: "98765abcde" }));
    expect(parsed.success).toBe(false);
  });

  it("rejects a trade outside the published list", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload({ trade: "astronaut" }));
    expect(parsed.success).toBe(false);
  });

  it("accepts a campaign source and keeps it", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload({ src: "gmb" }));
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.src).toBe("gmb");
  });

  it("rejects unknown keys, so nothing rides along unnoticed", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload({ passport: "K1234567" }));
    expect(parsed.success).toBe(false);
  });

  it("rejects consent that was not given", () => {
    const parsed = admissionFieldsSchema.safeParse(validPayload({ consent: false }));
    expect(parsed.success).toBe(false);
  });

  it("treats an untouched optional select as 'not provided'", () => {
    const parsed = admissionFieldsSchema.safeParse(
      validPayload({ experience: "", when: "", heard: "", email: "" }),
    );
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.when).toBeUndefined();
      expect(parsed.data.heard).toBeUndefined();
      expect(parsed.data.email).toBeUndefined();
    }
  });
});

describe("admissionSchema bot traps", () => {
  const renderedAt = Date.now() - MIN_RENDER_DELAY_MS - 1000;

  it("accepts a payload with an empty honeypot and a realistic render age", () => {
    const parsed = admissionSchema.safeParse({
      ...validPayload(),
      [HONEYPOT_FIELD]: "",
      renderedAt,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a filled honeypot", () => {
    const parsed = admissionSchema.safeParse({
      ...validPayload(),
      [HONEYPOT_FIELD]: "http://spam.example",
      renderedAt,
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects a submission rendered too recently", () => {
    const parsed = admissionSchema.safeParse({
      ...validPayload(),
      [HONEYPOT_FIELD]: "",
      renderedAt: Date.now(),
    });
    expect(parsed.success).toBe(false);
  });
});

describe("parseAdmission", () => {
  it("returns field errors keyed by field, never the submitted values", () => {
    const result = parseAdmission({
      ...validPayload({ fullName: "R", phone: "abc" }),
      [HONEYPOT_FIELD]: "",
      renderedAt: Date.now() - MIN_RENDER_DELAY_MS - 1000,
    });

    expect(result.ok).toBe(false);
    if (!result.ok && result.reason === "validation") {
      expect(Object.keys(result.fieldErrors)).toContain("fullName");
      expect(Object.keys(result.fieldErrors)).toContain("phone");
      expect(JSON.stringify(result.fieldErrors)).not.toContain("Ravi");
    }
  });

  it("reports a bot trap as bot_check with no field detail", () => {
    const result = parseAdmission({
      ...validPayload(),
      [HONEYPOT_FIELD]: "bot",
      renderedAt: Date.now(),
    });
    expect(result).toEqual({ ok: false, reason: "bot_check", fieldErrors: {} });
  });

  it("agrees with isLikelyBot on what a bot looks like", () => {
    const bot = { ...validPayload(), [HONEYPOT_FIELD]: "x" };
    expect(isLikelyBot(bot)).toBe(true);
    expect(isLikelyBot(validPayload())).toBe(false);
  });
});

describe("source attribution", () => {
  it("maps the campaign's query values onto published options", () => {
    expect(heardFromSource("gmb")).toBe("google");
    expect(heardFromSource("wa")).toBe("whatsapp");
    expect(heardFromSource("flyer")).toBe("flyer");
    expect(heardFromSource("qr")).toBe("flyer");
  });

  it("falls back to 'other', and stays blank when there is no source", () => {
    expect(heardFromSource("billboard")).toBe("other");
    expect(heardFromSource(null)).toBe("");
    expect(HEARD).toContain(heardFromSource("gmb"));
    expect(TRADES).not.toContain("not-a-trade");
  });
});

describe("references", () => {
  it("accepts an issued reference and rejects a lookalike", () => {
    expect(isValidReference("MITT-261205-K3M7QA")).toBe(true);
    expect(isValidReference("MITT-261205-k3m7qa")).toBe(false);
    expect(isValidReference("MITT-26-K3M7QA")).toBe(false);
    expect(REFERENCE_PATTERN.test("MITT-261205-K3M7QA")).toBe(true);
  });
});
