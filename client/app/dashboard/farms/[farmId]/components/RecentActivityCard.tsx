// app/dashboard/farms/[farmId]/components/RecentActivityCard.tsx
"use client";

import Link from "next/link";
import {
  DollarSign,
  Droplet,
  Egg,
  HeartPulse,
  Syringe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRelative } from "./helpers";

type ActivityKind = "eggs" | "feed" | "mortality" | "vaccine" | "expense";

interface Entry {
  id: string;
  kind: ActivityKind;
  title: string;
  description?: string;
  createdAt: string;
  href: string;
}

interface Props {
  farmId: string;
  entries: Entry[];
}

const KIND_ICON: Record<ActivityKind, React.ElementType> = {
  eggs: Egg,
  feed: Droplet,
  mortality: HeartPulse,
  vaccine: Syringe,
  expense: DollarSign,
};

const KIND_STYLE: Record<
  ActivityKind,
  { iconBg: string; iconText: string }
> = {
  eggs: { iconBg: "bg-production/70", iconText: "text-production-foreground" },
  feed: { iconBg: "bg-finance/60", iconText: "text-finance-foreground" },
  mortality: { iconBg: "bg-danger-bg/70", iconText: "text-danger" },
  vaccine: { iconBg: "bg-health/60", iconText: "text-health-foreground" },
  expense: { iconBg: "bg-info-bg/70", iconText: "text-info" },
};

export function RecentActivityCard({ farmId, entries }: Props) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <h3 className="text-[12.5px] font-bold tracking-[-0.01em] text-foreground">
          Recent Activity
        </h3>
        <Link
          href={`/dashboard/farms/${farmId}/activity`}
          className="text-[11px] font-medium text-primary hover:text-accent"
        >
          View all
        </Link>
      </div>

      {entries.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-5 py-10">
          <p className="text-[12px] text-foreground-subtle">
            No activity recorded yet.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {entries.slice(0, 5).map((e) => {
            const Icon = KIND_ICON[e.kind] ?? Egg;
            const s = KIND_STYLE[e.kind] ?? KIND_STYLE.eggs;
            return (
              <li key={e.id}>
                <Link
                  href={e.href}
                  className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-background-subtle/50"
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      s.iconBg,
                      s.iconText,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[12px] font-semibold text-foreground">
                        {e.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-foreground-subtle">
                        {formatRelative(e.createdAt)}
                      </span>
                    </div>
                    {e.description && (
                      <p className="mt-0.5 truncate text-[11px] text-foreground-muted">
                        {e.description}
                      </p>
                    )}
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