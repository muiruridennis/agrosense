// app/dashboard/components/portfolio/ProductionChart.tsx
//
// Production over the selected period, compared with the period before it.
// One question at a time, switched by a segmented control:
//
//   Eggs       bars    "Is egg production holding up?"   (trays or eggs)
//   Mortality  bars    "Is mortality rising?"
//   Feed       line    "Is feed use steady?"
//
// The previous period is a dashed line behind the bars, lined up day for day
// (day 1 of the period against day 1 of the comparison).
//
// Honesty rules:
//   - A day nobody reported is a GAP. A logged zero is a real zero (a short bar).
//   - Lighter bars: fewer of the usual flocks reported that day, so the figure
//     may be low. A flock that never logged is called out in words instead of
//     lightening every bar.
//   - The change badge is the backend's like-for-like figure, passed through.
//   - Egg counts far beyond what the flock could lay are flagged, not hidden.
//   - Series colours come from the chart tokens; status colours stay for status.
//   - Every chart has a table view, the accessible version of the same data.

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { cn } from "@/lib/utils";
import type { DashboardAnalytics } from "@/types/portfolio-analytics";
import {
  buildChartModel,
  findImplausibleEggDays,
  METRIC_META,
  type ChartMetric,
  type ChartModel,
  type ChartRow,
  type EggUnit,
} from "@/lib/dashboard/analytics";
import { formatDay, formatRange } from "@/lib/dashboard/dates";
import { plural } from "@/lib/dashboard/format";
import { compare, type MetricKey } from "@/lib/dashboard/metrics";

import { ComparisonBadge } from "./ComparisonBadge";
import { Panel } from "./Panel";
import { SegmentedControl } from "./SegmentedControl";
import { UnderlineTabs } from "./UnderlineTabs";

/**
 * Recharts draws nothing for a zero-height bar, which would make a day with a
 * real recorded zero (0 eggs, 0 deaths) look exactly like a day nobody
 * reported. A real zero gets a short baseline marker; a gap stays empty.
 */
interface BarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  fillOpacity?: number;
  payload?: ChartRow;
}

function ZeroAwareBar(props: BarShapeProps) {
  const { x = 0, y = 0, width = 0, height = 0, fill, fillOpacity, payload } = props;

  if (payload?.current === 0) {
    const mark = 3;
    return (
      <rect
        data-zero="true"
        x={x}
        y={y - mark}
        width={width}
        height={mark}
        rx={1.5}
        fill={fill}
        fillOpacity={fillOpacity ?? 1}
      />
    );
  }

  return <Rectangle {...props} height={height} radius={[3, 3, 0, 0]} />;
}

/** A plotted row: flagged values are left off the chart but remembered for the tooltip. */
type PlotRow = ChartRow & { flagged?: boolean; previousFlagged?: boolean };

const TICK = { fontSize: 12, fill: "var(--color-foreground-subtle)" } as const;

const COMPARE_KEY: Record<ChartMetric, MetricKey> = {
  eggs: "eggs",
  mortality: "mortality",
  feedKg: "feed",
};

const number = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 1 });
const wholeNumber = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

function formatValue(model: ChartModel, value: number | null): string {
  if (value === null) return "—";
  return model.unit === "trays" || model.unit === "kg"
    ? number.format(value)
    : wholeNumber.format(value);
}

