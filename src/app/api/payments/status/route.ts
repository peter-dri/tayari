import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { getTransactionStatus, markAttemptFailed, markAttemptPaid } from "@/lib/payhero";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") ?? "").trim();
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid payment ID." }, { status: 400 });
  }

  const supabase = adminClient();
  const { data: attempt } = await supabase
    .from("payment_attempts")
    .select("id, status, payhero_reference, mpesa_code")
    .eq("id", id)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  }

  if (attempt.status === "queued" && attempt.payhero_reference) {
    try {
      const live = await getTransactionStatus(attempt.payhero_reference);
      if (live.status === "SUCCESS" && live.providerReference) {
        await markAttemptPaid(attempt.id, live.providerReference);
        return NextResponse.json({ status: "success", mpesaCode: live.providerReference });
      }
      if (live.status === "FAILED") {
        await markAttemptFailed(attempt.id, "Cancelled or failed on M-Pesa");
        return NextResponse.json({ status: "failed" });
      }
    } catch (err) {
      console.error("PayHero status poll error", err);
    }
  }

  return NextResponse.json({ status: attempt.status, mpesaCode: attempt.mpesa_code });
}
