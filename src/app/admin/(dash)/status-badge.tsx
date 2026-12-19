const COLORS: Record<string, string> = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-violet-100 text-violet-800",
  agreed: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  in_progress: "bg-cyan-100 text-cyan-800",
  completed: "bg-green-100 text-green-800",
  closed: "bg-slate-200 text-slate-700",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${COLORS[status] ?? COLORS.closed}`}>
      {label}
    </span>
  );
}
