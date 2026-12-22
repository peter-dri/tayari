"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { trackRequest, type TrackState } from "./actions";
import { rejectionReasonInfo, statusInfo } from "@/lib/services";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/contact";

const PROGRESS_STAGES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "agreed", label: "Agreed" },
  { value: "paid", label: "Paid" },
  { value: "in_progress", label: "Working" },
  { value: "completed", label: "Done" },
] as const;

export function TrackForm({ initialRef }: { initialRef: string }) {
  const [state, action, pending] = useActionState<TrackState, FormData>(trackRequest, undefined);
  const [refCode, setRefCode] = useState(initialRef);
  const [phone, setPhone] = useState("");
  const r = state?.result;
  const stageIdx = r ? PROGRESS_STAGES.findIndex((s) => s.value === r.status) : -1;
  const rejectionInfo = r ? rejectionReasonInfo(r.rejection_reason) : undefined;

  useEffect(() => {
    try {
      if (!initialRef) {
        const saved = localStorage.getItem("tayari_last_ref") ?? "";
        const clean = saved.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 12);
        if (clean) setRefCode(clean);
      }
      const savedPhone = (localStorage.getItem("tayari_last_phone") ?? "").trim();
      if (savedPhone) setPhone(savedPhone);
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions).
    }
  }, [initialRef]);

  useEffect(() => {
    if (!r?.ref) return;
    try {
      localStorage.setItem("tayari_last_ref", r.ref);
      if (phone.trim()) localStorage.setItem("tayari_last_phone", phone.trim());
    } catch {
      // Ignore storage errors.
    }
  }, [r?.ref, phone]);

  return (
    <>
      <form action={action} className="card mt-6 space-y-4">
        <div>
          <label htmlFor="ref" className="label">Reference number</label>
          <input
            id="ref"
            name="ref"
            required
            maxLength={12}
            value={refCode}
            onChange={(e) => setRefCode(e.target.value.toUpperCase())}
            className="input font-mono uppercase"
            placeholder="e.g. A1B2C3"
          />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input"
            placeholder="07XX XXX XXX"
          />
        </div>
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Checking…" : "Check status"}
        </button>
      </form>

      {r && (
        <div className="card mt-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {r.service_name}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-brand-700">{r.ref}</p>
            </div>
            <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
              r.status === "rejected"
                ? "bg-red-50 text-red-700 ring-red-200"
                : r.status === "closed"
                  ? "bg-slate-100 text-slate-700 ring-slate-200"
                  : "bg-brand-50 text-brand-700 ring-brand-200"
            }`}>
              {statusInfo(r.status).client}
            </span>
          </div>

          {stageIdx >= 0 && (
            <div className="pt-1">
              <div className="grid grid-cols-6 gap-1.5">
                {PROGRESS_STAGES.map((stage, i) => (
                  <div key={stage.value} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full transition ${
                        i <= stageIdx ? "bg-gradient-to-r from-brand-600 to-accent" : "bg-slate-200"
                      }`}
                    />
                    <p
                      className={`truncate text-center text-[11px] font-medium ${
                        i <= stageIdx ? "text-brand-700" : "text-slate-400"
                      }`}
                    >
                      {stage.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {r.payment && (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
              <div>
                <p className="text-slate-500">Agreed</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  KES {r.payment.agreed.toLocaleString("en-KE")}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Paid</p>
                <p className="mt-0.5 font-semibold text-emerald-700">
                  KES {r.payment.totalPaid.toLocaleString("en-KE")}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Balance</p>
                <p className={`mt-0.5 font-semibold ${r.payment.balance > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                  {r.payment.balance > 0 ? `KES ${r.payment.balance.toLocaleString("en-KE")}` : "Paid in full"}
                </p>
              </div>
            </div>
          )}

          {r.status === "agreed" && (
            <div className="flex flex-col gap-3 rounded-xl border border-brand-200/80 bg-brand-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-700">
                Ready to proceed? Pay your deposit directly via M-Pesa.
              </p>
              <Link
                href={`/pay?ref=${encodeURIComponent(r.ref)}`}
                className="btn-primary shrink-0 text-sm"
              >
                Pay deposit via M-Pesa →
              </Link>
            </div>
          )}

          {r.balance_due != null && r.balance_due > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-amber-950">
                Remaining balance: <span className="font-semibold">KES {r.balance_due.toLocaleString("en-KE")}</span>
              </p>
              <Link
                href={`/pay?ref=${encodeURIComponent(r.ref)}`}
                className="btn-primary shrink-0 text-sm"
              >
                Pay remaining amount →
              </Link>
            </div>
          )}

          {r.status === "rejected" && (
            <div className="space-y-3 rounded-xl border border-red-200/80 bg-red-50/60 p-4 text-sm text-red-900">
              <p>{rejectionInfo?.client ?? "We are unable to proceed with this request at this time."}</p>
              {r.rejection_note && (
                <p className="rounded-lg bg-white/80 p-3 text-slate-800 ring-1 ring-red-100">
                  {r.rejection_note}
                </p>
              )}
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Link href="/request" className="btn-primary text-sm">
                  Submit a new request
                </Link>
                {WHATSAPP_NUMBER && (
                  <a
                    href={whatsappLink(
                      WHATSAPP_NUMBER,
                      `Hello Tayari, I have a question about my declined request (Ref ${r.ref}).`,
                    )}
                    className="btn-whatsapp text-sm"
                  >
                    Message us on WhatsApp
                  </a>
                )}
              </div>
            </div>
          )}

          <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
            Submitted {new Date(r.created_at).toLocaleDateString("en-KE", { dateStyle: "medium" })}
          </p>
        </div>
      )}
    </>
  );
}
