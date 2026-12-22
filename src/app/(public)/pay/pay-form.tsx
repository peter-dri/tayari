"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CANCELLATION_FEE_PERCENT, REFUND_BUSINESS_DAYS } from "@/lib/services";

type Props = {
  paymentType: "deposit" | "balance";
  refCode: string;
  serviceName: string;
  amountDue: number;
  agreedAmount: number | null;
  totalPaid: number;
};

type PayState =
  | { phase: "idle" }
  | { phase: "sending" }
  | { phase: "waiting"; attemptId: string }
  | { phase: "success"; mpesaCode: string | null }
  | { phase: "error"; message: string };

export function PayForm({
  paymentType,
  refCode,
  serviceName,
  amountDue,
  agreedAmount,
  totalPaid,
}: Props) {
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<PayState>({ phase: "idle" });
  const pollsRef = useRef(0);
  const isBalance = paymentType === "balance";

  useEffect(() => {
    if (state.phase !== "waiting") return;
    const { attemptId } = state;
    pollsRef.current = 0;

    const timer = setInterval(async () => {
      pollsRef.current += 1;
      try {
        const res = await fetch(`/api/payments/status?id=${encodeURIComponent(attemptId)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { status?: string; mpesaCode?: string | null };
          if (data.status === "success") {
            clearInterval(timer);
            setState({ phase: "success", mpesaCode: data.mpesaCode ?? null });
            return;
          }
          if (data.status === "failed") {
            clearInterval(timer);
            setState({
              phase: "error",
              message: "The M-Pesa payment was cancelled or failed. You can try again below.",
            });
            return;
          }
        }
      } catch {
        // Keep polling on brief network hiccups.
      }

      if (pollsRef.current >= 30) {
        clearInterval(timer);
        setState({
          phase: "error",
          message:
            "We haven't received confirmation yet. If you already entered your PIN, check your request status on /track in a moment — do not pay twice.",
        });
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [state]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState({ phase: "sending" });
    try {
      const res = await fetch("/api/payments/stk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: refCode, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        attemptId?: string;
        error?: string;
      };
      if (!res.ok || !data.attemptId) {
        setState({
          phase: "error",
          message: data.error || "Could not send the M-Pesa prompt. Please try again.",
        });
        return;
      }
      setState({ phase: "waiting", attemptId: data.attemptId });
    } catch {
      setState({
        phase: "error",
        message: "Network error. Please check your connection and try again.",
      });
    }
  }

  if (state.phase === "success") {
    return (
      <div className="card space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-2xl font-bold text-white shadow-sm">
          ✓
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payment confirmed</h1>
        <p className="text-sm text-slate-600">
          We received{" "}
          <span className="font-semibold text-slate-900">KES {amountDue.toLocaleString("en-KE")}</span>{" "}
          {isBalance ? "for the remaining balance on" : "for"} your{" "}
          <span className="font-medium text-slate-800">{serviceName}</span> request.
        </p>
        {state.mpesaCode && (
          <p className="mx-auto inline-block rounded-xl bg-emerald-50 px-4 py-2 font-mono text-base font-bold text-emerald-800 ring-1 ring-emerald-200">
            M-Pesa code: {state.mpesaCode}
          </p>
        )}
        <div className="pt-2">
          <Link href={`/track?ref=${encodeURIComponent(refCode)}`} className="btn-primary w-full">
            Track your request
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">
            {isBalance ? "Remaining balance" : "Deposit payment"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{serviceName}</h1>
        </div>
        <span className="rounded-md bg-brand-50 px-2.5 py-1 font-mono text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
          {refCode}
        </span>
      </div>

      <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-600">
          {isBalance ? "Balance due" : "Amount due"}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-brand-700">
          KES {amountDue.toLocaleString("en-KE")}
        </p>
        {agreedAmount != null && (isBalance || agreedAmount > amountDue) && (
          <p className="mt-1 text-xs text-slate-600">
            Agreed total: KES {agreedAmount.toLocaleString("en-KE")}
            {totalPaid > 0 ? ` · Paid: KES ${totalPaid.toLocaleString("en-KE")}` : ""}
          </p>
        )}
      </div>

      {state.phase === "waiting" ? (
        <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/50 p-5 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-brand-200 border-t-brand-600" />
          <p className="font-semibold text-slate-900">M-Pesa prompt sent!</p>
          <p className="text-sm text-slate-600">
            Check your phone and enter your M-Pesa PIN to complete the payment of{" "}
            <strong>KES {amountDue.toLocaleString("en-KE")}</strong>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="mpesa-phone" className="label">M-Pesa phone number</label>
            <input
              id="mpesa-phone"
              type="tel"
              inputMode="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07XX XXX XXX"
              className="input"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Enter the phone number that will receive the M-Pesa PIN prompt.
            </p>
          </div>

          {state.phase === "error" && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {state.message}
            </p>
          )}

          <button
            type="submit"
            disabled={state.phase === "sending"}
            className="btn-primary w-full"
          >
            {state.phase === "sending"
              ? "Sending prompt…"
              : `Pay KES ${amountDue.toLocaleString("en-KE")} via M-Pesa`}
          </button>
          <p className="text-center text-xs text-slate-500">
            By paying, you agree to our{" "}
            <Link href="/terms" target="_blank" className="font-medium text-brand-600 underline">
              Terms
            </Link>{" "}
            ({CANCELLATION_FEE_PERCENT}% non-refundable if you cancel after paying; refunds within{" "}
            {REFUND_BUSINESS_DAYS} business days).
          </p>
        </form>
      )}

      <p className="text-center text-xs text-slate-500">
        Never share your M-Pesa PIN with anyone — only enter it directly on your phone prompt.
      </p>
    </div>
  );
}
