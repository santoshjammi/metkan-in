import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { CTABand } from "@/components/marketing/CTABand";
import { PageHero } from "@/components/marketing/PageHero";
import { Section } from "@/components/marketing/Section";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { JsonLd } from "@/components/seo/JsonLd";
import { AdmissionsForm } from "@/components/forms/AdmissionsForm";
import { admissionCopy } from "@/content/admissions";
import { programmes } from "@/content/programmes";
import { site } from "@/content/site";
import { breadcrumbJsonLd, buildMetadata, courseListJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: admissionCopy.title,
  description: admissionCopy.description,
  path: "/admissions",
  absoluteTitle: true,
});

/**
 * The trainee page: the only route on this site written for a person who wants
 * to learn a trade rather than hire one. Fees and batch dates are deliberately
 * absent — they are confirmed on the phone, and a number here would be a number
 * MITT could not stand behind.
 */
export default function AdmissionsPage() {
  return (
    <>
      <JsonLd
        id="admissions-breadcrumb"
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Admissions", path: "/admissions" },
        ])}
      />
      <JsonLd id="admissions-courses" data={courseListJsonLd()} />

      <PageHero
        eyebrow={admissionCopy.eyebrow}
        title={admissionCopy.h1}
        answer={admissionCopy.answer}
        reviewed
        reviewedLabel={`Last reviewed ${admissionCopy.reviewed}`}
        lede={admissionCopy.lede}
        cta={{ label: "Request a free trade test", href: "#request" }}
        secondary={{ label: "See the five programmes", href: "/training" }}
        meta={{
          label: "On this page",
          items: ["How it works", "Request a trade test", "What we do not claim"],
        }}
      />

      {/* -- 01 -- How it works ------------------------------------------- */}
      <Section tone="light" aria-labelledby="how-heading">
        <SectionHeading
          id="how-heading"
          eyebrow="How it works"
          index="01"
          tone="light"
          title="A booth, a plate, and an honest answer."
          lede="Nobody is asked to pay before they have welded. The trade test exists so you can see your own skill before you decide anything."
        />

        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {admissionCopy.steps.map((step, index) => (
            <li key={step.title} className="border-t border-line pt-5">
              <span className="font-display text-[0.7rem] font-medium tracking-[0.18em] tabular-nums text-steel-ink">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 font-display text-[1.15rem] font-medium leading-snug text-text-dark">
                {step.title}
              </h3>
              <p className="copy-ink mt-2 max-w-[42ch] text-[0.95rem]">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* -- 02 -- The form ------------------------------------------------ */}
      <Section tone="graphite" aria-labelledby="request-heading" id="request">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <SectionHeading
              id="request-heading"
              eyebrow="Request"
              index="02"
              title={admissionCopy.formHeading}
              lede={admissionCopy.formIntro}
            />

            <div className="mt-8 border-t border-line pt-6">
              <p className="meta text-steel-hi">Would rather talk now?</p>
              <a
                href={site.phone.href}
                className="mt-3 inline-flex min-h-[44px] items-center gap-3 font-display text-[1.3rem] font-medium text-ivory underline decoration-copper/40 underline-offset-4 hover:decoration-copper-hi"
              >
                <Phone aria-hidden="true" size={18} strokeWidth={1.6} />
                <span>{site.phone.display}</span>
              </a>
              <p className="copy mt-4 max-w-[46ch] text-[0.9rem]">{admissionCopy.feeNote}</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <AdmissionsForm />
          </div>
        </div>
      </Section>

      {/* -- 03 -- Programmes, honestly summarised ------------------------- */}
      <Section tone="light" aria-labelledby="programmes-heading">
        <SectionHeading
          id="programmes-heading"
          eyebrow="Programmes"
          index="03"
          tone="light"
          title="What you can train in."
          lede="Five programmes, all two months full-time except corporate upskilling, which is scheduled around a company's requirement."
        />

        <ul className="mt-10 divide-y divide-line border-y border-line">
          {programmes.map((programme) => (
            <li key={programme.slug} className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="font-display text-[0.7rem] tracking-[0.18em] tabular-nums text-steel-ink">
                {programme.index}
              </span>
              <div>
                <h3 className="font-display text-[1.05rem] font-medium text-text-dark">{programme.title}</h3>
                <p className="copy-ink mt-1 max-w-[64ch] text-[0.92rem]">{programme.summary}</p>
              </div>
              <span className="meta shrink-0 text-steel-ink sm:ml-auto">{programme.duration}</span>
            </li>
          ))}
        </ul>

        <p className="copy-ink mt-8 max-w-[70ch] border-l-2 border-copper pl-4">
          {admissionCopy.formNote}{" "}
          <Link href="/training" className="underline decoration-copper/50 underline-offset-4 hover:decoration-copper-hi">
            Read the full programme detail
            <ArrowRight aria-hidden="true" size={14} strokeWidth={1.8} className="ml-1 inline" />
          </Link>
        </p>
      </Section>

      <CTABand
        eyebrow="Admissions"
        index="04"
        title="Come and weld. Then decide."
        body="A free trade test at the Autonagar workshop, and a straight answer about which batch fits you."
        primary={{ label: "Request a trade test", href: "#request" }}
        secondary={{ label: "Call 74163 42020", href: site.phone.href }}
      />
    </>
  );
}
