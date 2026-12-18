"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import type { HealthAlert } from "@/types/health";

const SEVERITY_STYLES: Record<string, string> = {
  urgent: "bg-rose-100 text-rose-700 border-rose-200",
  warning: "bg-amber-100 text-amber-700 border-amber-200",
  info: "bg-blue-100 text-blue-700 border-blue-200",
};

interface AlertRowProps {
  alert: HealthAlert;
  farmId: string;
}

export function AlertRow({ alert, farmId }: AlertRowProps) {
  const router = useRouter();

  const flockLabel =
    alert.flock?.displayName ?? alert.flock?.name ?? "Unknown flock";

  return (
    <button
      type="button"
      className="group flex w-full items-start justify-between gap-3 border-b px-1 py-3 text-left transition-colors last:border-b-0 hover:bg-muted/40"
      onClick={() =>
        router.push(`/dashboard/farms/${farmId}/health/alerts/${alert.id}`)
      }
    >
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              SEVERITY_STYLES[alert.severity] ?? SEVERITY_STYLES.info
            }`}
          >
            {alert.severity}
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            {flockLabel}
          </span>
          <span className="text-[10px] text-muted-foreground">·</span>
          <span className="text-[11px] text-muted-foreground">
            {alert.occurrences > 1
              ? `${alert.occurrences}× since ${alert.firstSeenOn}`
              : alert.firstSeenOn}
          </span>
          {alert.isShadow && (
            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-700">
              Shadow
            </span>
          )}
        </div>
        <p className="truncate text-sm font-medium">{alert.title}</p>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
          {alert.summary}
        </p>
      </div>
      <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}