"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import {
  admissionCopy,
  EXPERIENCE_OPTIONS,
  HEARD_OPTIONS,
  heardFromSource,
  TRADE_OPTIONS,
  WHEN_OPTIONS,
} from "@/content/admissions";
import { track } from "@/lib/analytics";
import {
  HONEYPOT_FIELD,
  REFERENCE_PATTERN,
  admissionFieldsSchema,
  type EnquiryFieldErrors,
} from "@/lib/validation";
import { FormStatus, type FormStatusItem } from "./FormStatus";

/**
 * Where the form posts — fixed at BUILD time, exactly like the enquiry form:
 *  - Node server build:            /api/admissions
 *  - Static export (Hostinger):    /admission.php, set by scripts/build-static.sh
 */
const ADMISSION_ENDPOINT =
  process.env.NEXT_PUBLIC_ADMISSION_ENDPOINT || "/api/admissions";

interface FormValues {
  fullName: string;
  phone: string;
  trade: string;
  experience: string;
  when: string;
  heard: string;
  email: string;
  consent: boolean;
}

const EMPTY_VALUES: FormValues = {
  fullName: "",
  phone: "",
  trade: "",
  experience: "",
  when: "",
  heard: "",
  email: "",
  consent: false,
};

const FIELD_ORDER: (keyof FormValues)[] = [
  "fullName",
  "phone",
  "trade",
  "experience",
  "when",
  "heard",
  "email",
  "consent",
];

const FIELD_LABELS: Record<string, string> = {
  fullName: "Your name",
  phone: "Mobile number",
  trade: "Trade",
  experience: "Experience",
  when: "When you can start",
  heard: "How you heard about us",
  email: "Email (optional)",
  consent: "Consent",
  form: "This form",
};

function summaryItems(errors: EnquiryFieldErrors): FormStatusItem[] {
  return FIELD_ORDER.filter((key) => errors[key]).map((key) => ({
    id: key,
    label: FIELD_LABELS[key] ?? key,
    message: errors[key] ?? "",
  }));
}

const GENERIC_FAILURE =
  "Something went wrong on our side and your request was not sent. Please try again — if it keeps failing, call MITT on 74163 42020.";

