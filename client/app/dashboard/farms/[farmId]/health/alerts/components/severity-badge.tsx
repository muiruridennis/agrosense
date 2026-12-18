import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import type { AlertSeverity } from "@/types/health";

const SEVERITY_CONFIG = {
  urgent: {
    label: "Urgent",
    icon: AlertCircle,
    className: "bg-rose-100 text-rose-700 border-rose-200",
  },
  warning: {
    label: "Warning",
    icon: AlertTriangle,
    className: "bg-amber-100 text-amber-700 border-amber-200",
  },
  info: {
    label: "Info",
    icon: Info,
    className: "bg-blue-100 text-blue-700 border-blue-200",
  },
} as const;

export function SeverityBadge({
  severity,
  showIcon = true,
}: {
  severity: AlertSeverity;
  showIcon?: boolean;
}) {
  const config = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.info;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${config.className}`}
    >
      {showIcon && <Icon className="h-2.5 w-2.5" strokeWidth={2.6} />}
      {config.label}
    </span>
  );
}