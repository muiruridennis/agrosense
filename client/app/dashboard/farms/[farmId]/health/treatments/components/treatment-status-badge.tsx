import { CheckCircle2, Clock, Ban } from "lucide-react";
import type { TreatmentStatus } from "@/types/health";

const STATUS_CONFIG: Record<
  TreatmentStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  active: {
    label: "Active",
    className: "bg-purple-100 text-purple-700 border-purple-200",
    icon: Clock,
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  stopped: {
    label: "Stopped",
    className: "bg-slate-100 text-slate-600 border-slate-200",
    icon: Ban,
  },
};

export function TreatmentStatusBadge({ status }: { status: TreatmentStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.active;
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${config.className}`}
    >
      <Icon className="h-2.5 w-2.5" strokeWidth={2.6} />
      {config.label}
    </span>
  );
}