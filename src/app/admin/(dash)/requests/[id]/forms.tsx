"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addNote, updateRequest, type AdminState } from "../../../actions";
import { REJECTION_REASONS, STATUSES } from "@/lib/services";

type Props = {
  id: string;
  refCode: string;
  status: string;
  agreedAmount: number | null;
  depositAmount: number | null;
  defaultAmount: number | null;
  defaultDeposit: number | null;
  mpesaCode: string | null;
  assignedTo: string | null;
  paidAt: string | null;
  balanceDue: number;
  rejectionReason: string | null;
  rejectionNote: string | null;
  nextWhatsapp: { label: string; href: string } | null;
  staff: { user_id: string; full_name: string }[];
};

export function UpdateForm(p: Props) {
  const [state, action, pending] = useActionState<AdminState, FormData>(updateRequest.bind(null, p.id), undefined);
  const [status, setStatus] = useState(p.status);
  const showAmount = status === "agreed" || status === "in_progress" || status === "completed";
  const showMpesa = status === "in_progress" || status === "completed";

  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-semibold text-slate-900">Update</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select
            id="status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input"
          >
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="assigned_to" className="label">Handled by</label>
          <select id="assigned_to" name="assigned_to" defaultValue={p.assignedTo ?? ""} className="input">
            <option value="">Unassigned</option>
            {p.staff.map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}
          </select>
        </div>
        {showAmount && (
          <>
            <div>
              <label htmlFor="agreed_amount" className="label">Agreed amount (KES)</label>
              <input
                id="agreed_amount"
                name="agreed_amount"
                inputMode="decimal"
                required={status === "agreed"}
                defaultValue={p.agreedAmount ?? p.defaultAmount ?? ""}
                placeholder="e.g. 2000"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="deposit_amount" className="label">
                Deposit amount (KES) <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="deposit_amount"
                name="deposit_amount"
                inputMode="decimal"
                defaultValue={p.depositAmount ?? p.defaultDeposit ?? ""}
                placeholder="Leave blank for full amount"
                className="input"
              />
            </div>
          </>
        )}
        {showMpesa && (
          <div>
            <label htmlFor="mpesa_code" className="label">
              Payment ref / M-Pesa code{" "}
              {status === "in_progress" && (
                <span className="font-normal text-slate-400">(defaults to Ref {p.refCode})</span>
              )}
            </label>
            <input
              id="mpesa_code"
              name="mpesa_code"
              defaultValue={p.mpesaCode ?? ""}
              className="input font-mono uppercase"
              placeholder={`e.g. ${p.refCode} or SLK4XXXXXX`}
            />
            {p.paidAt && <p className="mt-1 text-xs text-slate-500">Paid {new Date(p.paidAt).toLocaleString("en-KE")}</p>}
          </div>
        )}
      </div>

      {status === "completed" && p.balanceDue > 0 && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-950">
          <p>
            A balance of <span className="font-semibold">KES {p.balanceDue.toLocaleString("en-KE")}</span> is still
            pending. If you mark this done now, the client tracker will show{" "}
            <strong>&ldquo;Pay the balance to complete&rdquo;</strong> until paid.
          </p>
          <label className="mt-2.5 flex items-start gap-2.5 font-medium">
            <input type="checkbox" name="confirm_unpaid" className="mt-0.5 h-4 w-4 accent-brand-600" />
            Mark ready — wait for balance to complete
          </label>
        </div>
      )}

      {status === "rejected" && (
        <div className="space-y-3 rounded-xl border border-red-200/80 bg-red-50/50 p-4">
          <div>
            <label htmlFor="rejection_reason" className="label text-red-900">Reason for rejecting</label>
            <select
              id="rejection_reason"
              name="rejection_reason"
              required
              defaultValue={p.rejectionReason ?? ""}
              className="input"
            >
              <option value="" disabled>Choose a reason…</option>
              {REJECTION_REASONS.map((reason) => (
                <option key={reason.value} value={reason.value}>{reason.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rejection_note" className="label text-red-900">
              Note for client <span className="font-normal text-red-700/70">(optional — required if &ldquo;Other&rdquo;)</span>
            </label>
            <textarea
              id="rejection_note"
              name="rejection_note"
              rows={2}
              maxLength={500}
              defaultValue={p.rejectionNote ?? ""}
              placeholder="Shown to the client on /track (e.g. please share your course and preferred dates)…"
              className="input"
            />
          </div>
        </div>
      )}

      {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm font-medium text-brand-700">
          <span>{state.ok}</span>
          {p.nextWhatsapp && (
            <a
              href={p.nextWhatsapp.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1ebe5b]"
            >
              {p.nextWhatsapp.label} on WhatsApp →
            </a>
          )}
        </div>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

export function NoteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(addNote.bind(null, id), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="mt-3 space-y-2">
      <textarea name="body" rows={2} required placeholder="Add a note (call outcome, leads contacted, next steps…)" className="input" />
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn-outline">{pending ? "Adding…" : "Add note"}</button>
    </form>
  );
}
