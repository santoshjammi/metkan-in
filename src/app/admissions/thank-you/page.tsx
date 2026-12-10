import type { Metadata } from "next";
import { Suspense } from "react";
import { AdmissionThankYouReference, AdmissionThankYouView } from "./AdmissionThankYou";

/**
 * True confirmation for the trainee path — a server wrapper around one client
 * island, for the same reason as /thank-you: a static export prerenders this
 * page once, so `searchParams` on the server would bake in "no reference".
 *
 * The Suspense fallback is the COMPLETE no-reference screen, not a spinner:
 * with JavaScript disabled the visitor still sees a whole, honest page.
 */
export const metadata: Metadata = {
  title: "Trade test requested | MITT Visakhapatnam",
  description: "Confirmation that a trade-test request reached MITT, with the reference to quote.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/admissions/thank-you" },
};

export default function AdmissionThankYouPage() {
  return (
    <Suspense fallback={<AdmissionThankYouView reference={null} />}>
      <AdmissionThankYouReference />
    </Suspense>
  );
}
