"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { SeverityBadge } from "./severity-badge";
import { StatusBadge } from "./status-badge";
import type { HealthAlert } from "@/types/health";

interface AlertsTableProps {
  alerts: HealthAlert[];
  farmId: string;
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function AlertsTable({ alerts, farmId }: AlertsTableProps) {
  const router = useRouter();

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-4 py-3 text-left">Severity</th>
            <th className="px-4 py-3 text-left">Alert</th>
            <th className="px-4 py-3 text-left">Flock</th>
            <th className="px-4 py-3 text-left">First seen</th>
            <th className="px-4 py-3 text-left">Seen</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => {
            const flockLabel =
              alert.flock?.displayName ?? alert.flock?.name ?? "Unknown flock";
            const houseName = alert.flock?.house?.name ?? "";

            return (
              <tr
                key={alert.id}
                onClick={() =>
                  router.push(
                    `/dashboard/farms/${farmId}/health/alerts/${alert.id}`,
                  )
                }
                className="group cursor-pointer border-b last:border-b-0 hover:bg-muted/40"
              >
                <td className="px-4 py-3">
                  <SeverityBadge severity={alert.severity} />
                </td>
                <td className="max-w-md px-4 py-3">
                  <div className="flex items-center gap-2">
                    <p className="font-medium leading-tight">{alert.title}</p>
                    {alert.isShadow && (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-indigo-700">
                        Shadow
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                    {alert.summary}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium leading-tight">{flockLabel}</p>
                  {houseName && (
                    <p className="text-xs text-muted-foreground">{houseName}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground tabular-nums">
                  {formatDate(alert.firstSeenOn)}
                </td>
                <td className="px-4 py-3 text-muted-foreground tabular-nums">
                  {alert.occurrences}×
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={alert.status} />
                </td>
                <td className="pr-4">
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}