function ChartTooltip({
  active,
  payload,
  model,
}: Partial<TooltipContentProps<number, string>> & { model: ChartModel }) {
  const row = payload?.[0]?.payload as PlotRow | undefined;
  if (!active || !row) return null;

  return (
    <div className="min-w-[180px] rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{formatDay(row.date, "EEE d MMM")}</p>

      {row.current === null ? (
        <p className="mt-1 text-foreground-muted">
          {row.flagged ? "Record looks too high, left off the chart" : "No flock reported"}
        </p>
      ) : (
        <>
          <p className="mt-1 tabular-nums text-foreground">
            {formatValue(model, row.current)} {model.unit}
          </p>
          <p className="mt-0.5 text-foreground-muted">
            {row.reporting} of {row.usual} usual {row.usual === 1 ? "flock" : "flocks"} reporting
            {row.partial ? " — may be low" : ""}
          </p>
        </>
      )}

      {row.previousDate && (
        <p className="mt-1.5 border-t border-border pt-1.5 text-foreground-muted">
          {formatDay(row.previousDate)}:{" "}
          <span className="tabular-nums">
            {row.previous === null
              ? (row.previousFlagged ? "looks too high, left off the chart" : "no records")
              : `${formatValue(model, row.previous)} ${model.unit}`}
          </span>
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-xs text-foreground-muted">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">{value}</p>
      {hint && <p className="text-xs text-foreground-subtle">{hint}</p>}
    </div>
  );
}

function DataTable({ model }: { model: ChartModel }) {
  return (
    <details className="mt-4 text-xs">
      <summary className="cursor-pointer text-foreground-muted hover:text-foreground">
        View as table
      </summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full min-w-[360px] text-left">
          <caption className="sr-only">
            {METRIC_META[model.metric].label} per day, approved records only
          </caption>
          <thead className="sticky top-0 bg-card">
            <tr className="border-b border-border text-foreground-muted">
              <th scope="col" className="py-1.5 pr-3 font-medium">Day</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                This period ({model.unit})
              </th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium">Flocks</th>
              <th scope="col" className="py-1.5 text-right font-medium">Previous period</th>
            </tr>
          </thead>
          <tbody>
            {model.rows.map((row) => (
              <tr key={row.date} className="border-b border-border/60">
                <td className="py-1.5 pr-3 text-foreground">{formatDay(row.date, "EEE d MMM")}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-foreground">
                  {formatValue(model, row.current)}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-foreground-muted">
                  {row.reporting} of {row.usual}
                </td>
                <td className="py-1.5 text-right tabular-nums text-foreground-muted">
                  {row.previousDate ? `${formatDay(row.previousDate)}: ${formatValue(model, row.previous)}` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function ProductionChart({
  analytics,
  recordsHref,
  isFetching,
}: {
  analytics: DashboardAnalytics;
  recordsHref: string | null;
  isFetching?: boolean;
}) {
  const [metric, setMetric] = useState<ChartMetric>("eggs");
  const [unit, setUnit] = useState<EggUnit>("trays");

  const model = useMemo(() => buildChartModel(analytics, metric, unit), [analytics, metric, unit]);
  const implausible = useMemo(
    () => (metric === "eggs" ? findImplausibleEggDays(analytics) : []),
    [analytics, metric],
  );

  // A record the dashboard itself calls implausible must not set the y-axis
  // or draw a point. It stays in the table and is explained below the chart.
  const flaggedDates = useMemo(() => new Set(implausible.map((day) => day.date)), [implausible]);
  const plotRows: PlotRow[] = useMemo(
    () =>
      model.rows.map((row) => {
        const flagged = flaggedDates.has(row.date);
        const previousFlagged = row.previousDate ? flaggedDates.has(row.previousDate) : false;
        return {
          ...row,
          current: flagged ? null : row.current,
          previous: previousFlagged ? null : row.previous,
          flagged,
          previousFlagged,
        };
      }),
    [model.rows, flaggedDates],
  );
  const flaggedRatioText = implausible.length
    ? (Math.floor(Math.min(...implausible.map((day) => day.ratio)) * 10) / 10).toFixed(1)
    : "";

  const meta = METRIC_META[metric];
  const hasData = model.reportingDays > 0;
  const comparison = compare(COMPARE_KEY[metric], {
    pct: model.changePct,
    coverage: { logged: model.reportingDays, total: model.periodDays },
    current: analytics.totals[metric].current ?? undefined,
    previous: analytics.totals[metric].previous ?? undefined,
    basis: "per reporting day, vs previous period",
  });

  const unavailable = analytics.unavailable.includes("feed") && metric === "feedKg";

  return (
    <Panel
      id="production"
      title={`Production · ${formatRange(analytics.period.from, analytics.period.to)}`}
      question={meta.question}
      action={
        metric === "eggs" ? (
          <SegmentedControl
            label="Egg unit"
            value={unit}
            onChange={setUnit}
            options={[
              { value: "trays", label: "Trays" },
              { value: "eggs", label: "Eggs" },
            ]}
          />
        ) : undefined
      }
    >
      <UnderlineTabs
        label="Metric"
        value={metric}
        onChange={setMetric}
        className="mb-4"
        options={(Object.keys(METRIC_META) as ChartMetric[]).map((key) => ({
          value: key,
          label: METRIC_META[key].label,
        }))}
      />
      <div className={cn(isFetching && "opacity-60 transition-opacity")}>
        {unavailable ? (
          <div className="surface-inset p-4 text-sm text-foreground-muted">
            Feed data could not be loaded. Refresh to try again.
          </div>
        ) : !hasData ? (
          <div className="surface-inset flex flex-col items-start gap-2 p-4">
            <p className="text-sm font-medium text-foreground">
              No approved {meta.label.toLowerCase()} records in this period
            </p>
            <p className="text-xs text-foreground-muted">
              Nothing was logged between {formatRange(analytics.period.from, analytics.period.to)}, or
              it is still awaiting approval.
            </p>
            {recordsHref && (
              <Link
                href={recordsHref}
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
              >
                Open daily records
                <ArrowRight className="size-3" aria-hidden />
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-end gap-x-8 gap-y-3">
              <Stat
                label={`Total ${model.unit}`}
                value={formatValue(model, model.total)}
                hint={
                  model.previousTotal === null
                    ? "Nothing logged in the previous period"
                    : `${formatValue(model, model.previousTotal)} previous period`
                }
              />
              <Stat
                label="Per reporting day"
                value={formatValue(model, model.perReportingDay)}
              />
              <Stat
                label="Days with records"
                value={`${model.reportingDays} of ${model.periodDays}`}
              />
              <div className="flex flex-col gap-1">
                <ComparisonBadge comparison={comparison} />
                <span className="text-xs text-foreground-subtle">{comparison.basis}</span>
              </div>
            </div>

            <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-foreground-muted">
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-sm bg-[var(--color-chart-1)]" />
                {formatRange(analytics.period.from, analytics.period.to)}
              </li>
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="w-4 border-t-2 border-dashed border-[var(--color-chart-reference)]" />
                {formatRange(analytics.comparison.from, analytics.comparison.to)}
              </li>
              {model.partialDays > 0 && meta.kind === "bar" && (
                <li className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-sm bg-[var(--color-chart-1)] opacity-50" />
                  Fewer flocks reported than usual
                </li>
              )}
            </ul>

            <div
              role="img"
              aria-label={`${meta.label} per day, ${formatRange(analytics.period.from, analytics.period.to)}, with the previous period for comparison. A table version follows.`}
              className="h-[280px] w-full"
            >
              <ResponsiveContainer
                width="100%"
                height="100%"
                initialDimension={{ width: 640, height: 280 }}
              >
                <ComposedChart data={plotRows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" />
                  <XAxis
                    dataKey="label"
                    tick={TICK}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    interval="preserveStartEnd"
                    minTickGap={18}
                  />
                  <YAxis
                    width={48}
                    tick={TICK}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, "auto"]}
                    allowDecimals={model.unit === "trays" || model.unit === "kg"}
                    tickFormatter={(value: number) => formatValue(model, value)}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--color-muted)", opacity: 0.5 }}
                    content={<ChartTooltip model={model} />}
                  />

                  {meta.kind === "bar" ? (
                    <Bar
                      dataKey="current"
                      maxBarSize={28}
                      isAnimationActive={false}
                      shape={(props: unknown) => <ZeroAwareBar {...(props as BarShapeProps)} />}
                    >
                      {model.rows.map((row) => (
                        <Cell
                          key={row.date}
                          fill="var(--color-chart-1)"
                          fillOpacity={row.partial ? 0.5 : 1}
                        />
                      ))}
                    </Bar>
                  ) : (
                    <Line
                      type="monotone"
                      dataKey="current"
                      stroke="var(--color-chart-1)"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "var(--color-chart-1)", strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  )}

                  <Line
                    type="monotone"
                    dataKey="previous"
                    stroke="var(--color-chart-reference)"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={{ r: 2.5, fill: "var(--color-chart-reference)", strokeWidth: 0 }}
                    activeDot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {model.neverLogged > 0 && (
              <p className="mt-2 text-xs text-foreground-muted">
                {plural(model.neverLogged, "flock")} {model.neverLogged === 1 ? "has" : "have"} no
                records in this period and {model.neverLogged === 1 ? "is" : "are"} not counted
                here.
              </p>
            )}

            {implausible.length > 0 && (
              <div className="mt-3 flex items-start gap-2 rounded-md border border-warning/30 bg-warning-bg/30 p-3 text-xs">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                <div>
                  <p className="font-medium text-foreground">
                    {plural(implausible.length, "day")} of egg records look too high
                  </p>
                  <p className="mt-0.5 text-foreground-muted">
                    {`${implausible.map((day) => formatDay(day.date)).join(", ")}: more than ${flaggedRatioText} eggs per bird on today's head count. Unless the flock was much larger then, these records need checking. They are left off the chart; the totals above come from the backend and may still include them.`}
                  </p>
                  {recordsHref && (
                    <Link
                      href={recordsHref}
                      className="mt-1 inline-flex items-center gap-1 font-medium text-primary-text hover:underline"
                    >
                      Review records
                      <ArrowRight className="size-3" aria-hidden />
                    </Link>
                  )}
                </div>
              </div>
            )}

            <DataTable model={model} />
          </>
        )}
      </div>
    </Panel>
  );
}