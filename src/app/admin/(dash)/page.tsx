import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { STATUSES, statusInfo } from "@/lib/services";
import { StatusBadge } from "./status-badge";

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading requests…</p>}>
      <RequestList searchParams={searchParams} />
    </Suspense>
  );
}

const OPEN = ["new", "agreed", "in_progress"];

function getPaymentChip(
  r: { status: string; agreed_amount: number | null; deposit_amount: number | null },
  paidSum: number,
): { label: string; className: string } | null {
  const agreed = r.agreed_amount != null ? Number(r.agreed_amount) : 0;
  const deposit = r.deposit_amount != null ? Number(r.deposit_amount) : null;
  if (agreed <= 0) return null;

  if (r.status === "agreed") {
    const due = deposit != null && deposit > 0 ? deposit : agreed;
    return {
      label: deposit != null && deposit > 0 && deposit < agreed
        ? `Deposit due: KES ${due.toLocaleString("en-KE")}`
        : `Due: KES ${due.toLocaleString("en-KE")}`,
      className: "bg-amber-50 text-amber-800 ring-amber-200",
    };
  }

  if (r.status === "paid" || r.status === "in_progress" || r.status === "completed") {
    const effectivePaid = paidSum > 0 ? paidSum : deposit != null && deposit > 0 ? deposit : agreed;
    const balance = Math.max(0, Math.round((agreed - effectivePaid) * 100) / 100);
    if (balance > 0) {
      return {
        label: `Bal: KES ${balance.toLocaleString("en-KE")}`,
        className: "bg-amber-50 text-amber-800 ring-amber-200",
      };
    }
    return {
      label: `Paid: KES ${agreed.toLocaleString("en-KE")}`,
      className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    };
  }

  return null;
}

