"use server";

import { adminClient, publicClient } from "@/lib/supabase/server";
import { getPaymentSummary, syncQueuedPaymentByRef } from "@/lib/payhero";
import { getServiceBySlug } from "@/lib/services-db";

const PAYABLE_STATUSES = new Set(["agreed", "paid", "in_progress", "completed"]);

export type TrackState =
  | {
      error?: string;
      result?: {
        ref: string;
        service: string;
        service_name: string;
        status: string;
        rejection_reason: string | null;
        rejection_note: string | null;
        created_at: string;
        balance_due: number | null;
        payment: { agreed: number; totalPaid: number; balance: number } | null;
      };
    }
  | undefined;

export async function trackRequest(_prev: TrackState, fd: FormData): Promise<TrackState> {
  const ref = String(fd.get("ref") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  if (!ref || phone.replace(/\D/g, "").length < 9) return { error: "Enter your reference and phone number." };

  const { data, error } = await publicClient().rpc("track_request", { p_ref: ref, p_phone: phone });
  if (error) {
    console.error("track_request failed", error);
    return { error: "Something went wrong. Please try again." };
  }
  let row = Array.isArray(data) ? data[0] : null;
  if (!row) return { error: "We couldn't find a request with that reference and phone number." };

  if (PAYABLE_STATUSES.has(row.status)) {
    const synced = await syncQueuedPaymentByRef(row.ref);
    if (synced) {
      const refreshed = await publicClient().rpc("track_request", { p_ref: ref, p_phone: phone });
      if (Array.isArray(refreshed.data) && refreshed.data[0]) {
        row = refreshed.data[0];
      }
    }
  }

  let balanceDue: number | null = null;
  let payment: { agreed: number; totalPaid: number; balance: number } | null = null;
  if (PAYABLE_STATUSES.has(row.status)) {
    const { data: payRow } = await adminClient()
      .from("requests")
      .select("id, status, agreed_amount, deposit_amount")
      .eq("ref", row.ref)
      .maybeSingle();
    if (payRow && payRow.agreed_amount != null && Number(payRow.agreed_amount) > 0) {
      const summary = await getPaymentSummary(payRow);
      payment = {
        agreed: summary.agreed,
        totalPaid: summary.totalPaid,
        balance: summary.balance,
      };
      if (summary.phase === "balance" && summary.balance > 0) {
        balanceDue = summary.balance;
      }
    }
  }

  const svc = await getServiceBySlug(row.service);
  return {
    result: {
      ...row,
      service_name: svc?.name ?? row.service,
      balance_due: balanceDue,
      payment,
    },
  };
}
