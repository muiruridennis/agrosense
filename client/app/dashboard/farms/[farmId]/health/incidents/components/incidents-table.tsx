"use client";

import { useRouter } from "next/navigation";
import { ChevronRight, Layers } from "lucide-react";
import { IncidentSeverityBadge } from "./incident-severity-badge";
import { IncidentStatusBadge } from "./incident-status-badge";
import type { HealthIncident } from "@/types/health";

interface IncidentsTableProps {
  incidents: HealthIncident[];
  farmId: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function IncidentsTable({ incidents, farmId }: IncidentsTableProps) {
  const router = useRouter();

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-4 py-3 text-left">Incident</th>
            <th className="px-4 py-3 text-left">Severity</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Flocks</th>
            <th className="px-4 py-3 text-left">Opened</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr
              key={incident.id}
              onClick={() =>
                router.push(
                  `/dashboard/farms/${farmId}/health/incidents/${incident.id}`,
                )
              }
              className="group cursor-pointer border-b last:border-b-0 hover:bg-muted/40"
            >
              <td className="max-w-md px-4 py-3">
                <p className="font-medium leading-tight">{incident.title}</p>
                <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                  {incident.suspectedCategory.replace(/_/g, " ")}
                </p>
              </td>
              <td className="px-4 py-3">
                <IncidentSeverityBadge severity={incident.severity} />
              </td>
              <td className="px-4 py-3">
                <IncidentStatusBadge status={incident.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Layers className="h-3.5 w-3.5" />
                  <span>
                    {incident.flocks.length}{" "}
                    {incident.flocks.length === 1 ? "flock" : "flocks"}
                  </span>
                </div>
                {incident.flocks.length > 0 && (
                  <p className="mt-0.5 truncate text-xs">
                    {incident.flocks
                      .slice(0, 2)
                      .map((f) => f.displayName)
                      .join(", ")}
                    {incident.flocks.length > 2 && ` +${incident.flocks.length - 2}`}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-muted-foreground tabular-nums">
                {formatDate(incident.createdAt)}
              </td>
              <td className="pr-4">
                <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}