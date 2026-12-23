import type { Metadata } from "next";
import { Suspense } from "react";
import { getActiveServices } from "@/lib/services-db";
import { RequestForm } from "./request-form";

export const metadata: Metadata = {
  title: "Make a request",
  description:
    "Submit a free Tayari request for industrial attachments, internships, student project & campus event sponsorships, or passport follow-up in Kenya.",
  alternates: { canonical: "/request" },
};

export default function RequestPage({ searchParams }: PageProps<"/request">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Make a request</h1>
      <p className="mt-1.5 text-slate-600">Takes two minutes. We&apos;ll follow up on WhatsApp.</p>
      <div className="mt-6">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <FormWithService searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function FormWithService({ searchParams }: { searchParams: PageProps<"/request">["searchParams"] }) {
  const [{ service }, services] = await Promise.all([searchParams, getActiveServices()]);
  return <RequestForm services={services} initialService={typeof service === "string" ? service : undefined} />;
}
