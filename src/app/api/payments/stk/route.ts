import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { initiateStkPush, markAttemptFailed, normalizeKenyaPhone } from "@/lib/payhero";

export async function POST(request: Request) {
  let body: { ref?: unknown; phone?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const ref = String(body.ref ?? "").replace(/[^A-Z0-9]/gi, "").toUpperCase();
  if (ref.length < 4 || ref.length > 12) {
    return NextResponse.json({ error: "Invalid reference number." }, { status: 400 });
  }

  const phone = normalizeKenyaPhone(String(body.phone ?? ""));
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Kenyan M-Pesa number (e.g. 0712 345 678)." },
      { status: 400 },
    );
  }

  const supabase = adminClient();
  const { data: reqRow } = await supabase
    .from("requests")
    .select("id, ref, full_name, status, agreed_amount, deposit_amount")
    .eq("ref", ref)
    .maybeSingle();

  if (!reqRow) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  if (reqRow.status !== "agreed") {
    return NextResponse.json(
      { error: "No deposit is due for this request right now." },
      { status: 409 },
    );
  }

  const payable = Number(reqRow.deposit_amount ?? reqRow.agreed_amount);
  if (!Number.isFinite(payable) || payable <= 0) {
    return NextResponse.json(
      { error: "No payment amount has been set yet." },
      { status: 409 },
    );
  }

  const now = Date.now();
  const fifteenMinAgo = new Date(now - 15 * 60 * 1000).toISOString();
  const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();

  const [{ data: recentByReq }, { count: phoneCount }] = await Promise.all([
    supabase
      .from("payment_attempts")
      .select("id, status, created_at")
      .eq("request_id", reqRow.id)
      .gte("created_at", fifteenMinAgo)
      .order("created_at", { ascending: false }),
    supabase
      .from("payment_attempts")
      .select("id", { count: "exact", head: true })
      .eq("phone", phone)
      .gte("created_at", twentyFourHoursAgo),
  ]);

  const recentList = recentByReq ?? [];
  const justQueued = recentList.find(
    (a) => a.status === "queued" && now - new Date(a.created_at).getTime() < 45_000,
  );
  if (justQueued) {
    return NextResponse.json(
      { error: "A prompt was just sent — check your phone or wait a moment." },
      { status: 429 },
    );
  }
  if (recentList.length >= 3) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }
  if ((phoneCount ?? 0) >= 5) {
    return NextResponse.json(
      { error: "Too many payment attempts on this phone number today. Contact us on WhatsApp." },
      { status: 429 },
    );
  }

  const externalReference = `TAY-${reqRow.ref}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const { data: attempt, error: insertError } = await supabase
    .from("payment_attempts")
    .insert({
      request_id: reqRow.id,
      external_reference: externalReference,
      phone,
      amount: payable,
      status: "queued",
    })
    .select("id")
    .single();

  if (insertError || !attempt) {
    console.error("Failed to create payment_attempt", insertError);
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 500 });
  }

  const webhookToken = process.env.PAYHERO_WEBHOOK_SECRET ?? "";
  const callbackUrl = `https://www.tayari.tech/api/webhooks/payhero?token=${encodeURIComponent(webhookToken)}`;

  try {
    const stk = await initiateStkPush({
      amount: payable,
      phone,
      externalReference,
      customerName: reqRow.full_name,
      callbackUrl,
    });

    await supabase
      .from("payment_attempts")
      .update({
        payhero_reference: stk.reference,
        checkout_request_id: stk.checkoutRequestId,
      })
      .eq("id", attempt.id);

    return NextResponse.json({ attemptId: attempt.id, status: "queued" });
  } catch (err) {
    console.error("STK push error", err);
    await markAttemptFailed(attempt.id, "Could not send M-Pesa prompt");
    return NextResponse.json(
      { error: "Could not send the M-Pesa prompt right now. Please check your number and try again." },
      { status: 502 },
    );
  }
}
