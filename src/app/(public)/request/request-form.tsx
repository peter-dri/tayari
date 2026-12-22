"use client";

import { useActionState, useState } from "react";
import { submitRequest, type FormState } from "@/app/actions";
import type { Service } from "@/lib/services";

export function RequestForm({ services, initialService }: { services: Service[]; initialService?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitRequest, undefined);
  const initialMatch = services.find((s) => s.slug === initialService);
  const [service, setService] = useState(initialMatch?.slug ?? "");
  const selected = services.find((s) => s.slug === service);
  const v = state?.values ?? {};

  return (
    <form action={action} className="card space-y-5">
      <div>
        <label htmlFor="service" className="label">What do you need?</label>
        <select
          id="service"
          name="service"
          required
          value={service}
          onChange={(e) => setService(e.target.value)}
          className="input"
        >
          <option value="" disabled>Choose a service…</option>
          {services.map((s) => (
            <option key={s.slug} value={s.slug}>{s.name}</option>
          ))}
        </select>
        {selected && <p className="mt-2 text-sm text-slate-600">{selected.description}</p>}
      </div>

      {(selected?.disclaimer || selected?.ack_label) && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm text-amber-900">
          {selected.disclaimer && <p>{selected.disclaimer}</p>}
          {selected.ack_label && (
            <label className={`${selected.disclaimer ? "mt-3 " : ""}flex items-start gap-2.5 font-medium`}>
              <input type="checkbox" name="passport_ack" required className="mt-0.5 h-4 w-4 accent-brand-600" />
              {selected.ack_label}
            </label>
          )}
        </div>
      )}

      <div>
        <label htmlFor="full_name" className="label">Full name</label>
        <input id="full_name" name="full_name" defaultValue={v.full_name} required minLength={2} maxLength={120} autoComplete="name" className="input" />
      </div>

      <div>
        <label htmlFor="phone" className="label">WhatsApp / phone number</label>
        <input
          id="phone"
          name="phone"
          defaultValue={v.phone}
          type="tel"
          inputMode="tel"
          required
          placeholder="07XX XXX XXX"
          autoComplete="tel"
          className="input"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="label">Email <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="email" name="email" defaultValue={v.email} type="email" autoComplete="email" className="input" />
        </div>

        <div>
          <label htmlFor="location" className="label">Town / county <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="location" name="location" defaultValue={v.location} maxLength={80} className="input" />
        </div>
      </div>

      <div>
        <label htmlFor="details" className="label">Tell us more</label>
        <textarea
          id="details"
          name="details"
          defaultValue={v.details}
          required
          minLength={5}
          maxLength={4000}
          rows={5}
          placeholder={selected?.placeholder ?? "Describe what you need help with…"}
          className="input"
        />
      </div>

      {/* Honeypot for bots — hidden from people */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>
      )}

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Sending…" : "Submit request"}
      </button>
      <p className="text-center text-xs text-slate-500">
        Free to submit. You only pay after we agree on the plan.
      </p>
    </form>
  );
}
