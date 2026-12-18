"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import type { HealthIncident } from "@/types/health";

const SEVERITY_STYLES: Record<string, string> = {
  high: "bg-rose-100 text-rose-700 border-rose-200",
  moderate: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-slate-100 text-slate-700 border-slate-200",
};

const STATUS_LABELS: Record<string, string> = {
  suspected: "Suspected",
  investigating: "Investigating",
  confirmed: "Confirmed",
  ruled_out: "Ruled out",
  treating: "Treating",
  recovering: "Recovering",
  closed: "Closed",
};

interface IncidentRowProps {
  incident: HealthIncident;
  farmId: string;
}

export function IncidentRow({ incident, farmId }: IncidentRowProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      className="group flex w-full items-start justify-between gap-3 border-b px-1 py-3 text-left transition-colors last:border-b-0 hover:bg-muted/40"
      onClick={() =>
        router.push(
          `/dashboard/farms/${farmId}/health/incidents/${incident.id}`,
        )
      }
    >
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              SEVERITY_STYLES[incident.severity] ?? SEVERITY_STYLES.low
            }`}
          >
            {incident.severity}
          </span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {STATUS_LABELS[incident.status] ?? incident.status}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {new Date(incident.createdAt).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
            })}
          </span>
        </div>
        <p className="truncate text-sm font-medium">{incident.title}</p>
      </div>
      <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}