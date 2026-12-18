"use client";

import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface Alert {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
}

const ALERTS: Alert[] = [
  {
    id: "alert-1",
    severity: "warning",
    title: "Feed stock is low",
    description: "Only 2 days remaining",
  },
  {
    id: "alert-2",
    severity: "critical",
    title: "House 2 - Temperature high",
    description: "32°C (recommended 24-28°C)",
  },
  {
    id: "alert-3",
    severity: "info",
    title: "Vaccination due",
    description: "Flock 2 - Newcastle (in 3 days)",
  },
];

const SEVERITY_DOT: Record<Alert["severity"], string> = {
  critical: "bg-red-500",
  warning: "bg-amber-500",
  info: "bg-blue-500",
};

export function AlertsWidget() {
  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.03] p-5 dark:bg-amber-500/[0.02]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10">
            <TriangleAlert className="h-[18px] w-[18px] text-amber-500" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">Alerts</h3>
        </div>
        <Link
          href="/dashboard/alerts"
          className="text-xs font-medium text-amber-600 transition-colors hover:text-amber-500 dark:text-amber-400"
        >
          View all
        </Link>
      </div>

      <div className="mt-4 space-y-2">
        {ALERTS.map((alert) => (
          <button
            key={alert.id}
            type="button"
            className="flex w-full items-start gap-3 rounded-xl bg-background/60 p-3 text-left transition-all duration-200 hover:bg-background"
          >
            <span
              className={cn(
                "mt-1 h-2 w-2 shrink-0 rounded-full",
                SEVERITY_DOT[alert.severity],
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                {alert.title}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {alert.description}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
          </button>
        ))}
      </div>
    </div>
  );
}