"use server";

import { adminClient, publicClient } from "@/lib/supabase/server";
import { getPaymentSummary, syncQueuedPaymentByRef } from "@/lib/payhero";
import { getServiceBySlug } from "@/lib/services-db";
import { CANCELLATION_FEE_PERCENT, calculateRefund } from "@/lib/services";
import { notifyRequestCancelled } from "@/lib/notify";

const PAYABLE_STATUSES = new Set(["agreed", "paid", "in_progress", "completed"]);
const CANCELLABLE_STATUSES = new Set(["new", "agreed", "paid", "in_progress"]);

export type TrackResult = {
  ref: string;
  service: string;
  service_name: string;
  status: string;
  rejection_reason: string | null;
  rejection_note: string | null;
  cancel_reason: string | null;
  refund_amount: number | null;
  non_refundable_amount: number | null;
  created_at: string;
  balance_due: number | null;
  payment: { agreed: number; totalPaid: number; balance: number } | null;
};

export type TrackState = { error?: string; result?: TrackResult } | undefined;
export type CancelState = { error?: string; ok?: boolean; result?: TrackResult } | undefined;

async function buildTrackResult(ref: string, phone: string): Promise<{ error?: string; result?: TrackResult }> {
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
      refund_amount: row.refund_amount != null ? Number(row.refund_amount) : null,
      non_refundable_amount: row.non_refundable_amount != null ? Number(row.non_refundable_amount) : null,
      service_name: svc?.name ?? row.service,
      balance_due: balanceDue,
      payment,
    },
  };
}

export async function trackRequest(_prev: TrackState, fd: FormData): Promise<TrackState> {
  const ref = String(fd.get("ref") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  if (!ref || phone.replace(/\D/g, "").length < 9) return { error: "Enter your reference and phone number." };
  return buildTrackResult(ref, phone);
}

export async function cancelRequest(_prev: CancelState, fd: FormData): Promise<CancelState> {
  const ref = String(fd.get("ref") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  const reason = String(fd.get("reason") ?? "").trim() || null;

  if (!ref || phone.replace(/\D/g, "").length < 9) {
    return { error: "Missing reference or phone number." };
  }
  if (reason && reason.length > 500) {
    return { error: "Please keep the reason under 500 characters." };
  }

  // Verify ownership using the exact ref + phone lookup.
  const { data: verifyData, error: verifyError } = await publicClient().rpc("track_request", {
    p_ref: ref,
    p_phone: phone,
  });
  const verified = Array.isArray(verifyData) ? verifyData[0] : null;
  if (verifyError || !verified) {
    return { error: "We couldn't verify this request. Please check your reference and phone number." };
  }
  if (!CANCELLABLE_STATUSES.has(verified.status)) {
    return { error: "This request can no longer be cancelled." };
  }

  const supabase = adminClient();
  const { data: reqRow } = await supabase
    .from("requests")
    .select("id, status, agreed_amount, deposit_amount")
    .eq("ref", verified.ref)
    .maybeSingle();

  if (!reqRow) {
    return { error: "Request not found." };
  }

  const summary = await getPaymentSummary(reqRow);
  const { totalPaid, nonRefundable, refundable } = calculateRefund(summary.totalPaid);

  const { error: updateError } = await supabase
    .from("requests")
    .update({
      status: "cancelled",
      cancel_reason: reason,
      cancelled_at: new Date().toISOString(),
      refund_amount: totalPaid > 0 ? refundable : 0,
      non_refundable_amount: totalPaid > 0 ? nonRefundable : 0,
    })
    .eq("id", reqRow.id);

  if (updateError) {
    console.error("cancelRequest update failed", updateError);
    return { error: "Could not cancel the request. Please try again." };
  }

  const feeNote =
    totalPaid > 0
      ? ` (Paid: KES ${totalPaid.toLocaleString("en-KE")}, ${CANCELLATION_FEE_PERCENT}% non-refundable: KES ${nonRefundable.toLocaleString("en-KE")}, Refund due: KES ${refundable.toLocaleString("en-KE")})`
      : "";
  await supabase.from("request_notes").insert({
    request_id: reqRow.id,
    author_id: null,
    body: `Cancelled by client${reason ? `: ${reason}` : ""}${feeNote}`,
  });

  await notifyRequestCancelled({
    requestId: reqRow.id,
    ref: verified.ref,
    reason,
    totalPaid,
    refundable,
    nonRefundable,
  });

  const updated = await buildTrackResult(ref, phone);
  return { ok: true, result: updated.result };
}
