// lib/dashboard/analytics.ts
//
// Pure view-model code for the period charts: API response in, chart rows out.
// No React, no formatting of dates scattered through components.
//
// Rules:
//   - A day with no approved record is a GAP (value null), never zero. A logged
//     zero stays a real zero.
//   - "Usual reporters" are the flocks that logged at least once in the period.
//     A flock that logged on 9 of 28 days is "usual"; a flock that never logged
//     is a data gap shown elsewhere and must not make every bar look partial.
//   - A day is "partial" when fewer than the usual reporters logged that day.
//   - Percent change comes from the backend (like-for-like) and is never
//     recomputed here from the totals.

import type {
  AnalyticsDay,
  AnalyticsFlockRow,
  DashboardAnalytics,
} from "@/types/portfolio-analytics";

import { formatDay } from "./dates";

export type ChartMetric = "eggs" | "mortality" | "feedKg";
export type EggUnit = "trays" | "eggs";

export const METRIC_META: Record<
  ChartMetric,
  { label: string; question: string; kind: "bar" | "line" }
> = {
  eggs: { label: "Eggs", question: "Is egg production holding up?", kind: "bar" },
  mortality: { label: "Mortality", question: "Is mortality rising?", kind: "bar" },
  feedKg: { label: "Feed", question: "Is feed use steady?", kind: "line" },
};

/**
 * More eggs per bird than this, measured against TODAY's head count, is flagged
 * for a check. Not proof of an error (the flock may have been larger then), but
 * no healthy flock lays 1.5 eggs per bird per day.
 */
export const IMPLAUSIBLE_EGGS_PER_BIRD = 1.5;

export interface ChartRow {
  index: number;
  date: string;
  label: string;
  current: number | null;
  previousDate: string | null;
  previous: number | null;
  reporting: number;
  /** Flocks that usually report, for this metric. */
  usual: number;
  partial: boolean;
}

export interface ChartModel {
  metric: ChartMetric;
  unit: string;
  rows: ChartRow[];
  total: number | null;
  previousTotal: number | null;
  perReportingDay: number | null;
  reportingDays: number;
  periodDays: number;
  /** Backend like-for-like change, passed through untouched. */
  changePct: number | null;
  usualReporters: number;
  /** Flocks that exist for this metric but logged nothing in the period. */
  neverLogged: number;
  partialDays: number;
}

function dayValue(day: AnalyticsDay, metric: ChartMetric): number | null {
  return day[metric];
}

function reportingFor(day: AnalyticsDay, metric: ChartMetric): number {
  return metric === "eggs" ? day.eggFlocksReporting : day.flocksReporting;
}

function expectedFor(day: AnalyticsDay, metric: ChartMetric): number {
  return metric === "eggs" ? day.eggFlocksExpected : day.flocksExpected;
}

function usualReporters(flocks: AnalyticsFlockRow[], metric: ChartMetric): number {
  return flocks.filter((flock) => flock[metric] !== null).length;
}

export function buildChartModel(
  analytics: DashboardAnalytics,
  metric: ChartMetric,
  eggUnit: EggUnit = "eggs",
): ChartModel {
  const divisor = metric === "eggs" && eggUnit === "trays" ? analytics.eggsPerTray : 1;
  const scale = (value: number | null): number | null =>
    value === null ? null : value / divisor;

  const { current, previous } = analytics.series;
  const usual = usualReporters(analytics.byFlock, metric);
  const expected = Math.max(0, ...current.map((day) => expectedFor(day, metric)));
  const longRange = current.length > 14;

  const rows: ChartRow[] = current.map((day, index) => {
    const before = previous[index];
    const reporting = reportingFor(day, metric);

    return {
      index,
      date: day.date,
      label: formatDay(day.date, longRange ? "d MMM" : "EEE d"),
      current: scale(dayValue(day, metric)),
      previousDate: before?.date ?? null,
      previous: before ? scale(dayValue(before, metric)) : null,
      reporting,
      usual,
      partial: reporting > 0 && reporting < usual,
    };
  });

  const reported = rows.filter((row) => row.current !== null);
  const total = analytics.totals[metric].current;
  const previousTotal = analytics.totals[metric].previous;

  return {
    metric,
    unit: metric === "eggs" ? eggUnit : metric === "mortality" ? "birds" : "kg",
    rows,
    total: scale(total),
    previousTotal: scale(previousTotal),
    perReportingDay:
      total !== null && reported.length > 0 ? total / divisor / reported.length : null,
    reportingDays: reported.length,
    periodDays: rows.length,
    changePct: analytics.totals[metric].changePct,
    usualReporters: usual,
    neverLogged: Math.max(0, expected - usual),
    partialDays: rows.filter((row) => row.partial).length,
  };
}

export interface ImplausibleDay {
  date: string;
  eggs: number;
  /** Eggs per bird, on today's head count. */
  ratio: number;
  window: "current" | "previous";
}

/**
 * Days whose egg count is far beyond what the usual reporting flocks could lay.
 * Returned for the UI to flag ("check these records"); the chart still draws
 * them, because hiding data is worse than flagging it.
 */
export function findImplausibleEggDays(analytics: DashboardAnalytics): ImplausibleDay[] {
  const birds = analytics.byFlock
    .filter((flock) => flock.eggs !== null)
    .reduce((sum, flock) => sum + flock.birds, 0);

  if (birds <= 0) return [];

  const flagged: ImplausibleDay[] = [];
  const scan = (days: AnalyticsDay[], window: ImplausibleDay["window"]) => {
    for (const day of days) {
      if (day.eggs === null) continue;
      const ratio = day.eggs / birds;
      if (ratio > IMPLAUSIBLE_EGGS_PER_BIRD) {
        flagged.push({ date: day.date, eggs: day.eggs, ratio: Math.round(ratio * 100) / 100, window });
      }
    }
  };

  scan(analytics.series.current, "current");
  scan(analytics.series.previous, "previous");
  return flagged;
}