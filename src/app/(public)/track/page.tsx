"use client";

import { useActionState } from "react";
import { trackRequest, type TrackState } from "./actions";
import { getService, statusInfo } from "@/lib/services";

export default function TrackPage() {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackRequest, undefined);
  const r = state?.result;

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl font-bold">Track your request</h1>
      <p className="mt-2 text-slate-600">Use the reference number you got after submitting.</p>

      <form action={action} className="card mt-6 space-y-4">
        <div>
          <label htmlFor="ref" className="label">Reference number</label>
          <input id="ref" name="ref" required maxLength={12} className="input font-mono uppercase" placeholder="e.g. A1B2C3" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone number you used</label>
          <input id="phone" name="phone" type="tel" inputMode="tel" required className="input" placeholder="07XX XXX XXX" />
        </div>
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Checking…" : "Check status"}
        </button>
      </form>

      {r && (
        <div className="card mt-6">
          <p className="text-sm text-slate-500">Reference <span className="font-mono font-semibold text-slate-800">{r.ref}</span></p>
          <p className="mt-1 text-lg font-semibold">{getService(r.service)?.name ?? r.service}</p>
          <p className="mt-3 inline-block rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-700">
            {statusInfo(r.status).client}
          </p>
          <p className="mt-3 text-xs text-slate-500">Submitted {new Date(r.created_at).toLocaleDateString("en-KE")}</p>
        </div>
      )}
    </div>
  );
}
