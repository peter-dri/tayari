"use client";

import { useActionState, useEffect, useRef } from "react";
import { createService, deleteService, updateService, type AdminState } from "../../actions";
import { SERVICE_ICONS, type Service } from "@/lib/services";

export function CreateServiceForm() {
  const [state, action, pending] = useActionState<AdminState, FormData>(createService, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="card space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">Add a service</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-name" className="label">Service name</label>
          <input id="new-name" name="name" required minLength={2} maxLength={80} placeholder="e.g. CV review" className="input" />
        </div>
        <div>
          <label htmlFor="new-who" className="label">Who it&apos;s for <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="new-who" name="who" maxLength={80} placeholder="e.g. Graduates" className="input" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="new-icon" className="label">Icon</label>
          <select id="new-icon" name="icon" defaultValue="other" className="input">
            {SERVICE_ICONS.map((ic) => (
              <option key={ic.value} value={ic.value}>{ic.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="new-order" className="label">Display order</label>
          <input id="new-order" name="sort_order" type="number" defaultValue={100} className="input" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-amount" className="label">Default fee (KES) <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="new-amount" name="default_amount" inputMode="decimal" placeholder="e.g. 2000" className="input" />
        </div>
        <div>
          <label htmlFor="new-deposit" className="label">Default deposit (KES) <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="new-deposit" name="default_deposit" inputMode="decimal" placeholder="e.g. 500" className="input" />
        </div>
      </div>

      <div>
        <label htmlFor="new-description" className="label">Short description</label>
        <input
          id="new-description"
          name="description"
          required
          minLength={2}
          maxLength={300}
          placeholder="One line shown on the home page and request form."
          className="input"
        />
      </div>

      <div>
        <label htmlFor="new-placeholder" className="label">Form prompt <span className="font-normal text-slate-400">(optional)</span></label>
        <input
          id="new-placeholder"
          name="placeholder"
          maxLength={300}
          placeholder="Hint shown inside the details box…"
          className="input"
        />
      </div>

      <details className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
        <summary className="cursor-pointer text-sm font-medium text-slate-700">
          Optional disclaimer &amp; confirmation checkbox
        </summary>
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor="new-slug" className="label">Custom slug <span className="font-normal text-slate-400">(auto-generated if blank)</span></label>
            <input id="new-slug" name="slug" maxLength={50} placeholder="e.g. cv-review" className="input font-mono text-sm" />
          </div>
          <div>
            <label htmlFor="new-disclaimer" className="label">Disclaimer text</label>
            <textarea id="new-disclaimer" name="disclaimer" rows={2} maxLength={500} placeholder="Shown when a client picks this service…" className="input" />
          </div>
          <div>
            <label htmlFor="new-ack" className="label">Required confirmation checkbox label</label>
            <input id="new-ack" name="ack_label" maxLength={200} placeholder="e.g. I have already submitted my application." className="input" />
          </div>
        </div>
      </details>

      {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700">{state.ok}</p>}

      <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
        {pending ? "Adding…" : "Add service"}
      </button>
    </form>
  );
}

export function EditServiceForm({ service: s }: { service: Service }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(
    updateService.bind(null, s.slug),
    undefined,
  );
  const key = `${s.name}-${s.who}-${s.description}-${s.placeholder}-${s.disclaimer}-${s.ack_label}-${s.icon}-${s.sort_order}-${s.active}-${s.default_amount}-${s.default_deposit}`;

  return (
    <form key={key} action={action} className="mt-4 space-y-4 border-t border-slate-100 pt-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`name-${s.slug}`} className="label">Service name</label>
          <input id={`name-${s.slug}`} name="name" required minLength={2} maxLength={80} defaultValue={s.name} className="input" />
        </div>
        <div>
          <label htmlFor={`who-${s.slug}`} className="label">Who it&apos;s for</label>
          <input id={`who-${s.slug}`} name="who" maxLength={80} defaultValue={s.who} className="input" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor={`icon-${s.slug}`} className="label">Icon</label>
          <select id={`icon-${s.slug}`} name="icon" defaultValue={s.icon} className="input">
            {SERVICE_ICONS.map((ic) => (
              <option key={ic.value} value={ic.value}>{ic.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`order-${s.slug}`} className="label">Display order</label>
          <input id={`order-${s.slug}`} name="sort_order" type="number" defaultValue={s.sort_order} className="input" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`amt-${s.slug}`} className="label">Default fee (KES) <span className="font-normal text-slate-400">(optional)</span></label>
          <input id={`amt-${s.slug}`} name="default_amount" inputMode="decimal" defaultValue={s.default_amount ?? ""} placeholder="e.g. 2000" className="input" />
        </div>
        <div>
          <label htmlFor={`dep-${s.slug}`} className="label">Default deposit (KES) <span className="font-normal text-slate-400">(optional)</span></label>
          <input id={`dep-${s.slug}`} name="default_deposit" inputMode="decimal" defaultValue={s.default_deposit ?? ""} placeholder="e.g. 500" className="input" />
        </div>
      </div>

      <div>
        <label htmlFor={`desc-${s.slug}`} className="label">Short description</label>
        <input id={`desc-${s.slug}`} name="description" required minLength={2} maxLength={300} defaultValue={s.description} className="input" />
      </div>

      <div>
        <label htmlFor={`ph-${s.slug}`} className="label">Form prompt</label>
        <input id={`ph-${s.slug}`} name="placeholder" maxLength={300} defaultValue={s.placeholder} className="input" />
      </div>

      <div>
        <label htmlFor={`disc-${s.slug}`} className="label">Disclaimer <span className="font-normal text-slate-400">(optional)</span></label>
        <textarea id={`disc-${s.slug}`} name="disclaimer" rows={2} maxLength={500} defaultValue={s.disclaimer ?? ""} className="input" />
      </div>

      <div>
        <label htmlFor={`ack-${s.slug}`} className="label">Required confirmation checkbox label <span className="font-normal text-slate-400">(optional)</span></label>
        <input id={`ack-${s.slug}`} name="ack_label" maxLength={200} defaultValue={s.ack_label ?? ""} className="input" />
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
        <input type="checkbox" name="active" defaultChecked={s.active} className="h-4 w-4 accent-brand-600" />
        Visible to clients on the home page and request form
      </label>

      {state?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700">{state.ok}</p>}

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save service"}
      </button>
    </form>
  );
}

export function DeleteServiceButton({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(
    deleteService.bind(null, slug),
    undefined,
  );

  return (
    <form action={action} className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
      <div className="min-w-0 flex-1">
        {state?.error ? (
          <p role="alert" className="text-sm text-red-700">{state.error}</p>
        ) : (
          <p className="text-xs text-slate-500">
            Delete only works if no requests use this service; otherwise hide it.
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
    </form>
  );
}
