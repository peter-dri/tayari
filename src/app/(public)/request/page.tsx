import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Make a request" };

export default function RequestPage({ searchParams }: PageProps<"/request">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl font-bold">Make a request</h1>
      <p className="mt-2 text-slate-600">
        Tell us what you need. After you submit, continue the conversation with us on WhatsApp.
      </p>
      <div className="mt-6">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <FormWithService searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function FormWithService({ searchParams }: { searchParams: PageProps<"/request">["searchParams"] }) {
  const { service } = await searchParams;
  return <RequestForm initialService={typeof service === "string" ? service : undefined} />;
}
