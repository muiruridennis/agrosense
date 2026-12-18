// app/dashboard/components/portfolio/DistributionCard.tsx
//
// "Where are my birds?" — the one distribution view.
//
// A donut is only honest with three or more parts. With one or two it is a
// decorative circle, so those cases render a plain proportion bar instead.
// The list beside the chart carries every number: it is the accessible version
// of the chart, and the chart itself is hidden from assistive tech.
//
// Colours are the chart tokens in order. They are categories, not statuses.

"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import { cn } from "@/lib/utils";
import type { DistributionModel } from "@/lib/dashboard/derive";
import { formatInt, formatPct } from "@/lib/dashboard/format";

import { Panel } from "./Panel";

const COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
] as const;

const DONUT_MIN_SEGMENTS = 3;

function Legend({ model }: { model: DistributionModel }) {
  return (
    <ul className="min-w-0 flex-1 space-y-2">
      {model.segments.map((segment) => (
        <li key={segment.id} className="flex items-center gap-3 text-sm">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: COLORS[segment.colorIndex] }}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-foreground">
              {segment.label}
            </span>
            {segment.sub && (
              <span className="block truncate text-xs text-foreground-muted">
                {segment.sub}
              </span>
            )}
          </span>
          <span className="shrink-0 text-right tabular-nums">
            <span className="block text-foreground">
              {formatInt(segment.value)}
            </span>
            <span className="block text-xs text-foreground-muted">
              {formatPct(segment.share * 100, 0)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Donut({ model }: { model: DistributionModel }) {
  return (
    <div aria-hidden className="relative mx-auto size-[168px] shrink-0">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 168, height: 168 }}
      >
        <PieChart>
          <Pie
            data={model.segments}
            dataKey="value"
            nameKey="label"
            innerRadius="64%"
            outerRadius="94%"
            paddingAngle={2}
            stroke="var(--color-card)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {model.segments.map((segment) => (
              <Cell key={segment.id} fill={COLORS[segment.colorIndex]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold tabular-nums text-foreground">
          {formatInt(model.total)}
        </span>
        <span className="text-xs text-foreground-muted">birds</span>
      </div>
    </div>
  );
}

function ProportionBar({ model }: { model: DistributionModel }) {
  return (
    <div aria-hidden className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-muted">
      {model.segments.map((segment) => (
        <span
          key={segment.id}
          className="h-full first:rounded-l-full last:rounded-r-full"
          style={{
            width: `${segment.share * 100}%`,
            backgroundColor: COLORS[segment.colorIndex],
          }}
        />
      ))}
    </div>
  );
}

export function DistributionCard({
  model,
  isLoading,
}: {
  /** null = nothing to show (no birds, or flock data still unknown). */
  model: DistributionModel | null;
  isLoading?: boolean;
}) {
  return (
    <Panel
      id="distribution"
      title="Bird distribution"
      question={model?.question ?? "Where are my birds?"}
    >
      {isLoading ? (
        <div className="h-[168px] animate-pulse rounded-md bg-muted" />
      ) : model === null ? (
        <div className="surface-inset p-4 text-sm text-foreground-muted">
          No live birds to show.
        </div>
      ) : model.segments.length >= DONUT_MIN_SEGMENTS ? (
        <div className={cn("flex flex-col items-stretch gap-6 sm:flex-row sm:items-center")}>
          <Donut model={model} />
          <Legend model={model} />
        </div>
      ) : (
        <>
          <ProportionBar model={model} />
          <Legend model={model} />
          <p className="mt-3 text-xs text-foreground-subtle">
            {formatInt(model.total)} birds in total.
          </p>
        </>
      )}
    </Panel>
  );
}