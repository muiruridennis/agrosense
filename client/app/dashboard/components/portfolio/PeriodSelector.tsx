// app/dashboard/components/portfolio/PeriodSelector.tsx
//
// One period control for the whole dashboard: Today, 7 days, 30 days, This
// month, or a custom range. Selection lives in the URL (see lib/dashboard/period).
//
// The readout beneath the control shows the period and comparison period the
// BACKEND resolved ("1 Nov – 28 Nov vs 1 Oct – 28 Oct"), never the UI's own
// guess, and says how the comparison was chosen. "This month" compares the
// same elapsed days of last month, not all of it.

"use client";

import { useState } from "react";
import { CalendarRange, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatRange, toFarmDay } from "@/lib/dashboard/dates";
import {
  MAX_RANGE_DAYS,
  PERIOD_PRESETS,
  PRESET_LABEL,
  samePeriod,
  validateCustomRange,
  type PeriodSelection,
} from "@/lib/dashboard/period";
import type { DashboardAnalytics } from "@/types/portfolio-analytics";

import { SegmentedControl } from "./SegmentedControl";

const RULE_TEXT: Record<DashboardAnalytics["comparison"]["rule"], string> = {
  previous_period: "the period just before",
  previous_day: "the day before",
  same_days_previous_month: "the same days last month",
};

export function PeriodSelector({
  value,
  onChange,
  resolved,
  isFetching,
}: {
  value: PeriodSelection;
  onChange: (next: PeriodSelection) => void;
  /** What the backend resolved for the current selection, when known. */
  resolved?: Pick<DashboardAnalytics, "period" | "comparison" | "generatedAt"> | null;
  isFetching?: boolean;
}) {
  const [editing, setEditing] = useState(value.preset === "custom");
  const [from, setFrom] = useState(value.from ?? "");
  const [to, setTo] = useState(value.to ?? "");
  const [error, setError] = useState<string | null>(null);

  const showCustom = editing || value.preset === "custom";

  function choose(preset: (typeof PERIOD_PRESETS)[number]) {
    if (preset === "custom") {
      setEditing(true);
      return;
    }
    setEditing(false);
    setError(null);
    const next: PeriodSelection = { preset };
    if (!samePeriod(next, value)) onChange(next);
  }

  function apply() {
    // The backend's "today" in farm time, so a skewed browser clock cannot
    // accept a range the server will refuse (or refuse one it would accept).
    const today = resolved ? (toFarmDay(resolved.generatedAt) ?? undefined) : undefined;
    const problem = validateCustomRange(from, to, today);
    setError(problem);
    if (problem) return;
    onChange({ preset: "custom", from, to });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex max-w-full overflow-x-auto">
        <SegmentedControl
          label="Period"
          value={showCustom ? "custom" : value.preset}
          onChange={choose}
          options={PERIOD_PRESETS.map((preset) => ({
            value: preset,
            label: PRESET_LABEL[preset],
          }))}
        />
      </div>

      {showCustom && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-foreground-muted">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
              className="mt-1 block h-9 rounded-md border border-input bg-card px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <label className="text-xs text-foreground-muted">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
              className="mt-1 block h-9 rounded-md border border-input bg-card px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <Button type="button" size="sm" onClick={apply} disabled={!from || !to}>
            Apply
          </Button>
          <span className="pb-2 text-xs text-foreground-subtle">
            Up to {MAX_RANGE_DAYS} days
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}

      {resolved && (
        <p
          className="flex flex-wrap items-center gap-x-1.5 text-xs text-foreground-muted"
          aria-live="polite"
        >
          <CalendarRange className="size-3.5 shrink-0" aria-hidden />
          <span className="font-medium text-foreground">
            {formatRange(resolved.period.from, resolved.period.to)}
          </span>
          <span>
            vs {formatRange(resolved.comparison.from, resolved.comparison.to)} (
            {RULE_TEXT[resolved.comparison.rule]})
          </span>
          {isFetching && <span className="text-foreground-subtle">· updating…</span>}
        </p>
      )}

      {resolved?.period && "includesToday" in resolved.period && resolved.period.includesToday && (
        <p className="flex items-start gap-1.5 text-xs text-warning">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Includes today. Today&apos;s records are usually not submitted yet, so
          the latest figures may be low.
        </p>
      )}
    </div>
  );
}