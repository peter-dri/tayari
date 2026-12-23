"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitRequest, type FormState } from "@/app/actions";
import { CANCELLATION_FEE_PERCENT, type Service } from "@/lib/services";

const ACCEPT_FILES = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp";
const MAX_FILE_BYTES = 4 * 1024 * 1024;

export function RequestForm({ services, initialService }: { services: Service[]; initialService?: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<FormState, FormData>(submitRequest, undefined);
  const initialMatch = services.find((s) => s.slug === initialService);
  const [service, setService] = useState(initialMatch?.slug ?? "");
  const [fullName, setFullName] = useState(state?.values?.full_name ?? "");
  const [phone, setPhone] = useState(state?.values?.phone ?? "");
  const [primaryFile, setPrimaryFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFailedRef, setUploadFailedRef] = useState<{ ref: string; service: string; message: string } | null>(null);
  const handledRef = useRef<string | null>(null);
  const selected = services.find((s) => s.slug === service);
  const v = state?.values ?? {};

  function validateFile(file: File): string | null {
    if (file.size > MAX_FILE_BYTES) {
      return `"${file.name}" is larger than 4 MB. Please pick a smaller file.`;
    }
    return null;
  }

  function handlePrimaryChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const f = e.target.files?.[0] ?? null;
    if (f) {
      const err = validateFile(f);
      if (err) {
        setFileError(err);
        e.target.value = "";
        setPrimaryFile(null);
        return;
      }
    }
    setPrimaryFile(f);
  }

  function handleExtraChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const list = Array.from(e.target.files ?? []).slice(0, 2);
    for (const f of list) {
      const err = validateFile(f);
      if (err) {
        setFileError(err);
        e.target.value = "";
        setExtraFiles([]);
        return;
      }
    }
    setExtraFiles(list);
  }

  useEffect(() => {
    const uploaded = state?.uploaded;
    if (!uploaded || handledRef.current === uploaded.ref) return;
    handledRef.current = uploaded.ref;

    const primaryCategory = uploaded.service === "sponsors" ? "abstract" : "cv";
    const queue: { category: string; file: File }[] = [];
    if (primaryFile) queue.push({ category: primaryCategory, file: primaryFile });
    for (const f of extraFiles) queue.push({ category: "supporting", file: f });

    const dest = `/request/sent?ref=${encodeURIComponent(uploaded.ref)}&service=${encodeURIComponent(uploaded.service)}`;
    if (queue.length === 0) {
      router.push(dest);
      return;
    }

    let cancelled = false;
    (async () => {
      setUploading(true);
      try {
        for (const item of queue) {
          const body = new FormData();
          body.set("ref", uploaded.ref);
          body.set("token", uploaded.uploadToken);
          body.set("category", item.category);
          body.set("file", item.file);
          const res = await fetch("/api/requests/upload", { method: "POST", body });
          if (!res.ok) {
            const data = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(data?.error || `Could not upload ${item.file.name}.`);
          }
        }
        if (!cancelled) router.push(dest);
      } catch (err) {
        if (!cancelled) {
          setUploading(false);
          setUploadFailedRef({
            ref: uploaded.ref,
            service: uploaded.service,
            message: err instanceof Error ? err.message : "Could not upload one of your documents.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state?.uploaded, primaryFile, extraFiles, router]);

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
  const hasFiles = Boolean(primaryFile) || extraFiles.length > 0;

  if (uploadFailedRef) {
    const dest = `/request/sent?ref=${encodeURIComponent(uploadFailedRef.ref)}&service=${encodeURIComponent(uploadFailedRef.service)}`;
    return (
      <div className="card space-y-4">
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-950">
          <p className="font-semibold">Your request was saved (Ref: {uploadFailedRef.ref}).</p>
          <p className="mt-1">
            However, a document failed to upload: {uploadFailedRef.message} You can share your files with us on WhatsApp after continuing.
          </p>
        </div>
        <Link href={dest} className="btn-primary w-full">
          Continue to confirmation →
        </Link>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={rememberContact} className="card space-y-5">
      <div>
        <label htmlFor="service" className="label">What do you need?</label>
        <select
          id="service"
          name="service"
          required
          value={service}
          onChange={(e) => {
            setService(e.target.value);
            setPrimaryFile(null);
            setExtraFiles([]);
            setFileError(null);
          }}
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
                placeholder="e.g. Tharaka University"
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

          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <p className="text-sm font-semibold text-slate-800">
              Documents <span className="font-normal text-slate-400">(optional · PDF, Word, or image, max 4 MB each)</span>
            </p>
            <div>
              <label htmlFor="cv_file" className="label">CV / Resume</label>
              <input
                id="cv_file"
                type="file"
                accept={ACCEPT_FILES}
                onChange={handlePrimaryChange}
                className="block w-full text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
              />
              {primaryFile && <p className="mt-1 text-xs text-slate-500">{primaryFile.name}</p>}
            </div>
            <div>
              <label htmlFor="supporting_files" className="label">
                Other documents <span className="font-normal text-slate-400">(up to 2 — e.g. intro letter, transcript)</span>
              </label>
              <input
                id="supporting_files"
                type="file"
                multiple
                accept={ACCEPT_FILES}
                onChange={handleExtraChange}
                className="block w-full text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
              />
              {extraFiles.length > 0 && (
                <p className="mt-1 text-xs text-slate-500">{extraFiles.map((f) => f.name).join(", ")}</p>
              )}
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
              placeholder="e.g. Student project, campus tech week, university event"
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

          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <p className="text-sm font-semibold text-slate-800">
              Documents <span className="font-normal text-slate-400">(optional · PDF, Word, or image, max 4 MB each)</span>
            </p>
            <div>
              <label htmlFor="abstract_file" className="label">Abstract / proposal</label>
              <input
                id="abstract_file"
                type="file"
                accept={ACCEPT_FILES}
                onChange={handlePrimaryChange}
                className="block w-full text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
              />
              {primaryFile && <p className="mt-1 text-xs text-slate-500">{primaryFile.name}</p>}
            </div>
            <div>
              <label htmlFor="sponsor_supporting_files" className="label">
                Other documents <span className="font-normal text-slate-400">(up to 2 — e.g. budget, event poster)</span>
              </label>
              <input
                id="sponsor_supporting_files"
                type="file"
                multiple
                accept={ACCEPT_FILES}
                onChange={handleExtraChange}
                className="block w-full text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
              />
              {extraFiles.length > 0 && (
                <p className="mt-1 text-xs text-slate-500">{extraFiles.map((f) => f.name).join(", ")}</p>
              )}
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
      <input type="hidden" name="has_files" value={hasFiles ? "1" : "0"} />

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

      {fileError && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{fileError}</p>
      )}

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>
      )}

      <button type="submit" disabled={pending || uploading} className="btn-primary w-full">
        {uploading ? "Uploading documents…" : pending ? "Sending…" : "Submit request"}
      </button>
      <p className="text-center text-xs text-slate-500">
        Free to submit. You only pay after we agree on the plan.
      </p>
    </form>
  );
}