export function AdmissionsForm() {
  const router = useRouter();

  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<EnquiryFieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  /** Set on mount only: an SSR timestamp would make every real submission look automated. */
  const renderedAt = useRef<number>(0);
  useEffect(() => {
    renderedAt.current = Date.now();

  }, []);

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setAttempted(true);

    /*
     * Attribution without `useSearchParams`: a boundary around a stateful form
     * renders its fallback into the static HTML as well, producing two forms
     * with the same ids. Reading `?src=` at submit time needs neither.
     */
    const fromQuery =
      typeof window === "undefined"
        ? ""
        : heardFromSource(new URLSearchParams(window.location.search).get("src"));
    const candidate = { ...values, heard: values.heard || fromQuery };
    const parsed = admissionFieldsSchema.safeParse(candidate);

    if (!parsed.success) {
      const nextErrors: EnquiryFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key !== "string" || nextErrors[key]) continue;
        nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setAlert(null);
      track("enquiry_rejected", { reason: "client_validation" });
      const first = FIELD_ORDER.find((key) => nextErrors[key]);
      if (first) document.getElementById(first)?.focus();
      return;
    }

    setErrors({});
    setAlert(null);
    setSubmitting(true);

    try {
      const response = await fetch(ADMISSION_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          /*
           * `heard` is what the visitor chose; `src` is where the link came
           * from. Both travel, because they disagree exactly when a flyer QR
           * lands on a Google-post URL — and the disagreement is the useful part.
           */
          src:
            typeof window === "undefined"
              ? null
              : new URLSearchParams(window.location.search).get("src"),
          [HONEYPOT_FIELD]: honeypot,
          renderedAt: renderedAt.current,
        }),
      });

      if (response.status === 201) {
        const body: unknown = await response.json().catch(() => null);
        const reference =
          typeof body === "object" && body !== null && "reference" in body
            ? (body as { reference?: unknown }).reference
            : undefined;

        if (typeof reference === "string" && REFERENCE_PATTERN.test(reference)) {
          track("enquiry_submitted");
          router.push(`/admissions/thank-you?ref=${encodeURIComponent(reference)}`);
          return;
        }

        setAlert(GENERIC_FAILURE);
        return;
      }

      if (response.status === 400) {
        const body: unknown = await response.json().catch(() => null);
        const fields =
          typeof body === "object" && body !== null && "fields" in body
            ? (body as { fields?: unknown }).fields
            : undefined;

        if (fields && typeof fields === "object" && !Array.isArray(fields)) {
          const nextErrors: EnquiryFieldErrors = {};
          for (const [key, message] of Object.entries(fields)) {
            if (typeof message === "string") nextErrors[key] = message;
          }
          setErrors(nextErrors);
          const first = FIELD_ORDER.find((key) => nextErrors[key]);
          if (first) document.getElementById(first)?.focus();
          return;
        }

        setAlert("This submission was not accepted. Please reload the page and try again.");
        return;
      }

      if (response.status === 429) {
        setAlert("Too many requests from this connection. Please wait a few minutes, or call MITT.");
        return;
      }

      if (response.status === 503) {
        setAlert(
          "Your request could not be saved, so it was not sent — nothing has been recorded. Please try again, or call MITT on 74163 42020.",
        );
        return;
      }

      setAlert(GENERIC_FAILURE);
    } catch {
      setAlert("We couldn't reach the server, so your request was not sent. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const consentError = errors.consent;

  return (
    <form id="admissions-form" onSubmit={handleSubmit} noValidate aria-busy={submitting} className="relative">
      <FormStatus items={attempted ? summaryItems(errors) : []} alert={alert} />

      <div className="mt-8 flex flex-col gap-6">
        <Field id="fullName" label="Your name" required error={errors.fullName}>
          {(control) => (
            <Input
              {...control}
              name="fullName"
              autoComplete="name"
              value={values.fullName}
              onChange={(event) => setField("fullName", event.target.value)}
              disabled={submitting}
            />
          )}
        </Field>

        <Field
          id="phone"
          label="Mobile number"
          required
          hint="We call this number. WhatsApp is fine too."
          error={errors.phone}
        >
          {(control) => (
            <Input
              {...control}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="98765 43210"
              value={values.phone}
              onChange={(event) => setField("phone", event.target.value)}
              disabled={submitting}
            />
          )}
        </Field>

        <Field id="trade" label="Which trade?" required error={errors.trade}>
          {(control) => (
            <Select
              {...control}
              name="trade"
              value={values.trade}
              onChange={(event) => setField("trade", event.target.value)}
              disabled={submitting}
            >
              <option value="">Select one</option>
              {TRADE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="experience" label="Experience" error={errors.experience}>
            {(control) => (
              <Select
                {...control}
                name="experience"
                value={values.experience}
                onChange={(event) => setField("experience", event.target.value)}
                disabled={submitting}
              >
                <option value="">Not specified</option>
                {EXPERIENCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Field id="when" label="When can you start?" error={errors.when}>
            {(control) => (
              <Select
                {...control}
                name="when"
                value={values.when}
                onChange={(event) => setField("when", event.target.value)}
                disabled={submitting}
              >
                <option value="">Not decided</option>
                {WHEN_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <Field id="heard" label="How did you hear about MITT?" error={errors.heard}>
          {(control) => (
            <Select
              {...control}
              name="heard"
              value={values.heard}
              onChange={(event) => setField("heard", event.target.value)}
              disabled={submitting}
            >
              <option value="">Not specified</option>
              {HEARD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="email" label="Email (optional)" error={errors.email}>
          {(control) => (
            <Input
              {...control}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={values.email}
              onChange={(event) => setField("email", event.target.value)}
              disabled={submitting}
            />
          )}
        </Field>

        <div className="flex min-h-[44px] items-start gap-3 border-t border-line pt-8">
          <Checkbox
            id="consent"
            name="consent"
            checked={values.consent}
            onChange={(event) => setField("consent", event.target.checked)}
            disabled={submitting}
            aria-required
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? "consent-error" : undefined}
          />
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="consent"
              required
              className="cursor-pointer text-[0.875rem] font-normal leading-relaxed"
            >
              MITT may call or message me about this request. I have read the{" "}
              <Link
                href="/privacy"
                className="text-copper-hi underline decoration-copper/50 underline-offset-[0.25em] hover:decoration-copper-hi"
              >
                privacy notice
              </Link>
              .
            </Label>
            {consentError ? (
              <p id="consent-error" className="text-xs font-medium leading-relaxed text-copper-hi">
                <span className="sr-only">Error: </span>
                {consentError}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="meta max-w-[40ch] text-steel-hi">{admissionCopy.afterSubmit}</p>

          <Button type="submit" size="lg" disabled={submitting} aria-disabled={submitting} className="w-full shrink-0 sm:w-auto">
            {submitting ? (
              <>
                <Loader2 aria-hidden="true" size={16} strokeWidth={1.8} className="motion-safe:animate-spin" />
                Sending&hellip;
              </>
            ) : (
              <>
                Request my trade test
                <ArrowRight aria-hidden="true" size={16} strokeWidth={1.6} />
              </>
            )}
          </Button>
        </div>

        <p className="meta max-w-[62ch] text-steel-hi">{admissionCopy.formNote}</p>
      </div>

      {/* Honeypot: off-screen, outside the tab order, hidden from assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
        <label htmlFor={HONEYPOT_FIELD}>Website</label>
        <input
          id={HONEYPOT_FIELD}
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
        />
      </div>
    </form>
  );
}
