import type { IncidentSeverity } from "@/types/health";

const SEVERITY_CONFIG: Record<
  IncidentSeverity,
  { label: string; className: string }
> = {
  high: { label: "High", className: "bg-rose-100 text-rose-700 border-rose-200" },
  moderate: {
    label: "Moderate",
    className: "bg-amber-100 text-amber-700 border-amber-200",
  },
  low: { label: "Low", className: "bg-slate-100 text-slate-700 border-slate-200" },
};

export function IncidentSeverityBadge({ severity }: { severity: IncidentSeverity }) {
  const config = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.low;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${config.className}`}
    >
      {config.label}
    </span>
  );
}