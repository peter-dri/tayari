import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { getTransactionStatus, markAttemptFailed, markAttemptPaid } from "@/lib/payhero";

function verifyToken(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const secret = process.env.PAYHERO_WEBHOOK_SECRET ?? "";

  if (!verifyToken(token, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    status?: boolean;
    response?: {
      User_Reference?: string;
      MPESA_Reference?: string;
      Transaction_Reference?: string;
    };
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const userRef = (body.response?.User_Reference ?? "").trim();
  if (!userRef) {
    return NextResponse.json({ ok: true });
  }

  const supabase = adminClient();
  const { data: attempt } = await supabase
    .from("payment_attempts")
    .select("id, status, payhero_reference")
    .eq("external_reference", userRef)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ ok: true });
  }

  if (body.status === true && attempt.payhero_reference) {
    try {
      const verified = await getTransactionStatus(attempt.payhero_reference);
      if (verified.status === "SUCCESS") {
        const code =
          verified.providerReference ||
          (body.response?.MPESA_Reference ?? "").trim() ||
          (body.response?.Transaction_Reference ?? "").trim();
        if (code) {
          await markAttemptPaid(attempt.id, code);
        }
      } else if (verified.status === "FAILED") {
        await markAttemptFailed(attempt.id, "Payment failed verification");
      }
    } catch (err) {
      console.error("Webhook verification error", err);
    }
  } else if (body.status === false) {
    await markAttemptFailed(attempt.id, "Payment failed or cancelled");
  }

  return NextResponse.json({ ok: true });
}
