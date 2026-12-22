import "server-only";

const SITE_URL = "https://www.tayari.tech";
const RESEND_URL = "https://api.resend.com/emails";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString("en-KE")}`;
}

async function sendAlertEmail(subject: string, html: string, text: string): Promise<void> {
  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
  if (!apiKey) return;

  const to = (
    process.env.ALERT_EMAIL ||
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ||
    "tayari.tech1@gmail.com"
  ).trim();
  if (!to) return;

  const from = (process.env.RESEND_FROM || "Tayari Alerts <onboarding@resend.dev>").trim();

  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("Resend alert failed", res.status, body);
    }
  } catch (err) {
    console.error("Resend alert error", err);
  }
}

export async function notifyNewRequest(opts: {
  ref: string;
  serviceName: string;
  fullName: string;
  phone: string;
  location: string;
  details: string;
}): Promise<void> {
  const adminUrl = `${SITE_URL}/admin?q=${encodeURIComponent(opts.ref)}`;
  const subject = `New ${opts.serviceName} request — ${opts.fullName} (${opts.ref})`;
  const text = [
    `New request received on Tayari`,
    ``,
    `Ref: ${opts.ref}`,
    `Service: ${opts.serviceName}`,
    `Client: ${opts.fullName}`,
    `Phone: ${opts.phone}`,
    ...(opts.location ? [`Location: ${opts.location}`] : []),
    ``,
    opts.details,
    ``,
    `Open in admin: ${adminUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;color:#0f172a;max-width:560px">
      <h2 style="margin:0 0 12px;color:#0b3a9c">New ${esc(opts.serviceName)} request</h2>
      <p style="margin:4px 0"><strong>Ref:</strong> ${esc(opts.ref)}</p>
      <p style="margin:4px 0"><strong>Client:</strong> ${esc(opts.fullName)}</p>
      <p style="margin:4px 0"><strong>Phone:</strong> ${esc(opts.phone)}</p>
      ${opts.location ? `<p style="margin:4px 0"><strong>Location:</strong> ${esc(opts.location)}</p>` : ""}
      <pre style="margin:14px 0;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;white-space:pre-wrap;font-family:inherit;font-size:13px">${esc(opts.details)}</pre>
      <p style="margin:16px 0 0"><a href="${adminUrl}" style="display:inline-block;background:#0b3a9c;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Open in admin</a></p>
    </div>
  `.trim();

  await sendAlertEmail(subject, html, text);
}

export async function notifyPaymentReceived(opts: {
  requestId: string;
  ref: string;
  fullName: string;
  amount: number;
  label: string;
  mpesaCode: string;
}): Promise<void> {
  const adminUrl = `${SITE_URL}/admin/requests/${encodeURIComponent(opts.requestId)}`;
  const subject = `Payment received: ${money(opts.amount)} — ${opts.fullName} (${opts.ref})`;
  const text = [
    `M-Pesa ${opts.label} received via PayHero`,
    ``,
    `Ref: ${opts.ref}`,
    `Client: ${opts.fullName}`,
    `Amount: ${money(opts.amount)}`,
    `M-Pesa Code: ${opts.mpesaCode}`,
    ``,
    `Open in admin: ${adminUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;color:#0f172a;max-width:560px">
      <h2 style="margin:0 0 12px;color:#047857">Payment received: ${esc(money(opts.amount))}</h2>
      <p style="margin:4px 0"><strong>Type:</strong> ${esc(opts.label)}</p>
      <p style="margin:4px 0"><strong>Ref:</strong> ${esc(opts.ref)}</p>
      <p style="margin:4px 0"><strong>Client:</strong> ${esc(opts.fullName)}</p>
      <p style="margin:4px 0"><strong>M-Pesa Code:</strong> ${esc(opts.mpesaCode)}</p>
      <p style="margin:16px 0 0"><a href="${adminUrl}" style="display:inline-block;background:#0b3a9c;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">View request</a></p>
    </div>
  `.trim();

  await sendAlertEmail(subject, html, text);
}

export async function notifyRequestCancelled(opts: {
  requestId: string;
  ref: string;
  reason: string | null;
  totalPaid: number;
  refundable: number;
  nonRefundable: number;
}): Promise<void> {
  const adminUrl = `${SITE_URL}/admin/requests/${encodeURIComponent(opts.requestId)}`;
  const subject = `Request cancelled — ${opts.ref}${opts.refundable > 0 ? ` (Refund due: ${money(opts.refundable)})` : ""}`;
  const text = [
    `A client cancelled their request on Tayari`,
    ``,
    `Ref: ${opts.ref}`,
    ...(opts.reason ? [`Reason: ${opts.reason}`] : []),
    ...(opts.totalPaid > 0
      ? [
          `Paid: ${money(opts.totalPaid)}`,
          `Non-refundable fee: ${money(opts.nonRefundable)}`,
          `Refund due: ${money(opts.refundable)}`,
        ]
      : [`Payment: None received`]),
    ``,
    `Open in admin: ${adminUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;color:#0f172a;max-width:560px">
      <h2 style="margin:0 0 12px;color:#b45309">Request cancelled: ${esc(opts.ref)}</h2>
      ${opts.reason ? `<p style="margin:4px 0"><strong>Reason:</strong> ${esc(opts.reason)}</p>` : ""}
      ${
        opts.totalPaid > 0
          ? `<p style="margin:4px 0"><strong>Paid:</strong> ${esc(money(opts.totalPaid))}</p>
             <p style="margin:4px 0"><strong>Non-refundable fee:</strong> ${esc(money(opts.nonRefundable))}</p>
             <p style="margin:4px 0"><strong>Refund due:</strong> ${esc(money(opts.refundable))}</p>`
          : `<p style="margin:4px 0">No payment had been made.</p>`
      }
      <p style="margin:16px 0 0"><a href="${adminUrl}" style="display:inline-block;background:#0b3a9c;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">View request</a></p>
    </div>
  `.trim();

  await sendAlertEmail(subject, html, text);
}
