import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { getService, statusInfo } from "@/lib/services";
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

async function Detail({ params }: { params: PageProps<"/admin/requests/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, user } = await requireStaff();

  const [{ data: r }, { data: notes }, { data: staff }] = await Promise.all([
    supabase.from("requests").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("request_notes")
      .select("id, body, created_at, author:author_id(full_name)")
      .eq("request_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("staff").select("user_id, full_name").order("full_name"),
  ]);
  if (!r) notFound();

  const service = getService(r.service);
  const firstName = r.full_name.split(" ")[0];
  const clientWa = toInternational(r.phone);
  const greet = `Hello ${firstName}, this is ${user.name} from Tayari regarding your ${service?.name ?? ""} request (Ref ${r.ref}).`;
  const payMsg =
    r.agreed_amount != null && MPESA_TILL
      ? `Hello ${firstName}, as agreed, please pay KES ${Number(r.agreed_amount).toLocaleString("en-KE")} via M-Pesa Buy Goods, Till Number ${MPESA_TILL} (${MPESA_NAME}). Then send us the M-Pesa confirmation message. Ref: ${r.ref}.`
      : null;

  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-brand-600 hover:underline">← All requests</Link>

      <div className="card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">{r.full_name}</h1>
            <p className="text-sm text-slate-600">
              {service?.name ?? r.service} · <span className="font-mono">{r.ref}</span>
            </p>
          </div>
          <StatusBadge status={r.status} label={statusInfo(r.status).label} />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Phone</dt><dd><a href={`tel:${r.phone}`} className="font-medium text-brand-700">{r.phone}</a></dd></div>
          <div><dt className="text-slate-500">Email</dt><dd>{r.email ? <a href={`mailto:${r.email}`} className="font-medium text-brand-700">{r.email}</a> : "—"}</dd></div>
          <div><dt className="text-slate-500">Location</dt><dd>{r.location ?? "—"}</dd></div>
          <div><dt className="text-slate-500">Submitted</dt><dd>{new Date(r.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
        </dl>

        <div className="mt-4">
          <p className="text-sm text-slate-500">Details</p>
          <p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm">{r.details}</p>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <a href={whatsappLink(clientWa, greet)} target="_blank" rel="noreferrer" className="btn-whatsapp">
            Chat on WhatsApp
          </a>
          {payMsg && (
            <a href={whatsappLink(clientWa, payMsg)} target="_blank" rel="noreferrer" className="btn-outline">
              Send payment details
            </a>
          )}
        </div>
      </div>

      <UpdateForm
        id={r.id}
        status={r.status}
        agreedAmount={r.agreed_amount}
        mpesaCode={r.mpesa_code}
        assignedTo={r.assigned_to}
        staff={staff ?? []}
        paidAt={r.paid_at}
      />

      <div className="card">
        <h2 className="font-semibold">Notes & activity</h2>
        <NoteForm id={r.id} />
        <ul className="mt-4 space-y-3">
          {notes?.map((n) => (
            <li key={n.id} className="border-l-2 border-slate-200 pl-3 text-sm">
              <p className="whitespace-pre-wrap">{n.body}</p>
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
