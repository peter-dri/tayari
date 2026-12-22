import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { rejectionReasonInfo, statusInfo } from "@/lib/services";
import { toInternational, whatsappLink } from "@/lib/contact";
import { StatusBadge } from "../../status-badge";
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
  const { status, firstName, staffName, servicePart, ref, agreedAmount, mpesaCode, hasPayMsg } = opts;
  switch (status) {
    case "contacted":
      return {
        label: "Send contacted update",
        message: `Hello ${firstName}, this is ${staffName} from Tayari regarding your ${servicePart}request (Ref ${ref}). We have reviewed your details and are ready to discuss the next steps with you. Let us know when you're free to chat.`,
      };
    case "agreed":
      if (hasPayMsg) return null;
      return {
        label: "Send agreed update",
        message: `Hello ${firstName}, thank you for confirming your ${servicePart}request (Ref ${ref}).${agreedAmount != null ? ` As agreed, the fee is KES ${Number(agreedAmount).toLocaleString("en-KE")}.` : ""} We will share the M-Pesa payment details shortly so we can get started.`,
      };
    case "paid":
      return {
        label: "Send payment confirmation",
        message: `Hello ${firstName}, we have received your M-Pesa payment${mpesaCode ? ` (Code: ${mpesaCode})` : ""} for your ${servicePart}request (Ref ${ref}). Thank you — we are now moving ahead with your process. You can track progress anytime at https://tayari.tech/track.`,
      };
    case "in_progress":
      return {
        label: "Send progress update",
        message: `Hello ${firstName}, quick update on your ${servicePart}request (Ref ${ref}): we are actively working on it and following up on the best options for you. We will update you as soon as there is progress, or you can check anytime at https://tayari.tech/track.`,
      };
    case "completed":
      return {
        label: "Send completion notice",
        message: `Hello ${firstName}, great news! Your ${servicePart}request (Ref ${ref}) has been completed. Thank you for trusting Tayari — feel free to reach out anytime if you need anything else.`,
      };
    case "closed":
      return {
        label: "Send closed notice",
        message: `Hello ${firstName}, your ${servicePart}request (Ref ${ref}) has now been closed. Thank you for reaching out to Tayari — feel free to message us anytime if you need help in the future.`,
      };
    default:
      return null;
  }
}

async function Detail({ params }: { params: PageProps<"/admin/requests/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, user } = await requireStaff();

  const [{ data: r }, { data: notes }, { data: staff }, { data: svcRows }] = await Promise.all([
    supabase.from("requests").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("request_notes")
      .select("id, body, created_at, author:author_id(full_name)")
      .eq("request_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("staff").select("user_id, full_name").order("full_name"),
    supabase.from("services").select("slug, name"),
  ]);
  if (!r) notFound();

  const serviceName = (svcRows ?? []).find((s) => s.slug === r.service)?.name;
  const servicePart = serviceName ? `${serviceName} ` : "";
  const firstName = r.full_name.split(" ")[0];
  const clientWa = toInternational(r.phone);
  const greet = `Hello ${firstName}, this is ${user.name} from Tayari regarding your ${servicePart}request (Ref ${r.ref}).`;
  const rejectionInfo = rejectionReasonInfo(r.rejection_reason);
  const rejectMsg =
    r.status === "rejected"
      ? `Hello ${firstName}, regarding your ${servicePart}request (Ref ${r.ref}): ${r.rejection_note || rejectionInfo?.client || "we are unable to proceed at this time."} Feel free to reply here if you have questions.`
      : null;
  const payMsg =
    r.agreed_amount != null && MPESA_TILL
      ? `Hello ${firstName}, as agreed, please pay KES ${Number(r.agreed_amount).toLocaleString("en-KE")} via M-Pesa Buy Goods, Till Number ${MPESA_TILL} (${MPESA_NAME}). Then send us the M-Pesa confirmation message. Ref: ${r.ref}.`
      : null;
  const statusUpdate = getStatusUpdate({
    status: r.status,
    firstName,
    staffName: user.name,
    servicePart,
    ref: r.ref,
    agreedAmount: r.agreed_amount,
    mpesaCode: r.mpesa_code,
    hasPayMsg: Boolean(payMsg),
  });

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
          <div><dt className="text-xs font-medium text-slate-500">Phone</dt><dd className="mt-0.5"><a href={`tel:${r.phone}`} className="font-medium text-brand-600 hover:underline">{r.phone}</a></dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Email</dt><dd className="mt-0.5">{r.email ? <a href={`mailto:${r.email}`} className="font-medium text-brand-600 hover:underline">{r.email}</a> : "—"}</dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Location</dt><dd className="mt-0.5 text-slate-800">{r.location ?? "—"}</dd></div>
          <div><dt className="text-xs font-medium text-slate-500">Submitted</dt><dd className="mt-0.5 text-slate-800">{new Date(r.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
        </dl>

        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Details</p>
          <p className="mt-1.5 whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-800">
            {r.details}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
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
      </div>

      <UpdateForm
        key={`${r.status}-${r.agreed_amount}-${r.mpesa_code}-${r.assigned_to}-${r.rejection_reason}-${r.rejection_note}`}
        id={r.id}
        status={r.status}
        agreedAmount={r.agreed_amount}
        mpesaCode={r.mpesa_code}
        assignedTo={r.assigned_to}
        rejectionReason={r.rejection_reason}
        rejectionNote={r.rejection_note}
        staff={staff ?? []}
        paidAt={r.paid_at}
      />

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
