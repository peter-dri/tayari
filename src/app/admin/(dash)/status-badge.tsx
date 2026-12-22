const COLORS: Record<string, string> = {
  new: "bg-sky-50 text-sky-800 ring-sky-200",
  contacted: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  agreed: "bg-amber-50 text-amber-800 ring-amber-200",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  in_progress: "bg-cyan-50 text-cyan-800 ring-cyan-200",
  completed: "bg-green-50 text-green-800 ring-green-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  cancelled: "bg-slate-100 text-slate-700 ring-slate-300",
  closed: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${COLORS[status] ?? COLORS.closed}`}>
      {label}
    </span>
  );
}
