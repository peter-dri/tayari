import type { Metadata } from "next";
import Link from "next/link";
import { CANCELLATION_FEE_PERCENT, REFUND_BUSINESS_DAYS } from "@/lib/services";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Tayari service terms, cancellation policy, refund timing, and passport disclaimer.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Terms &amp; Conditions</h1>
      <p className="mt-2 text-sm text-slate-600">
        Plain-English summary of how Tayari requests, deposits, cancellations, and refunds work.
      </p>

      <div className="card mt-6 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-base font-semibold text-slate-900">1. Submitting a request &amp; payments</h2>
          <p className="mt-1.5">
            Submitting a request on Tayari is free. You only pay after we discuss your request on WhatsApp
            and agree on the scope, total fee, and deposit amount. Any remaining balance is paid once we
            deliver the service.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">2. Cancellations &amp; refunds</h2>
          <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Before paying:</strong> You can cancel anytime from{" "}
              <Link href="/track" className="font-medium text-brand-600 hover:underline">Track</Link>{" "}
              at no cost.
            </li>
            <li>
              <strong>After paying:</strong> If you choose to cancel your request after making a payment,{" "}
              <strong>{CANCELLATION_FEE_PERCENT}%</strong> of the amount paid is non-refundable to cover
              processing and coordination costs. The remaining{" "}
              <strong>{100 - CANCELLATION_FEE_PERCENT}%</strong> is refunded to you via M-Pesa within{" "}
              <strong>{REFUND_BUSINESS_DAYS} business days</strong>.
            </li>
            <li>
              <strong>If Tayari declines your request:</strong> If we are unable to proceed or secure what
              you requested after you paid, we will contact you on WhatsApp to arrange your refund within{" "}
              <strong>{REFUND_BUSINESS_DAYS} business days</strong>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">3. Passport follow-up disclaimer</h2>
          <p className="mt-1.5">
            Tayari is an independent coordination service and is <strong>not a government agency</strong>.
            For passport follow-ups, we only follow up on applications you have already submitted yourself
            through the official government channel. We never process passport applications, collect
            government fees, or ask for your eCitizen password.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-slate-900">4. Questions</h2>
          <p className="mt-1.5">
            If you have any questions about a request, cancellation, or refund, reach out with your reference
            number.
          </p>
          {WHATSAPP_NUMBER && (
            <a
              href={whatsappLink(WHATSAPP_NUMBER, "Hello Tayari, I have a question about your terms.")}
              className="btn-whatsapp mt-3 text-sm"
            >
              Chat on WhatsApp
            </a>
          )}
        </section>
      </div>
    </div>
  );
}
