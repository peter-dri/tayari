import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/server";
import { getPaymentSummary } from "@/lib/payhero";
import { rejectionReasonInfo, statusInfo } from "@/lib/services";
import { toInternational, whatsappLink } from "@/lib/contact";
import { StatusBadge } from "../../status-badge";
import { advanceStatus, verifyPayheroPayment } from "../../../actions";
import { CopyButton } from "./copy-button";
import { UpdateForm, NoteForm } from "./forms";

export default function RequestDetailPage({ params }: PageProps<"/admin/requests/[id]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

const MPESA_TILL = process.env.MPESA_TILL_NUMBER ?? "";
const MPESA_NAME = process.env.MPESA_ACCOUNT_NAME ?? "Tayari";

const trackUrl = (ref: string) => `https://www.tayari.tech/track?ref=${encodeURIComponent(ref)}`;

function formatSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function getStatusUpdate(opts: {
  status: string;
  firstName: string;
  staffName: string;
  servicePart: string;
  ref: string;
  agreedAmount: number | null;
  mpesaCode: string | null;
  hasPayMsg: boolean;
}): { label: string; message: string } | null {
  const { status, firstName, servicePart, ref, agreedAmount, mpesaCode, hasPayMsg } = opts;
  const trackLine = `Track your progress: ${trackUrl(ref)}`;
  switch (status) {
    case "agreed":
      if (hasPayMsg) return null;
      return {
        label: "Send agreed update",
        message: [
          `Hello ${firstName},`,
          `Thank you for confirming your ${servicePart}request (Ref: ${ref}).${agreedAmount != null ? ` As agreed, the fee is KES ${Number(agreedAmount).toLocaleString("en-KE")}.` : ""}`,
          `We will share the M-Pesa deposit link shortly so we can get started.`,
          trackLine,
        ].join("\n\n"),
      };
    case "in_progress": {
      const codeNote = mpesaCode && mpesaCode.toUpperCase() !== ref.toUpperCase() ? ` (Code: ${mpesaCode})` : "";
      return {
        label: "Send progress update",
        message: [
          `Hello ${firstName},`,
          `Quick update on your ${servicePart}request (Ref: ${ref})${codeNote}: your request is now in progress and we are actively working on it.`,
          `We will update you as soon as there is progress.`,
          trackLine,
        ].join("\n\n"),
      };
    }
    case "completed":
      if (hasPayMsg) return null;
      return {
        label: "Send completion notice",
        message: [
          `Hello ${firstName},`,
          `Great news! Your ${servicePart}request (Ref: ${ref}) has been completed.`,
          `Thank you for trusting Tayari — feel free to reach out anytime if you need anything else.`,
          trackLine,
        ].join("\n\n"),
      };
    default:
      return null;
  }
}

async function Detail({ params }: { params: PageProps<"/admin/requests/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, user } = await requireStaff();

  const [{ data: r }, { data: notes }, { data: staff }, { data: svcRows }, { data: attempts }, { data: files }] = await Promise.all([
    supabase.from("requests").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("request_notes")
      .select("id, body, created_at, author:author_id(full_name)")
      .eq("request_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("staff").select("user_id, full_name").order("full_name"),
    supabase.from("services").select("slug, name, default_amount, default_deposit"),
    supabase
      .from("payment_attempts")
      .select("id, phone, amount, status, mpesa_code, failure_reason, created_at")
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("request_files")
      .select("id, category, file_name, storage_path, size_bytes, created_at")
      .eq("request_id", id)
      .order("created_at", { ascending: true }),
  ]);
  if (!r) notFound();

  const fileLinks = await Promise.all(
    (files ?? []).map(async (f) => {
      const { data } = await adminClient()
        .storage.from("request-files")
        .createSignedUrl(f.storage_path, 3600);
      return { ...f, url: data?.signedUrl ?? null };
    }),
  );

  const paySummary = await getPaymentSummary(r);
  const serviceRow = (svcRows ?? []).find((s) => s.slug === r.service);
  const serviceName = serviceRow?.name;
  const servicePart = serviceName ? `${serviceName} ` : "";
  const firstName = r.full_name.split(" ")[0];
  const clientWa = toInternational(r.phone);
  const trackLine = `Track your progress: ${trackUrl(r.ref)}`;
  const greet = [
    `Hello ${firstName},`,
    `This is ${user.name} from Tayari regarding your ${servicePart}request (Ref: ${r.ref}).`,
    trackLine,
  ].join("\n\n");
  const rejectionInfo = rejectionReasonInfo(r.rejection_reason);
  const formattedNote = r.rejection_note ? formatSentence(r.rejection_note) : "";
  const rejectMsg =
    r.status === "rejected"
      ? [
          `Hello ${firstName},`,
          `Regarding your ${servicePart}request (Ref: ${r.ref}), we are unable to proceed at this time.`,
          r.rejection_reason === "other" && formattedNote
            ? `Reason: ${formattedNote}`
            : `Reason: ${rejectionInfo?.client ?? "We are unable to proceed with this request at this time."}${formattedNote ? `\nDetails: ${formattedNote}` : ""}`,
          `Please reply here if you have any questions or would like to follow up.`,
          trackLine,
        ].join("\n\n")
      : null;
  const payUrl = `https://www.tayari.tech/pay?ref=${encodeURIComponent(r.ref)}`;
  const depositMsg =
    paySummary.phase === "deposit"
      ? [
          `Hello ${firstName},`,
          `As agreed for your ${servicePart}request (Ref: ${r.ref}), please pay the deposit of KES ${paySummary.nextAmount.toLocaleString("en-KE")} using this link:\n${payUrl}`,
          `Enter your M-Pesa phone number on the page and confirm with your M-Pesa PIN.`,
          trackLine,
        ].join("\n\n")
      : null;
  const balanceMsg =
    paySummary.phase === "balance"
      ? [
          `Hello ${firstName},`,
          r.status === "completed"
            ? `Your ${servicePart}request (Ref: ${r.ref}) is ready! Please pay the remaining balance of KES ${paySummary.balance.toLocaleString("en-KE")} to complete (Total: KES ${paySummary.agreed.toLocaleString("en-KE")}, Paid: KES ${paySummary.totalPaid.toLocaleString("en-KE")}).`
            : `Your ${servicePart}request (Ref: ${r.ref}) has a remaining balance of KES ${paySummary.balance.toLocaleString("en-KE")} (Total: KES ${paySummary.agreed.toLocaleString("en-KE")}, Paid: KES ${paySummary.totalPaid.toLocaleString("en-KE")}).`,
          `Use this link to pay via M-Pesa:\n${payUrl}`,
          `Enter your M-Pesa phone number on the page and confirm with your M-Pesa PIN.`,
          trackLine,
        ].join("\n\n")
      : null;
  const payMsg =
    !depositMsg && !balanceMsg && r.agreed_amount != null && MPESA_TILL
      ? [
          `Hello ${firstName},`,
          `As agreed for your ${servicePart}request (Ref: ${r.ref}), please pay KES ${Number(r.agreed_amount).toLocaleString("en-KE")} via M-Pesa Buy Goods:\nTill Number: ${MPESA_TILL} (${MPESA_NAME})`,
          `Once paid, please send us the M-Pesa confirmation message here.`,
          trackLine,
        ].join("\n\n")
      : null;
  const statusUpdate = getStatusUpdate({
    status: r.status,
    firstName,
    staffName: user.name,
    servicePart,
    ref: r.ref,
    agreedAmount: r.agreed_amount,
    mpesaCode: r.mpesa_code,
    hasPayMsg: Boolean(depositMsg || balanceMsg || payMsg),
  });

  const quickNext: { status: string; label: string } | null =
    r.status === "in_progress" && paySummary.balance === 0
      ? { status: "completed", label: "Mark completed" }
      : null;

  const nextWhatsapp: { label: string; href: string } | null = depositMsg
    ? { label: "Send deposit link", href: whatsappLink(clientWa, depositMsg) }
    : balanceMsg
      ? { label: "Send balance link", href: whatsappLink(clientWa, balanceMsg) }
      : rejectMsg
        ? { label: "Send rejection notice", href: whatsappLink(clientWa, rejectMsg) }
        : statusUpdate
          ? { label: statusUpdate.label, href: whatsappLink(clientWa, statusUpdate.message) }
          : null;

  return (
    <div className="space-y-4">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 hover:underline">
        <span aria-hidden="true">←</span> All requests
      </Link>

      <div className="card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">{r.full_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>{serviceName ?? r.service}</span>
              <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                {r.ref}
              </span>
            </div>
          </div>
          <StatusBadge status={r.status} label={statusInfo(r.status).label} />
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-slate-50/80 p-3.5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Phone</dt>
            <dd className="mt-0.5 flex items-center gap-2">
              <a href={`tel:${r.phone}`} className="font-medium text-brand-600 hover:underline">{r.phone}</a>
              <CopyButton value={r.phone} />
            </dd>
          </div>
          <div><dt className="text-xs font-medium text-slate-500">Email</dt><dd className="mt-0.5">{r.email ? <a href={`mailto:${r.email}`} className="font-medium text-brand-600 hover:underline">{r.email}</a> : "—"}</dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Location</dt><dd className="mt-0.5 text-slate-800">{r.location ?? "—"}</dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Submitted</dt><dd className="mt-0.5 text-slate-800">{new Date(r.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
          {r.agreed_amount != null && (
            <div><dt className="text-xs font-medium text-slate-500">Agreed amount</dt><dd className="mt-0.5 font-medium text-slate-900">KES {Number(r.agreed_amount).toLocaleString("en-KE")}</dd></div>
          )}
          {r.deposit_amount != null && (
            <div><dt className="text-xs font-medium text-slate-500">Deposit</dt><dd className="mt-0.5 font-medium text-slate-900">KES {Number(r.deposit_amount).toLocaleString("en-KE")}</dd></div>
          )}
          {paySummary.totalPaid > 0 && (
            <div><dt className="text-xs font-medium text-slate-500">Paid so far</dt><dd className="mt-0.5 font-medium text-emerald-700">KES {paySummary.totalPaid.toLocaleString("en-KE")}</dd></div>
          )}
          {paySummary.totalPaid > 0 && paySummary.balance > 0 && (
            <div><dt className="text-xs font-medium text-slate-500">Balance due</dt><dd className="mt-0.5 font-semibold text-amber-700">KES {paySummary.balance.toLocaleString("en-KE")}</dd></div>
          )}
          {r.mpesa_code && (
            <div><dt className="text-xs font-medium text-slate-500">Payment ref</dt><dd className="mt-0.5 font-mono font-semibold uppercase text-slate-900">{r.mpesa_code}</dd></div>
          )}
        </dl>

        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Details</p>
          <p className="mt-1.5 whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-800">
            {r.details}
          </p>
        </div>

        {fileLinks.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Documents</p>
            <ul className="mt-2 space-y-2">
              {fileLinks.map((f) => {
                const badge =
                  f.category === "cv" ? "CV" : f.category === "abstract" ? "Abstract" : "Supporting";
                const kb = Math.max(1, Math.round(Number(f.size_bytes) / 1024));
                const sizeText = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
                return (
                  <li
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/60 px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                        {badge}
                      </span>
                      <span className="truncate font-medium text-slate-800">{f.file_name}</span>
                      <span className="shrink-0 text-xs text-slate-500">{sizeText}</span>
                    </div>
                    {f.url ? (
                      <a
                        href={f.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                      >
                        Open / Download →
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">Unavailable</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {quickNext && (
            <form action={advanceStatus.bind(null, r.id, quickNext.status)}>
              <button type="submit" className="btn-primary w-full sm:w-auto">
                {quickNext.label} →
              </button>
            </form>
          )}
          <a href={whatsappLink(clientWa, greet)} target="_blank" rel="noreferrer" className="btn-whatsapp">
            Chat on WhatsApp
          </a>
          {statusUpdate && (
            <a
              href={whatsappLink(clientWa, statusUpdate.message)}
              target="_blank"
              rel="noreferrer"
              className="btn-outline border-brand-200 text-brand-700 hover:bg-brand-50"
            >
              {statusUpdate.label}
            </a>
          )}
          {depositMsg && (
            <a
              href={whatsappLink(clientWa, depositMsg)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              Send deposit link
            </a>
          )}
          {balanceMsg && (
            <a
              href={whatsappLink(clientWa, balanceMsg)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              Send balance link (KES {paySummary.balance.toLocaleString("en-KE")})
            </a>
          )}
          {(paySummary.phase === "deposit" || paySummary.phase === "balance") && (
            <form action={verifyPayheroPayment.bind(null, r.ref)}>
              <button type="submit" className="btn-outline w-full sm:w-auto">
                Check PayHero payment
              </button>
            </form>
          )}
          {payMsg && (
            <a href={whatsappLink(clientWa, payMsg)} target="_blank" rel="noreferrer" className="btn-outline">
              Send payment details
            </a>
          )}
          {rejectMsg && (
            <a
              href={whatsappLink(clientWa, rejectMsg)}
              target="_blank"
              rel="noreferrer"
              className="btn-outline border-red-200 text-red-700 hover:bg-red-50"
            >
              Send rejection notice
            </a>
          )}
        </div>

        {r.status === "rejected" && (
          <div className="mt-4 rounded-xl border border-red-200/80 bg-red-50/60 p-3.5 text-sm text-red-900">
            <p className="font-semibold">
              Rejected: {rejectionInfo?.label ?? r.rejection_reason ?? "No reason recorded"}
            </p>
            {r.rejection_note && <p className="mt-1 text-red-800">{r.rejection_note}</p>}
          </div>
        )}

        {r.status === "cancelled" && (
          <div className="mt-4 space-y-1 rounded-xl border border-slate-300/80 bg-slate-50 p-3.5 text-sm text-slate-800">
            <p className="font-semibold text-slate-900">
              Cancelled by client
              {r.cancelled_at
                ? ` · ${new Date(r.cancelled_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}`
                : ""}
            </p>
            {r.cancel_reason && <p className="text-slate-700">Reason: {r.cancel_reason}</p>}
            {(Number(r.non_refundable_amount) > 0 || Number(r.refund_amount) > 0) && (
              <p className="text-xs text-slate-600">
                8% non-refundable: <strong>KES {Number(r.non_refundable_amount ?? 0).toLocaleString("en-KE")}</strong>
                {" · "}
                Refund due (within 3 business days):{" "}
                <strong>KES {Number(r.refund_amount ?? 0).toLocaleString("en-KE")}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      <UpdateForm
        key={`${r.status}-${r.agreed_amount}-${r.deposit_amount}-${r.mpesa_code}-${r.assigned_to}-${r.rejection_reason}-${r.rejection_note}-${paySummary.balance}`}
        id={r.id}
        refCode={r.ref}
        status={r.status}
        agreedAmount={r.agreed_amount}
        depositAmount={r.deposit_amount}
        defaultAmount={serviceRow?.default_amount ?? null}
        defaultDeposit={serviceRow?.default_deposit ?? null}
        mpesaCode={r.mpesa_code}
        assignedTo={r.assigned_to}
        rejectionReason={r.rejection_reason}
        rejectionNote={r.rejection_note}
        balanceDue={paySummary.balance}
        nextWhatsapp={nextWhatsapp}
        staff={staff ?? []}
        paidAt={r.paid_at}
      />

      {attempts && attempts.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900">Payment attempts</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {attempts.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50/80 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    KES {Number(a.amount).toLocaleString("en-KE")}{" "}
                    <span className="font-normal text-slate-500">· {a.phone}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(a.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}
                    {a.mpesa_code ? ` · ${a.mpesa_code}` : ""}
                    {a.failure_reason ? ` · ${a.failure_reason}` : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                    a.status === "success"
                      ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                      : a.status === "failed"
                        ? "bg-red-50 text-red-700 ring-red-200"
                        : "bg-amber-50 text-amber-800 ring-amber-200"
                  }`}
                >
                  {a.status === "success" ? "Success" : a.status === "failed" ? "Failed" : "Pending"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h2 className="font-semibold text-slate-900">Notes &amp; activity</h2>
        <NoteForm id={r.id} />
        <ul className="mt-5 space-y-3">
          {notes?.map((n) => (
            <li key={n.id} className="border-l-2 border-brand-200 pl-3.5 text-sm">
              <p className="whitespace-pre-wrap text-slate-800">{n.body}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {(n.author as unknown as { full_name: string } | null)?.full_name ?? "—"} ·{" "}
                {new Date(n.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </li>
          ))}
          {notes?.length === 0 && <li className="text-sm text-slate-500">No notes yet.</li>}
        </ul>
      </div>
    </div>
  );
}
