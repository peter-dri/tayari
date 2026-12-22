import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { adminClient } from "@/lib/supabase/server";
import { syncQueuedPaymentByRef } from "@/lib/payhero";
import { getServiceBySlug } from "@/lib/services-db";
import { PayForm } from "./pay-form";

export const metadata: Metadata = {
  title: "Pay deposit",
  robots: { index: false },
};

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
    .select("ref, service, status, agreed_amount, deposit_amount, mpesa_code")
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

  if (r.status === "agreed") {
    const synced = await syncQueuedPaymentByRef(r.ref);
    if (synced) {
      const refreshed = await supabase
        .from("requests")
        .select("ref, service, status, agreed_amount, deposit_amount, mpesa_code")
        .eq("ref", ref)
        .maybeSingle();
      if (refreshed.data) r = refreshed.data;
    }
  }

  const svc = await getServiceBySlug(r.service);
  const serviceName = svc?.name ?? r.service;

  if (r.status === "paid" || r.status === "in_progress" || r.status === "completed") {
    return (
      <div className="card space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent text-2xl font-bold text-white shadow-sm">
          ✓
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payment received</h1>
        <p className="text-sm text-slate-600">
          Payment for your <span className="font-medium text-slate-800">{serviceName}</span> request (Ref{" "}
          <span className="font-mono font-semibold">{r.ref}</span>) has already been confirmed
          {r.mpesa_code ? ` (Code: ${r.mpesa_code})` : ""}.
        </p>
        <Link href={`/track?ref=${encodeURIComponent(r.ref)}`} className="btn-primary">
          Track your request
        </Link>
      </div>
    );
  }

  const payable = Number(r.deposit_amount ?? r.agreed_amount);
  if (r.status !== "agreed" || !Number.isFinite(payable) || payable <= 0) {
    return (
      <div className="card space-y-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">No payment due right now</h1>
        <p className="text-sm text-slate-600">
          Request <span className="font-mono font-semibold">{r.ref}</span> does not have a pending deposit at this time.
        </p>
        <Link href={`/track?ref=${encodeURIComponent(r.ref)}`} className="btn-primary">
          Track your request
        </Link>
      </div>
    );
  }

  const agreedTotal = r.agreed_amount != null ? Number(r.agreed_amount) : null;

  return (
    <PayForm
      refCode={r.ref}
      serviceName={serviceName}
      depositAmount={payable}
      agreedAmount={agreedTotal}
    />
  );
}
