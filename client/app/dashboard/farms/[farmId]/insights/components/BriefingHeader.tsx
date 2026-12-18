// app/dashboard/insights/components/BriefingHeader.tsx
"use client";

import { CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  count: number;
  criticalCount: number;
  scopeLine: string;
  lastEvaluated: string | null;
  flockCount: number;
}

export function BriefingHeader({
  count,
  criticalCount,
  scopeLine,
  lastEvaluated,
  flockCount,
}: Props) {
  const headline = headlineFor(count, criticalCount);

  return (
    <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
      {/* Left: title + subtitle */}
      <header className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-subtle">
          Insights
        </p>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-foreground sm:text-[32px]">
          {headline}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-foreground-muted">
          AgroSense looks for meaningful changes in your farm records and
          highlights what deserves your attention — from falling production
          and rising mortality to missing or outdated records.
        </p>
      </header>

      {/* Right: freshness card */}
      <div className="flex shrink-0 divide-x divide-border overflow-hidden rounded-lg border border-border bg-card">
        <FreshnessCell
          icon={<CheckCircle2 className="h-3.5 w-3.5 text-success" />}
          label="Last updated"
          value={lastEvaluated ? formatEvalTime(lastEvaluated) : "—"}
        />
        <FreshnessCell
          icon={<Info className="h-3.5 w-3.5 text-foreground-subtle" />}
          label="Data coverage"
          value={`${flockCount} / ${flockCount} flocks`}
        />
      </div>
    </div>
  );
}

function FreshnessCell({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-[140px] items-center gap-2 px-4 py-3">
      <div className="flex flex-col items-center gap-1">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-foreground-subtle">
          {label}
        </p>
        <p className="mt-0.5 truncate text-xs font-medium tabular-nums text-foreground">
          {value}
        </p>
      </div>
    </div>
  );
}

function headlineFor(count: number, criticalCount: number): string {
  if (count === 0) return "Nothing needs your attention";
  if (criticalCount > 0 && count === criticalCount) {
    return criticalCount === 1
      ? "One critical finding"
      : `${criticalCount} critical findings`;
  }
  return "What needs your attention?";
}

function formatEvalTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getUTCFullYear() === now.getUTCFullYear() &&
    d.getUTCMonth() === now.getUTCMonth() &&
    d.getUTCDate() === now.getUTCDate();
  if (sameDay) {
    return `Today, ${d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })}`;
  }
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}