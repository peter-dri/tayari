import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { STATUSES, getService, statusInfo } from "@/lib/services";
import { StatusBadge } from "./status-badge";

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading requests…</p>}>
      <RequestList searchParams={searchParams} />
    </Suspense>
  );
}

const OPEN = ["new", "contacted", "agreed", "paid", "in_progress"];

async function RequestList({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { supabase } = await requireStaff();
  const params = await searchParams;
  const filter = typeof params.status === "string" ? params.status : "open";

  let query = supabase
    .from("requests")
    .select("id, ref, service, full_name, phone, status, created_at, staff:assigned_to(full_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  query = filter === "open" ? query.in("status", OPEN) : filter === "all" ? query : query.eq("status", filter);
  const { data: rows, error } = await query;

  const tabs = [{ value: "open", label: "Open" }, ...STATUSES, { value: "all", label: "All" }];

  return (
    <div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {tabs.map((t) => (
          <Link
            key={t.value}
            href={t.value === "open" ? "/admin" : `/admin?status=${t.value}`}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${
              filter === t.value ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {error && <p className="mt-4 text-red-600">Could not load requests.</p>}
      {rows?.length === 0 && <p className="mt-8 text-center text-slate-500">No requests here yet.</p>}

      <ul className="mt-4 space-y-3">
        {rows?.map((r) => {
          const assignee = (r.staff as unknown as { full_name: string } | null)?.full_name;
          return (
            <li key={r.id}>
              <Link href={`/admin/requests/${r.id}`} className="card block hover:border-brand-600">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{r.full_name}</p>
                    <p className="text-sm text-slate-600">
                      {getService(r.service)?.name ?? r.service} · <span className="font-mono">{r.ref}</span>
                    </p>
                  </div>
                  <StatusBadge status={r.status} label={statusInfo(r.status).label} />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {new Date(r.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}
                  {assignee ? ` · ${assignee}` : " · Unassigned"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
