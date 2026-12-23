import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getServiceBySlug } from "@/lib/services-db";
import { CONTACT_EMAIL, WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";
import { CopyRefButton, SaveRef } from "./save-ref";

export const metadata: Metadata = {
  title: "Request received",
  robots: { index: false, follow: false },
};

export default function SentPage({ searchParams }: PageProps<"/request/sent">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Sent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Sent({ searchParams }: { searchParams: PageProps<"/request/sent">["searchParams"] }) {
  const params = await searchParams;
  const ref = typeof params.ref === "string" ? params.ref.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 12) : "";
  const service = await getServiceBySlug(typeof params.service === "string" ? params.service : null);
  const message = `Hello Tayari, I have just submitted a request${service ? ` for ${service.name}` : ""}. My reference is ${ref}.`;

  return (
    <div className="card text-center">
      <SaveRef refCode={ref} />
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent text-2xl font-bold text-white shadow-sm shadow-brand-600/20">
        ✓
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Request received</h1>
      <p className="mt-2 text-sm text-slate-500">Reference number</p>
      <div className="mt-1.5 flex flex-col items-center gap-2">
        <p className="inline-block rounded-xl bg-brand-50 px-5 py-2.5 font-mono text-3xl font-bold tracking-widest text-brand-700 ring-1 ring-brand-100">
          {ref}
        </p>
        {ref && <CopyRefButton value={ref} />}
      </div>
      <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
        Message us on WhatsApp with your reference so we can get started.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {WHATSAPP_NUMBER && (
          <a href={whatsappLink(WHATSAPP_NUMBER, message)} className="btn-whatsapp">Continue on WhatsApp</a>
        )}
        {CONTACT_EMAIL && (
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Tayari request ${ref}`)}&body=${encodeURIComponent(message)}`}
            className="btn-outline"
          >
            Email us instead
          </a>
        )}
        <Link
          href={ref ? `/track?ref=${encodeURIComponent(ref)}` : "/track"}
          className="mt-1 text-sm font-medium text-brand-600 hover:underline"
        >
          Track your request later
        </Link>
      </div>
    </div>
  );
}
