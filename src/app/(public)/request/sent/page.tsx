import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getService } from "@/lib/services";
import { CONTACT_EMAIL, WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

export const metadata: Metadata = { title: "Request received" };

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
  const ref = typeof params.ref === "string" ? params.ref.replace(/[^A-Z0-9]/gi, "").slice(0, 12) : "";
  const service = getService(typeof params.service === "string" ? params.service : "");
  const message = `Hello Tayari, I have just submitted a request${service ? ` for ${service.name}` : ""}. My reference is ${ref}.`;

  return (
    <div className="card text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-2xl text-brand-700">✓</div>
      <h1 className="mt-4 text-2xl font-bold">Request received</h1>
      <p className="mt-2 text-slate-600">Your reference number is</p>
      <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-brand-700">{ref}</p>
      <p className="mt-4 text-slate-600">
        Next step: send us a message so we can talk about your request. WhatsApp is the fastest way to reach us.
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
        <Link href="/track" className="text-sm font-medium text-brand-600 hover:underline">
          Track your request later
        </Link>
      </div>
    </div>
  );
}
