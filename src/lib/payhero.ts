import "server-only";
import { adminClient } from "./supabase/server";
import { notifyPaymentReceived } from "./notify";

const PAYHERO_BASE = "https://backend.payhero.co.ke/api/v2";

function authHeader(): string {
  const raw = (process.env.PAYHERO_AUTH_TOKEN ?? "").trim();
  if (!raw) throw new Error("Missing PAYHERO_AUTH_TOKEN");
  return raw.toLowerCase().startsWith("basic ") ? raw : `Basic ${raw}`;
}

function channelId(): number {
  const raw = (process.env.PAYHERO_CHANNEL_ID ?? "").trim();
  const id = Number(raw);
  if (!raw || !Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid or missing PAYHERO_CHANNEL_ID");
  }
  return id;
}

/** Normalize Kenyan phone numbers to 254XXXXXXXXX format, or return null if invalid. */
export function normalizeKenyaPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^[17]\d{8}$/.test(digits)) return "254" + digits;
  return null;
}

export async function initiateStkPush(opts: {
  amount: number;
  phone: string;
  externalReference: string;
  customerName: string;
  callbackUrl: string;
}): Promise<{ reference: string; checkoutRequestId: string | null }> {
  const res = await fetch(`${PAYHERO_BASE}/payments`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(opts.amount),
      phone_number: opts.phone,
      channel_id: channelId(),
      provider: "m-pesa",
      external_reference: opts.externalReference,
      customer_name: opts.customerName,
      callback_url: opts.callbackUrl,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const data = (await res.json().catch(() => null)) as {
    success?: boolean;
    reference?: string;
    CheckoutRequestID?: string;
    error_message?: string;
    message?: string;
  } | null;

  if (!res.ok || !data?.success || !data.reference) {
    const msg = data?.error_message || data?.message || `PayHero HTTP ${res.status}`;
    console.error("PayHero STK push failed", res.status, data);
    throw new Error(msg);
  }

  return {
    reference: data.reference,
    checkoutRequestId: data.CheckoutRequestID ?? null,
  };
}

export async function getTransactionStatus(reference: string): Promise<{
  status: "QUEUED" | "SUCCESS" | "FAILED";
  success: boolean;
  providerReference: string | null;
}> {
  const res = await fetch(
    `${PAYHERO_BASE}/transaction-status?reference=${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: authHeader(),
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  );

  if (!res.ok) {
    throw new Error(`PayHero status HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    status?: string;
    success?: boolean;
    provider_reference?: string;
    third_party_reference?: string;
  };

  const upper = String(data.status ?? "QUEUED").toUpperCase();
  const status = upper === "SUCCESS" ? "SUCCESS" : upper === "FAILED" ? "FAILED" : "QUEUED";
  const providerReference =
    (data.provider_reference || data.third_party_reference || "").trim() || null;

  return {
    status,
    success: Boolean(data.success),
    providerReference,
  };
}

/** Idempotently mark a payment attempt paid, update the parent request, and log a note. */
export async function markAttemptPaid(attemptId: string, mpesaCode: string): Promise<void> {
  const supabase = adminClient();
  const cleanCode = mpesaCode.trim().toUpperCase();

  const { data: updated, error } = await supabase
    .from("payment_attempts")
    .update({ status: "success", mpesa_code: cleanCode, failure_reason: null })
    .eq("id", attemptId)
    .neq("status", "success")
    .select("id, request_id, amount")
    .maybeSingle();

  if (error) {
    console.error("markAttemptPaid update failed", error);
    return;
  }
  if (!updated) return; // Already marked paid by webhook or polling.

  const { data: req } = await supabase
    .from("requests")
    .select("ref, full_name, status, paid_at, agreed_amount, deposit_amount")
    .eq("id", updated.request_id)
    .maybeSingle();

  if (!req) return;

  const shouldAdvance =
    req.status === "agreed" || req.status === "new" || req.status === "contacted";
  const label = shouldAdvance ? "deposit payment" : "balance payment";

  await supabase
    .from("requests")
    .update({
      mpesa_code: cleanCode,
      paid_at: req.paid_at ?? new Date().toISOString(),
      ...(shouldAdvance ? { status: "in_progress" } : {}),
    })
    .eq("id", updated.request_id);

  await supabase.from("request_notes").insert({
    request_id: updated.request_id,
    author_id: null,
    body: `M-Pesa ${label} received via PayHero: KES ${Number(updated.amount).toLocaleString("en-KE")} (Code: ${cleanCode})`,
  });

  await notifyPaymentReceived({
    requestId: updated.request_id,
    ref: req.ref,
    fullName: req.full_name,
    amount: Number(updated.amount),
    label,
    mpesaCode: cleanCode,
  });
}

export async function markAttemptFailed(attemptId: string, reason?: string): Promise<void> {
  const supabase = adminClient();
  await supabase
    .from("payment_attempts")
    .update({ status: "failed", failure_reason: reason ?? null })
    .eq("id", attemptId)
    .eq("status", "queued");
}

const PAYABLE_STATUSES = new Set(["agreed", "paid", "in_progress", "completed"]);

export type PaymentSummary = {
  agreed: number;
  totalPaid: number;
  balance: number;
  nextAmount: number;
  phase: "deposit" | "balance" | "none";
};

/** Compute total paid, remaining balance, and whether a deposit or balance payment is due. */
export async function getPaymentSummary(req: {
  id: string;
  status: string;
  agreed_amount: number | string | null;
  deposit_amount: number | string | null;
}): Promise<PaymentSummary> {
  const agreed = req.agreed_amount != null ? Number(req.agreed_amount) : 0;
  const deposit = req.deposit_amount != null ? Number(req.deposit_amount) : null;

  const supabase = adminClient();
  const { data: paidAttempts } = await supabase
    .from("payment_attempts")
    .select("amount")
    .eq("request_id", req.id)
    .eq("status", "success");

  let totalPaid = (paidAttempts ?? []).reduce((sum, a) => sum + Number(a.amount), 0);

  // If staff manually confirmed payment without a PayHero record, treat the deposit (or full amount) as paid.
  if (
    totalPaid === 0 &&
    (req.status === "paid" || req.status === "in_progress" || req.status === "completed")
  ) {
    totalPaid = deposit != null && deposit > 0 ? deposit : agreed;
  }

  const balance = Math.max(0, Math.round((agreed - totalPaid) * 100) / 100);

  if (req.status === "agreed") {
    const nextAmount = deposit != null && deposit > 0 ? deposit : agreed;
    if (Number.isFinite(nextAmount) && nextAmount > 0) {
      return { agreed, totalPaid, balance, nextAmount, phase: "deposit" };
    }
    return { agreed, totalPaid, balance, nextAmount: 0, phase: "none" };
  }

  if (
    (req.status === "paid" || req.status === "in_progress" || req.status === "completed") &&
    balance > 0
  ) {
    return { agreed, totalPaid, balance, nextAmount: balance, phase: "balance" };
  }

  return { agreed, totalPaid, balance, nextAmount: 0, phase: "none" };
}

/** Look up the latest queued PayHero attempt for a request ref and sync it with PayHero. */
export async function syncQueuedPaymentByRef(ref: string): Promise<boolean> {
  const cleanRef = ref.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  if (!cleanRef) return false;

  try {
    const supabase = adminClient();
    const { data: reqRow } = await supabase
      .from("requests")
      .select("id, status")
      .eq("ref", cleanRef)
      .maybeSingle();

    if (!reqRow || !PAYABLE_STATUSES.has(reqRow.status)) return false;

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: attempt } = await supabase
      .from("payment_attempts")
      .select("id, payhero_reference")
      .eq("request_id", reqRow.id)
      .eq("status", "queued")
      .not("payhero_reference", "is", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!attempt?.payhero_reference) return false;

    const live = await getTransactionStatus(attempt.payhero_reference);
    if (live.status === "SUCCESS") {
      await markAttemptPaid(attempt.id, live.providerReference || cleanRef);
      return true;
    }
    if (live.status === "FAILED") {
      await markAttemptFailed(attempt.id, "Cancelled or failed on M-Pesa");
    }
    return false;
  } catch (err) {
    console.error("syncQueuedPaymentByRef failed", err);
    return false;
  }
}
