"use client";

import { useActionState, useEffect, useRef } from "react";
import { addNote, updateRequest, type AdminState } from "../../../actions";
import { STATUSES } from "@/lib/services";

type Props = {
  id: string;
  status: string;
  agreedAmount: number | null;
  mpesaCode: string | null;
  assignedTo: string | null;
  paidAt: string | null;
  staff: { user_id: string; full_name: string }[];
};

export function UpdateForm(p: Props) {
  const [state, action, pending] = useActionState<AdminState, FormData>(updateRequest.bind(null, p.id), undefined);
  // key forces the uncontrolled fields to pick up fresh server values after saving
  const key = `${p.status}-${p.agreedAmount}-${p.mpesaCode}-${p.assignedTo}`;

  return (
    <form key={key} action={action} className="card space-y-4">
      <h2 className="font-semibold text-slate-900">Update</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select id="status" name="status" defaultValue={p.status} className="input">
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
        <div>
          <label htmlFor="agreed_amount" className="label">Agreed amount (KES)</label>
          <input id="agreed_amount" name="agreed_amount" inputMode="decimal" defaultValue={p.agreedAmount ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="mpesa_code" className="label">M-Pesa code</label>
          <input id="mpesa_code" name="mpesa_code" defaultValue={p.mpesaCode ?? ""} className="input font-mono uppercase" placeholder="e.g. SLK4XXXXXX" />
          {p.paidAt && <p className="mt-1 text-xs text-slate-500">Paid {new Date(p.paidAt).toLocaleString("en-KE")}</p>}
        </div>
      </div>
      {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700">{state.ok}</p>}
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
