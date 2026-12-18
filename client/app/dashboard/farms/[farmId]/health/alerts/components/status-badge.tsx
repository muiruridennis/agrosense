import type { AlertStatus } from "@/types/health";

const STATUS_CONFIG: Record<AlertStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-slate-100 text-slate-700" },
  acknowledged: { label: "Acknowledged", className: "bg-blue-100 text-blue-700" },
  resolved: { label: "Resolved", className: "bg-emerald-100 text-emerald-700" },
  dismissed: { label: "Dismissed", className: "bg-muted text-muted-foreground" },
  converted: { label: "Converted", className: "bg-purple-100 text-purple-700" },
};

export function StatusBadge({ status }: { status: AlertStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.active;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${config.className}`}
    >
      {config.label}
    </span>
  );
}