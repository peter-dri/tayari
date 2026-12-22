import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { toggleService } from "../../actions";
import type { Service } from "@/lib/services";
import { CopyButton } from "../requests/[id]/copy-button";
import { CreateServiceForm, DeleteServiceButton, EditServiceForm } from "./service-forms";

export default function AdminServicesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading services…</p>}>
      <ServicesManager />
    </Suspense>
  );
}

async function ServicesManager() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("services")
    .select("slug, name, who, description, placeholder, disclaimer, ack_label, icon, sort_order, active, default_amount, default_deposit")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  const services = (data ?? []) as Service[];
  const activeCount = services.filter((s) => s.active).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Services</h1>
        <p className="mt-1 text-sm text-slate-600">
          {activeCount} active · {services.length} total. Changes appear immediately on the site.
        </p>
      </div>

      <CreateServiceForm />

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Could not load services.</p>
      )}

      <div className="space-y-3">
        {services.map((s) => (
          <div key={s.slug} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{s.name}</h3>
                  <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                    {s.slug}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                      s.active
                        ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                        : "bg-slate-100 text-slate-600 ring-slate-200"
                    }`}
                  >
                    {s.active ? "Active" : "Hidden"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{s.description}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {s.who ? `${s.who} · ` : ""}Order #{s.sort_order}
                  {s.default_amount != null ? ` · Default KES ${Number(s.default_amount).toLocaleString("en-KE")}` : ""}
                  {s.default_deposit != null ? ` (deposit KES ${Number(s.default_deposit).toLocaleString("en-KE")})` : ""}
                  {s.ack_label ? " · Confirmation required" : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton
                  value={`https://www.tayari.tech/request?service=${s.slug}`}
                  label="Copy link"
                />
                <form action={toggleService.bind(null, s.slug, !s.active)}>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    {s.active ? "Hide" : "Show"}
                  </button>
                </form>
              </div>
            </div>

            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium text-brand-600 hover:text-brand-700">
                Edit service
              </summary>
              <EditServiceForm service={s} />
              <DeleteServiceButton slug={s.slug} />
            </details>
          </div>
        ))}
        {services.length === 0 && !error && (
          <p className="py-8 text-center text-sm text-slate-500">No services yet. Add one above.</p>
        )}
      </div>
    </div>
  );
}
