import type { IncidentStatus } from "@/types/health";

const STATUS_CONFIG: Record<IncidentStatus, { label: string; className: string }> = {
  suspected: { label: "Suspected", className: "bg-slate-100 text-slate-700" },
  investigating: { label: "Investigating", className: "bg-blue-100 text-blue-700" },
  confirmed: { label: "Confirmed", className: "bg-emerald-100 text-emerald-700" },
  ruled_out: { label: "Ruled out", className: "bg-muted text-muted-foreground" },
  treating: { label: "Treating", className: "bg-purple-100 text-purple-700" },
  recovering: { label: "Recovering", className: "bg-amber-100 text-amber-700" },
  closed: { label: "Closed", className: "bg-slate-200 text-slate-600" },
};

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.suspected;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${config.className}`}
    >
      {config.label}
    </span>
  );
}