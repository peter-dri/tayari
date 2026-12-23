import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackForm } from "./track-form";

export const metadata: Metadata = {
  title: "Track your request",
  description:
    "Track your Tayari request status, pay a deposit or remaining balance via M-Pesa, or cancel using your reference number and phone number.",
  alternates: { canonical: "/track" },
};

export default function TrackPage({ searchParams }: PageProps<"/track">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Track your request</h1>
      <p className="mt-1.5 text-slate-600">
        Enter your reference number and phone to see the latest update.
      </p>
      <Suspense fallback={<div className="card mt-6 h-64 animate-pulse" />}>
        <TrackWithRef searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TrackWithRef({ searchParams }: { searchParams: PageProps<"/track">["searchParams"] }) {
  const params = await searchParams;
  const initialRef =
    typeof params.ref === "string"
      ? params.ref.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 12)
      : "";
  return <TrackForm initialRef={initialRef} />;
}
