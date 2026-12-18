// app/dashboard/farms/[farmId]/components/PerformanceTrendChart.tsx
"use client";

import { useState } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

type Range = "7d" | "30d" | "90d";

interface Props {
  production: number[];
  mortality: number[];
  dates: string[];
}

const RANGE_LABEL: Record<Range, string> = {
  "7d": "7D",
  "30d": "30D",
  "90d": "90D",
};

export function PerformanceTrendChart({
  production,
  mortality,
  dates,
}: Props) {
  const [range, setRange] = useState<Range>("30d");

  const n = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const data = production
    .slice(-n)
    .map((p, i) => ({
      date: dates[dates.length - n + i] ?? "",
      production: p,
      mortality: mortality[mortality.length - n + i] ?? 0,
    }));

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[13px] font-bold tracking-[-0.01em] text-foreground">
          Production &amp; Mortality Trend
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[10.5px] font-medium text-foreground-subtle">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-chart-3" />
              Egg Production (eggs/day)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-danger" />
              Mortality (%)
            </span>
          </div>

          <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
            {(Object.keys(RANGE_LABEL) as Range[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[10.5px] font-semibold transition-colors",
                  range === r
                    ? "bg-foreground text-background"
                    : "text-foreground-muted hover:text-foreground",
                )}
              >
                {RANGE_LABEL[r]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
          >
            <CartesianGrid
              strokeDasharray="2 4"
              stroke="currentColor"
              className="text-border"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: "currentColor" }}
              className="text-foreground-subtle"
              axisLine={false}
              tickLine={false}
              minTickGap={28}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: "currentColor" }}
              className="text-foreground-subtle"
              axisLine={false}
              tickLine={false}
              width={48}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 10, fill: "currentColor" }}
              className="text-foreground-subtle"
              axisLine={false}
              tickLine={false}
              width={36}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              cursor={{ stroke: "currentColor", strokeDasharray: "2 4" }}
              contentStyle={{
                background: "var(--color-popover)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-md)",
                fontSize: 11,
                color: "var(--color-popover-foreground)",
              }}
              labelStyle={{ color: "var(--color-foreground-muted)", fontSize: 10 }}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="production"
              name="Egg Production"
              stroke="var(--color-chart-3)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="mortality"
              name="Mortality %"
              stroke="var(--color-danger)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}