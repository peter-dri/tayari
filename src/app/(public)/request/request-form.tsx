"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { submitRequest, type FormState } from "@/app/actions";
import { CANCELLATION_FEE_PERCENT, type Service } from "@/lib/services";

export function RequestForm({ services, initialService }: { services: Service[]; initialService?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitRequest, undefined);
  const initialMatch = services.find((s) => s.slug === initialService);
  const [service, setService] = useState(initialMatch?.slug ?? "");
  const [fullName, setFullName] = useState(state?.values?.full_name ?? "");
  const [phone, setPhone] = useState(state?.values?.phone ?? "");
  const selected = services.find((s) => s.slug === service);
  const v = state?.values ?? {};

  useEffect(() => {
    try {
      if (!state?.values?.full_name) {
        const savedName = (localStorage.getItem("tayari_last_name") ?? "").trim();
        if (savedName) setFullName(savedName);
      }
      if (!state?.values?.phone) {
        const savedPhone = (localStorage.getItem("tayari_last_phone") ?? "").trim();
        if (savedPhone) setPhone(savedPhone);
      }
    } catch {
      // Ignore storage errors (e.g. private browsing).
    }
  }, [state?.values?.full_name, state?.values?.phone]);

  function rememberContact() {
    try {
      if (fullName.trim()) localStorage.setItem("tayari_last_name", fullName.trim());
      if (phone.trim()) localStorage.setItem("tayari_last_phone", phone.trim());
    } catch {
      // Ignore storage errors.
    }
  }

  const isPlacement = service === "attachment" || service === "internship";
  const isSponsors = service === "sponsors";
  const isPassport = service === "passport";
  const isCustom = Boolean(service) && !isPlacement && !isSponsors && !isPassport;

  return (
    <form action={action} onSubmit={rememberContact} className="card space-y-5">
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
        <input
          id="full_name"
          name="full_name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          className="input"
        />
      </div>

      <div>
        <label htmlFor="phone" className="label">WhatsApp / phone number</label>
        <input
          id="phone"
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          type="tel"
          inputMode="tel"
          required
          placeholder="07XX XXX XXX"
          autoComplete="tel"
          className="input"
        />
      </div>

      {isPlacement && (
        <>
          <div>
            <label htmlFor="course" className="label">Course / field of study</label>
            <input
              id="course"
              name="course"
              defaultValue={v.course}
              required
              minLength={2}
              maxLength={120}
              placeholder="e.g. BSc Computer Science"
              className="input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="institution" className="label">Institution</label>
              <input
                id="institution"
                name="institution"
                defaultValue={v.institution}
                required
                minLength={2}
                maxLength={120}
                placeholder="e.g. University of Nairobi"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="year" className="label">Year of study</label>
              <input
                id="year"
                name="year"
                defaultValue={v.year}
                required
                maxLength={40}
                placeholder="e.g. Year 3 / Graduate"
                className="input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="location" className="label">Preferred location</label>
              <input
                id="location"
                name="location"
                defaultValue={v.location}
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Nairobi, Mombasa, Kisumu"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="start_date" className="label">Preferred start date</label>
              <input
                id="start_date"
                name="start_date"
                type="date"
                defaultValue={v.start_date}
                required
                className="input"
              />
            </div>
          </div>

          <details className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              More details <span className="font-normal text-slate-400">(optional)</span>
            </summary>
            <div className="mt-3 space-y-4">
              <div>
                <label htmlFor="email" className="label">Email <span className="font-normal text-slate-400">(optional)</span></label>
                <input id="email" name="email" defaultValue={v.email} type="email" autoComplete="email" className="input" />
              </div>

              <div>
                <label htmlFor="notes" className="label">Anything else? <span className="font-normal text-slate-400">(optional)</span></label>
                <textarea
                  id="notes"
                  name="notes"
                  defaultValue={v.notes}
                  maxLength={1500}
                  rows={2}
                  placeholder="Preferred organisations, duration, or other details…"
                  className="input"
                />
              </div>
            </div>
          </details>
        </>
      )}

      {isSponsors && (
        <>
          <div>
            <label htmlFor="sponsor_for" className="label">What is it for?</label>
            <input
              id="sponsor_for"
              name="sponsor_for"
              defaultValue={v.sponsor_for}
              required
              minLength={3}
              maxLength={200}
              placeholder="e.g. Final-year project, campus tech week, university event"
              className="input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sponsor_amount" className="label">Amount needed (KES)</label>
              <input
                id="sponsor_amount"
                name="sponsor_amount"
                defaultValue={v.sponsor_amount}
                required
                maxLength={60}
                placeholder="e.g. KES 50,000"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="sponsor_deadline" className="label">Deadline</label>
              <input
                id="sponsor_deadline"
                name="sponsor_deadline"
                type="date"
                defaultValue={v.sponsor_deadline}
                required
                className="input"
              />
            </div>
          </div>

          <details className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              More details <span className="font-normal text-slate-400">(optional)</span>
            </summary>
            <div className="mt-3 space-y-4">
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
                <label htmlFor="notes" className="label">Anything else? <span className="font-normal text-slate-400">(optional)</span></label>
                <textarea
                  id="notes"
                  name="notes"
                  defaultValue={v.notes}
                  maxLength={1500}
                  rows={2}
                  placeholder="Any extra context for potential sponsors…"
                  className="input"
                />
              </div>
            </div>
          </details>
        </>
      )}

      {isPassport && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="passport_date" className="label">Application date</label>
              <input
                id="passport_date"
                name="passport_date"
                type="date"
                defaultValue={v.passport_date}
                required
                className="input"
              />
            </div>

            <div>
              <label htmlFor="passport_office" className="label">Collection office</label>
              <input
                id="passport_office"
                name="passport_office"
                defaultValue={v.passport_office}
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Nyayo House (Nairobi), Mombasa, Kisumu, Eldoret"
                className="input"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Never share your eCitizen password — we will never ask for it.
          </p>
        </div>
      )}

      {isCustom && (
        <>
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
        </>
      )}

      {/* Honeypot for bots — hidden from people */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm text-slate-700">
        <input type="checkbox" name="terms_ack" required className="mt-0.5 h-4 w-4 accent-brand-600" />
        <span>
          I agree to Tayari&apos;s{" "}
          <Link href="/terms" target="_blank" className="font-medium text-brand-600 underline hover:text-brand-700">
            Terms &amp; Conditions
          </Link>{" "}
          ({CANCELLATION_FEE_PERCENT}% of any amount paid is non-refundable if I cancel).
        </span>
      </label>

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
