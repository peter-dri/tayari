import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { adminClient } from "@/lib/supabase/server";
import { getPaymentSummary, syncQueuedPaymentByRef } from "@/lib/payhero";
import { getServiceBySlug } from "@/lib/services-db";
import { PayForm } from "./pay-form";

export const metadata: Metadata = {
  title: "Pay",
  robots: { index: false },
};

const PAYABLE_STATUSES = new Set(["agreed", "paid", "in_progress", "completed"]);

export default function PayPage({ searchParams }: PageProps<"/pay">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-12">
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <PayContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PayContent({ searchParams }: { searchParams: PageProps<"/pay">["searchParams"] }) {
  await io();
  const params = await searchParams;
  const ref =
    typeof params.ref === "string"
      ? params.ref.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 12)
      : "";

  if (!ref) {
    return (
      <div className="card space-y-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Invalid payment link</h1>
        <p className="text-sm text-slate-600">
          This link is missing a request reference. Check your WhatsApp message or track your request below.
        </p>
        <Link href="/track" className="btn-primary">Track your request</Link>
      </div>
    );
  }

  const supabase = adminClient();
  let { data: r } = await supabase
    .from("requests")
    .select("id, ref, service, status, agreed_amount, deposit_amount, mpesa_code")
    .eq("ref", ref)
    .maybeSingle();

  if (!r) {
    return (
      <div className="card space-y-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Request not found</h1>
        <p className="text-sm text-slate-600">
          We couldn&apos;t find a request matching reference <span className="font-mono font-semibold">{ref}</span>.
        </p>
        <Link href="/track" className="btn-primary">Go to tracking</Link>
      </div>
    );
  }

  if (PAYABLE_STATUSES.has(r.status)) {
    const synced = await syncQueuedPaymentByRef(r.ref);
    if (synced) {
      const refreshed = await supabase
        .from("requests")
        .select("id, ref, service, status, agreed_amount, deposit_amount, mpesa_code")
        .eq("ref", ref)
        .maybeSingle();
      if (refreshed.data) r = refreshed.data;
    }
  }

  const [svc, summary] = await Promise.all([
    getServiceBySlug(r.service),
    getPaymentSummary(r),
  ]);
  const serviceName = svc?.name ?? r.service;

  if (summary.phase === "deposit" || summary.phase === "balance") {
    return (
      <PayForm
        paymentType={summary.phase}
        refCode={r.ref}
        serviceName={serviceName}
        amountDue={summary.nextAmount}
        agreedAmount={summary.agreed > 0 ? summary.agreed : null}
        totalPaid={summary.totalPaid}
      />
    );
  }

  if (r.status === "paid" || r.status === "in_progress" || r.status === "completed") {
    return (
      <div className="card space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent text-2xl font-bold text-white shadow-sm">
          ✓
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Paid in full</h1>
        <p className="text-sm text-slate-600">
          Payment for your <span className="font-medium text-slate-800">{serviceName}</span> request (Ref{" "}
          <span className="font-mono font-semibold">{r.ref}</span>) has been confirmed
          {r.mpesa_code ? ` (Ref: ${r.mpesa_code})` : ""}.
        </p>
        <Link href={`/track?ref=${encodeURIComponent(r.ref)}`} className="btn-primary">
          Track your request
        </Link>
      </div>
    );
  }

  return (
    <div className="card space-y-4 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">No payment due right now</h1>
      <p className="text-sm text-slate-600">
        Request <span className="font-mono font-semibold">{r.ref}</span> does not have a pending payment at this time.
      </p>
      <Link href={`/track?ref=${encodeURIComponent(r.ref)}`} className="btn-primary">
        Track your request
      </Link>
    </div>
  );
}
