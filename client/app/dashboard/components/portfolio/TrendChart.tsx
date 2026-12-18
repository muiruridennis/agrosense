// app/dashboard/components/portfolio/TrendChart.tsx
//
// One line chart, one question at a time. A segmented control switches the
// metric (eggs / mortality); each answers its own question.
//
// Honesty rules:
//   - A day on which no flock reported is a GAP in the line, never a zero.
//   - The tooltip says how many flocks reported that day, so a dip caused by
//     missing records is distinguishable from a real dip.
//   - Totals and averages count reported days only.
//   - Every chart has a table view: the accessible version of the same data.
//   - Series colour comes from the chart tokens, never the status colours.

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import type { ProductionSection } from "@/types/portfolio";
import {
  buildTrends,
  type TrendMetric,
  type TrendModel,
  type TrendPoint,
} from "@/lib/dashboard/derive";
import { formatDay, formatRange } from "@/lib/dashboard/dates";
import { formatInt, plural } from "@/lib/dashboard/format";

import { Panel } from "./Panel";
import { SegmentedControl } from "./SegmentedControl";

const TICK = { fontSize: 12, fill: "var(--color-foreground-subtle)" } as const;

type ChartRow = TrendPoint & { label: string };

function TrendTooltip({
  active,
  payload,
  unit,
}: Partial<TooltipContentProps<number, string>> & { unit: string }) {
  const row = payload?.[0]?.payload as ChartRow | undefined;
  if (!active || !row) return null;

  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">
        {formatDay(row.date, "EEE d MMM")}
      </p>
      {row.value === null ? (
        <p className="mt-1 text-foreground-muted">No flock reported</p>
      ) : (
        <>
          <p className="mt-1 tabular-nums text-foreground">
            {formatInt(row.value)} {unit}
          </p>
          <p className="mt-0.5 text-foreground-muted">
            {row.reporting} of {row.expected} flocks reporting
          </p>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-foreground-muted">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}

function DataTable({ model }: { model: TrendModel }) {
  return (
    <details className="mt-4 text-xs">
      <summary className="cursor-pointer text-foreground-muted hover:text-foreground">
        View as table
      </summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[320px] text-left">
          <caption className="sr-only">
            {model.label} per day, approved records only
          </caption>
          <thead>
            <tr className="border-b border-border text-foreground-muted">
              <th scope="col" className="py-1.5 pr-3 font-medium">
                Day
              </th>
              <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                {model.label}
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                Flocks reporting
              </th>
            </tr>
          </thead>
          <tbody>
            {model.points.map((point) => (
              <tr key={point.date} className="border-b border-border/60">
                <td className="py-1.5 pr-3 text-foreground">
                  {formatDay(point.date, "EEE d MMM")}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-foreground">
                  {point.value === null ? "—" : formatInt(point.value)}
                </td>
                <td className="py-1.5 text-right tabular-nums text-foreground-muted">
                  {point.reporting} of {point.expected}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function EmptyTrend({
  production,
  recordsHref,
}: {
  production: ProductionSection;
  recordsHref: string | null;
}) {
  const awaiting = production.eggs.awaitingApproval;
  const previousHasData = production.eggs.previous.totalEggs > 0;

  return (
    <div className="surface-inset flex flex-col items-start gap-2 p-4">
      <p className="text-sm font-medium text-foreground">
        No approved records in this period
      </p>
      <p className="text-xs text-foreground-muted">
        {production.layerFlocksReporting} of {production.layerFlocksTotal} egg
        flocks reported between{" "}
        {formatRange(production.period.from, production.period.to)}.{" "}
        {previousHasData
          ? `The week before had ${production.eggs.previous.display}.`
          : "There are none for the week before either."}
      </p>
      {awaiting.totalEggs > 0 && (
        <p className="text-xs text-foreground-muted">
          {awaiting.display} are submitted and awaiting approval.
        </p>
      )}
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
  );
}

export function TrendChart({
  production,
  recordsHref,
}: {
  production: ProductionSection;
  recordsHref: string | null;
}) {
  const [metric, setMetric] = useState<TrendMetric>("eggs");
  const trends = useMemo(() => buildTrends(production), [production]);
  const model = trends[metric];

  const rows: ChartRow[] = useMemo(
    () =>
      model.points.map((point) => ({
        ...point,
        label: formatDay(point.date, "EEE d"),
      })),
    [model],
  );

  const hasData = model.reportingDays > 0;
  const awaiting = production.eggs.awaitingApproval;

  return (
    <Panel
      id="trend"
      title={`${model.label} · ${formatRange(production.period.from, production.period.to)}`}
      question={model.question}
      action={
        <SegmentedControl
          label="Metric"
          value={metric}
          onChange={setMetric}
          options={[
            { value: "eggs", label: "Eggs" },
            { value: "mortality", label: "Mortality" },
          ]}
        />
      }
    >
      {!hasData ? (
        <EmptyTrend production={production} recordsHref={recordsHref} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2">
            <Stat
              label={`Total ${model.unit}`}
              value={formatInt(model.total)}
            />
            <Stat
              label="Per reporting day"
              value={
                model.avgPerReportingDay === null
                  ? "—"
                  : formatInt(Math.round(model.avgPerReportingDay))
              }
            />
            <Stat
              label="Days with records"
              value={`${model.reportingDays} of ${model.points.length}`}
            />
          </div>

          <div
            role="img"
            aria-label={`${model.label} per day, ${formatRange(
              production.period.from,
              production.period.to,
            )}. A table version follows.`}
            className="h-[260px] w-full"
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 640, height: 260 }}
            >
              <LineChart
                data={rows}
                margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
              >
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis
                  dataKey="label"
                  tick={TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  width={48}
                  tick={TICK}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  domain={[0, "auto"]}
                  tickFormatter={(value: number) => formatInt(value)}
                />
                <Tooltip
                  cursor={{ stroke: "var(--color-input)" }}
                  content={<TrendTooltip unit={model.unit} />}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "var(--color-chart-1)", strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {model.partialDays > 0 && (
            <p className="mt-2 text-xs text-foreground-muted">
              On {plural(model.partialDays, "day")}, fewer flocks reported than
              expected, so those totals may be low. Gaps in the line are days no
              flock reported.
            </p>
          )}

          {metric === "eggs" && awaiting.totalEggs > 0 && (
            <p className="mt-2 text-xs text-foreground-muted">
              {awaiting.display} are submitted but not yet approved, so they are
              not in these totals.
            </p>
          )}

          <DataTable model={model} />
        </>
      )}
    </Panel>
  );
}
