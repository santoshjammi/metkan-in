"use client";

import { useSearchParams } from "next/navigation";
import { ArrowRight, Phone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/marketing/Section";
import { admissionCopy } from "@/content/admissions";
import { site } from "@/content/site";
import { isValidReference } from "@/lib/validation";

/**
 * The confirmation screen for a trade-test request.
 *
 * The reference is read in the browser, not on the server: this route is
 * prerendered at build time by the static export, where no query string exists.
 * With JavaScript off, the no-reference variant still renders a complete page.
 *
 * It never claims an email was sent, because none is.
 */

export function AdmissionThankYouView({ reference }: { reference: string | null }) {
  return (
    <Section tone="dark" aria-labelledby="admission-thanks-heading" className="pt-28 md:pt-32">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="eyebrow text-steel-hi">
            <span aria-hidden="true" className="h-px w-8 bg-copper" />
            Trade test
          </p>

          <h1
            id="admission-thanks-heading"
            className="mt-5 max-w-[20ch] font-display text-[clamp(2.1rem,4.2vw,3.2rem)] font-medium leading-[1.05] tracking-[-0.03em] text-ivory"
          >
            {reference ? "Your trade test is requested." : "Thank you."}
          </h1>

          <p className="copy mt-6 max-w-[52ch] text-ivory/85">
            {reference
              ? "We have your details. Someone from MITT will call you within one working day to agree a time for you to weld on a booth."
              : "If you just sent a request, it has been stored and MITT will call you. This link carries no reference, so this page cannot confirm a specific submission."}
          </p>

          {reference ? (
            <div className="mt-9 border-y border-line py-6">
              <p className="text-[0.75rem] uppercase tracking-[0.16em] text-steel-hi">Your reference</p>
              <p className="mt-3 select-all font-display text-[1.375rem] font-medium tracking-[0.04em] text-ivory tabular-nums">
                {reference}
              </p>
              <p className="meta mt-3 max-w-[46ch] text-steel-hi">
                Quote this if you call. No email confirmation is sent — this page is your record.
              </p>
            </div>
          ) : null}

          <div className="mt-9 border-y border-line py-6">
            <p className="meta text-steel-hi">Would rather not wait for the call?</p>
            <a
              href={site.phone.href}
              className="mt-3 inline-flex min-h-[44px] items-center gap-3 font-display text-[1.25rem] font-medium text-ivory underline decoration-copper/40 underline-offset-4 hover:decoration-copper-hi"
            >
              <Phone aria-hidden="true" size={18} strokeWidth={1.6} />
              {site.phone.display}
            </a>
          </div>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button href="/training" size="lg">
              Read about the programmes
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.6} />
            </Button>
            <Button href="/" variant="secondary" size="lg">
              Back to home
            </Button>
          </div>

          <p className="meta mt-8 max-w-[56ch] text-steel-hi">{admissionCopy.feeNote}</p>
        </div>
      </div>
    </Section>
  );
}

/** Reads `?ref=` in the browser; renders the complete page when there is none. */
export function AdmissionThankYouReference() {
  const params = useSearchParams();
  const raw = params.get("ref");
  return <AdmissionThankYouView reference={isValidReference(raw) ? raw : null} />;
}
