// app/dashboard/farms/[farmId]/components/TopAlertsCard.tsx
"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Droplet,
  Egg,
  HeartPulse,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRelative } from "./helpers";

type AlertKind = "production" | "feed" | "vaccine" | "water" | "mortality";

interface Alert {
  id: string;
  kind: AlertKind;
  title: string;
  description: string;
  createdAt: string;
  tone: "danger" | "warning" | "info";
  href: string;
}

interface Props {
  farmId: string;
  alerts: Alert[];
}

const KIND_ICON: Record<AlertKind, React.ElementType> = {
  production: Egg,
  feed: Droplet,
  vaccine: Calendar,
  water: Droplet,
  mortality: HeartPulse,
};

const TONE_STYLES: Record<
  Alert["tone"],
  { iconBg: string; iconText: string }
> = {
  danger: { iconBg: "bg-danger-bg/70", iconText: "text-danger" },
  warning: { iconBg: "bg-warning-bg/70", iconText: "text-warning" },
  info: { iconBg: "bg-info-bg/70", iconText: "text-info" },
};

export function TopAlertsCard({ farmId, alerts }: Props) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <h3 className="text-[12.5px] font-bold tracking-[-0.01em] text-foreground">
          Top Alerts
        </h3>
        <Link
          href={`/dashboard/farms/${farmId}/insights`}
          className="text-[11px] font-medium text-primary hover:text-accent"
        >
          View all
        </Link>
      </div>

      {alerts.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10">
          <p className="text-[12px] text-foreground-subtle">
            Nothing needs your attention.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {alerts.slice(0, 4).map((a) => {
            const Icon = KIND_ICON[a.kind] ?? AlertTriangle;
            const t = TONE_STYLES[a.tone];
            return (
              <li key={a.id}>
                <Link
                  href={a.href}
                  className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-background-subtle/50"
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      t.iconBg,
                      t.iconText,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[12px] font-semibold text-foreground">
                        {a.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-foreground-subtle">
                        {formatRelative(a.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-foreground-muted">
                      {a.description}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}