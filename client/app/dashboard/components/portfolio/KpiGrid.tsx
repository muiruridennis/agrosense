// app/dashboard/components/portfolio/KpiGrid.tsx
//
// The KPI overview. Two tiers, one height each:
//   primary   – the three numbers that matter most, with a sparkline
//   secondary – supporting figures, compact
//
// Rules baked in:
//   - "No approved records" is shown instead of "0 eggs". A real zero and the
//     absence of data are different things.
//   - A change is coloured by what it MEANS (see lib/dashboard/metrics.ts),
//     never by whether the number went up.
//   - Sparkline gaps are days nobody reported, drawn as gaps, not as zero.
//   - Point-in-time counts carry a "Snapshot" tag: the period does not change them.

"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
} from "lucide-react";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

import { cn } from "@/lib/utils";
import type { KpiModel } from "@/lib/dashboard/derive";
import { farmPath } from "@/lib/dashboard/actions";
import type { Comparison, ComparisonTone } from "@/lib/dashboard/metrics";

const TONE_CLASS: Record<ComparisonTone, string> = {
  good: "bg-success-bg text-success",
  bad: "bg-danger-bg text-danger",
  neutral: "bg-muted text-foreground-muted",
};

const DIRECTION_LABEL: Record<Comparison["direction"], string> = {
  up: "Up",
  down: "Down",
  flat: "Unchanged",
  none: "No comparison available",
};

function ComparisonBadge({ comparison }: { comparison: Comparison }) {
  const Icon =
    comparison.direction === "up"
      ? ArrowUpRight
      : comparison.direction === "down"
        ? ArrowDownRight
        : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
        TONE_CLASS[comparison.tone],
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">{DIRECTION_LABEL[comparison.direction]}: </span>
      {comparison.text}
    </span>
  );
}

function Sparkline({ values }: { values: Array<number | null> }) {
  const data = values.map((value, index) => ({ index, value }));

  // No reported day at all: nothing to draw, and drawing a flat line would lie.
  if (data.every((point) => point.value === null)) return null;

  return (
    <div aria-hidden className="mt-auto h-10 pt-3">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 240, height: 40 }}
      >
        <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
          <YAxis hide domain={[0, "auto"]} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--color-chart-1)"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function KpiCard({ kpi, href }: { kpi: KpiModel; href: string | null }) {
  const primary = kpi.tier === "primary";
  const hasValue = kpi.state === "value";

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-foreground-muted">{kpi.label}</p>
        {kpi.snapshot && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground-subtle">
            Snapshot
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        {kpi.state === "unavailable" && (
          <AlertCircle
            className="size-4 shrink-0 self-center text-foreground-subtle"
            aria-hidden
          />
        )}
        <p
          className={cn(
            "font-semibold tabular-nums tracking-tight",
            hasValue
              ? cn("text-foreground", primary ? "text-3xl" : "text-2xl")
              : "text-lg text-foreground-muted",
          )}
        >
          {kpi.value}
        </p>
        {hasValue && kpi.unit && (
          <span className="text-sm text-foreground-muted">{kpi.unit}</span>
        )}
      </div>

      {kpi.comparison && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <ComparisonBadge comparison={kpi.comparison} />
          {kpi.comparison.basis && (
            <span className="text-xs text-foreground-subtle">
              {kpi.comparison.basis}
            </span>
          )}
        </div>
      )}

      {kpi.caption && (
        <p className="mt-2 text-xs text-foreground-muted">{kpi.caption}</p>
      )}

      {kpi.note && (
        <p
          className={cn(
            "mt-1.5 text-xs",
            kpi.note.tone === "warning"
              ? "font-medium text-warning"
              : "text-foreground-muted",
          )}
        >
          {kpi.note.text}
        </p>
      )}

      {primary && kpi.sparkline && <Sparkline values={kpi.sparkline} />}
    </>
  );

  const base = cn(
    "card flex flex-col p-4",
    primary ? "min-h-[188px]" : "min-h-[128px]",
  );

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          base,
          "card-interactive",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        )}
      >
        {content}
      </Link>
    );
  }

  return <div className={base}>{content}</div>;
}

// Tailwind needs full class names, so column counts are spelled out.
const PRIMARY_COLUMNS: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
};

const SECONDARY_COLUMNS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

export function KpiGrid({
  kpis,
  linkFarmId,
}: {
  kpis: KpiModel[];
  /** The farm KPI cards link into, or null when the farm is ambiguous. */
  linkFarmId: string | null;
}) {
  const primary = kpis.filter((kpi) => kpi.tier === "primary");
  const secondary = kpis.filter((kpi) => kpi.tier === "secondary");

  const hrefFor = (kpi: KpiModel): string | null =>
    linkFarmId && kpi.hrefPath ? farmPath(linkFarmId, kpi.hrefPath) : null;

  return (
    <section aria-label="Key figures" className="space-y-4">
      {primary.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-1 gap-4",
            PRIMARY_COLUMNS[Math.min(primary.length, 3)],
          )}
        >
          {primary.map((kpi) => (
            <KpiCard key={kpi.key} kpi={kpi} href={hrefFor(kpi)} />
          ))}
        </div>
      )}

      {secondary.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-2 gap-4",
            SECONDARY_COLUMNS[Math.min(secondary.length, 4)],
          )}
        >
          {secondary.map((kpi) => (
            <KpiCard key={kpi.key} kpi={kpi} href={hrefFor(kpi)} />
          ))}
        </div>
      )}
    </section>
  );
}