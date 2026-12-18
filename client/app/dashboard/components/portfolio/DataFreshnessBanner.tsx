// app/dashboard/components/portfolio/DataFreshnessBanner.tsx
//
// States the most decision-relevant fact on the page when it is true: records
// are missing, so the figures below cover only part of the period.
//
// Rules:
//   - Renders nothing when every flock is logging. No "all good" banner.
//   - It reuses the numbers the page already has (data gaps, last record dates,
//     logged days); it computes nothing new about farm performance.
//   - It carries the one action that fixes the problem: log records.

"use client";

import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";

import type { PortfolioResponse } from "@/types/portfolio";
import type { DashboardAnalytics } from "@/types/portfolio-analytics";
import { formatDaysAgo } from "@/lib/dashboard/dates";
import { plural } from "@/lib/dashboard/format";
import { hasEnoughCoverage } from "@/lib/dashboard/metrics";

export function DataFreshnessBanner({
  data,
  analytics,
  recordsHref,
}: {
  data: PortfolioResponse;
  analytics: DashboardAnalytics | undefined;
  recordsHref: string | null;
}) {
  const gaps = data.dataGaps.totalCount;
  if (gaps === 0) return null;

  // ISO dates sort as text, so the last one is the most recent record anywhere.
  const dates = data.farms
    .map((farm) => farm.lastRecordDate)
    .filter((date): date is string => date !== null)
    .sort();
  const latest = dates.length > 0 ? dates[dates.length - 1] : null;
  const ago = latest ? formatDaysAgo(latest, data.generatedAt) : null;

  const days = analytics?.series.current ?? [];
  const logged = days.filter((day) => day.eggs !== null || day.mortality !== null).length;
  const sparse = days.length > 0 && !hasEnoughCoverage({ logged, total: days.length });

  const lastRecord = latest
    ? `Last record ${ago ?? latest}.`
    : "No records have been logged yet.";
  const coverage =
    days.length > 0
      ? ` Figures below cover ${logged} of ${days.length} days.${
          sparse ? " Changes are not shown because too few days are logged." : ""
        }`
      : " Figures below may be incomplete.";

  return (
    <div
      role="status"
      className="card flex flex-col gap-3 border-warning/30 bg-warning-bg/30 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {plural(gaps, "flock")} {gaps === 1 ? "is" : "are"} missing records
          </p>
          <p className="mt-0.5 text-xs text-foreground-muted">
            {lastRecord}
            {coverage}
          </p>
        </div>
      </div>

      {recordsHref && (
        <Link
          href={recordsHref}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary-text hover:underline"
        >
          Log records
          <ArrowRight className="size-3" aria-hidden />
        </Link>
      )}
    </div>
  );
}