async function RequestList({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { supabase } = await requireStaff();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const serviceFilter = typeof params.service === "string" ? params.service.trim() : "";
  const hasExplicitStatus = typeof params.status === "string" && params.status.length > 0;
  const filter = hasExplicitStatus ? (params.status as string) : q ? "all" : "open";

  let query = supabase
    .from("requests")
    .select("id, ref, service, full_name, phone, status, agreed_amount, deposit_amount, created_at, staff:assigned_to(full_name)")
    .order("created_at", { ascending: false })
    .limit(200);
  query = filter === "open" ? query.in("status", OPEN) : filter === "all" ? query : query.eq("status", filter);
  if (serviceFilter) query = query.eq("service", serviceFilter);

  const safeQ = q.replace(/[,()%_\\]/g, "").trim();
  if (safeQ) {
    query = query.or(`ref.ilike.%${safeQ}%,full_name.ilike.%${safeQ}%,phone.ilike.%${safeQ}%`);
  }

  const [{ data: rows, error }, { data: svcRows }, { data: allReqs }, { data: allPaidAttempts }] = await Promise.all([
    query,
    supabase.from("services").select("slug, name").order("sort_order", { ascending: true }),
    supabase.from("requests").select("id, status, agreed_amount, deposit_amount, refund_amount"),
    supabase.from("payment_attempts").select("request_id, amount").eq("status", "success"),
  ]);

  const serviceList = svcRows ?? [];
  const serviceNames = new Map(serviceList.map((s) => [s.slug, s.name]));

  // Paid sum per request from successful PayHero attempts
  const paidByReq = new Map<string, number>();
  for (const p of allPaidAttempts ?? []) {
    paidByReq.set(p.request_id, (paidByReq.get(p.request_id) ?? 0) + Number(p.amount));
  }

  // Count requests per status tab + money snapshot
  const statusCounts = new Map<string, number>();
  let openCount = 0;
  let allCount = 0;
  let collectedTotal = 0;
  let pendingBalanceTotal = 0;
  let refundsDueTotal = 0;

  for (const row of allReqs ?? []) {
    allCount += 1;
    statusCounts.set(row.status, (statusCounts.get(row.status) ?? 0) + 1);
    if (OPEN.includes(row.status)) openCount += 1;

    const agreed = row.agreed_amount != null ? Number(row.agreed_amount) : 0;
    const deposit = row.deposit_amount != null ? Number(row.deposit_amount) : null;
    const paidAttemptsSum = paidByReq.get(row.id) ?? 0;

    if (row.status === "cancelled") {
      refundsDueTotal += Number(row.refund_amount ?? 0);
      if (paidAttemptsSum > 0) collectedTotal += paidAttemptsSum;
    } else if (row.status === "agreed") {
      const due = deposit != null && deposit > 0 ? deposit : agreed;
      if (due > 0) pendingBalanceTotal += due;
    } else if (row.status === "paid" || row.status === "in_progress" || row.status === "completed") {
      const effectivePaid = paidAttemptsSum > 0 ? paidAttemptsSum : deposit != null && deposit > 0 ? deposit : agreed;
      collectedTotal += effectivePaid;
      const balance = Math.max(0, agreed - effectivePaid);
      if (balance > 0) pendingBalanceTotal += balance;
    }
  }

  const tabs = [
    { value: "open", label: "Open", count: openCount },
    ...STATUSES.map((s) => ({ value: s.value, label: s.label, count: statusCounts.get(s.value) ?? 0 })),
    { value: "all", label: "All", count: allCount },
  ];

  const makeHref = (opts: { status?: string; q?: string; service?: string }) => {
    const sp = new URLSearchParams();
    if (opts.status && opts.status !== "open") sp.set("status", opts.status);
    if (opts.q) sp.set("q", opts.q);
    if (opts.service) sp.set("service", opts.service);
    const qs = sp.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };

  return (
    <div>
      <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Collected</p>
          <p className="mt-0.5 text-base font-bold text-emerald-700 sm:text-lg">
            KES {Math.round(collectedTotal).toLocaleString("en-KE")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Pending</p>
          <p className="mt-0.5 text-base font-bold text-amber-700 sm:text-lg">
            KES {Math.round(pendingBalanceTotal).toLocaleString("en-KE")}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Refunds due</p>
          <p className={`mt-0.5 text-base font-bold sm:text-lg ${refundsDueTotal > 0 ? "text-red-600" : "text-slate-400"}`}>
            KES {Math.round(refundsDueTotal).toLocaleString("en-KE")}
          </p>
        </div>
      </div>

      <form method="get" action="/admin" className="mb-3 flex flex-col gap-2 sm:flex-row">
        {hasExplicitStatus && <input type="hidden" name="status" value={filter} />}
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Track by ref, name, or phone…"
          className="input flex-1"
        />
        <select
          name="service"
          defaultValue={serviceFilter}
          aria-label="Filter by service"
          className="input sm:w-48"
        >
          <option value="">All services</option>
          {serviceList.map((s) => (
            <option key={s.slug} value={s.slug}>{s.name}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1 shrink-0 sm:flex-none">Find</button>
          {(q || serviceFilter) && (
            <Link
              href={makeHref({ status: hasExplicitStatus ? filter : undefined })}
              className="btn-outline shrink-0"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {tabs.map((t) => (
          <Link
            key={t.value}
            href={makeHref({ status: t.value, q, service: serviceFilter })}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              filter === t.value
                ? "bg-brand-600 text-white shadow-sm shadow-brand-600/20"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${
                filter === t.value ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              {t.count}
            </span>
          </Link>
        ))}
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">Could not load requests.</p>}
      {rows?.length === 0 && (
        <p className="mt-10 text-center text-sm text-slate-500">
          {q || serviceFilter ? "No requests matching your filter." : "No requests here yet."}
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {rows?.map((r) => {
          const assignee = (r.staff as unknown as { full_name: string } | null)?.full_name;
          const chip = getPaymentChip(r, paidByReq.get(r.id) ?? 0);
          return (
            <li key={r.id}>
              <Link href={`/admin/requests/${r.id}`} className="card-hover block">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{r.full_name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span>{serviceNames.get(r.service) ?? r.service}</span>
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                        {r.ref}
                      </span>
                      {chip && (
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${chip.className}`}>
                          {chip.label}
                        </span>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={r.status} label={statusInfo(r.status).label} />
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span>{r.phone}</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(r.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}</span>
                  <span aria-hidden="true">·</span>
                  <span>{assignee ?? "Unassigned"}</span>
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
