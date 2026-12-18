// types/portfolio-analytics.ts
//
// Frontend mirror of the analytics block in src/portfolio/portfolio.types.ts
// (GET /dashboard/analytics). Keep in sync with the backend file.
//
// Conventions:
//  - null is "no data", never zero. A day or total with no approved record is null.
//  - changePct is like-for-like and must be shown as given, not recomputed from totals.
//  - Dates are farm-calendar days ("YYYY-MM-DD").
//  - Fields marked ESTIMATE are approximations and must be labelled as such in the UI.

import type { PortfolioScope } from "@/types/portfolio";

// ─── Period analytics (GET /dashboard/analytics) ─────────────────────


export type AnalyticsPreset = "today" | "7d" | "30d" | "mtd" | "custom";
export type AnalyticsComparisonRule =
  | "previous_period"
  | "previous_day"
  | "same_days_previous_month";

export interface AnalyticsRange {
  from: string; // YYYY-MM-DD, inclusive
  to: string; // YYYY-MM-DD, inclusive
  days: number;
}

/**
 * One metric over the period and the comparison period.
 *
 * `current` / `previous` are raw totals, or null when no flock reported in
 * that window (null is "no data", never zero). `changePct` is like-for-like:
 * average per reported day over flocks present in BOTH windows, so it can
 * legitimately disagree with the raw totals. Show `changePct`, not a
 * percentage recomputed from `current` and `previous`.
 */
export interface AnalyticsMetric {
  current: number | null;
  previous: number | null;
  /** Like-for-like, per reported day. This is the figure to show. */
  changePct: number | null;
  /** Plain total-vs-total change. Context only; can disagree with changePct. */
  rawChangePct: number | null;
  changeBasis: "per_reported_day";
}

/** One calendar day. A metric is null on a day with no approved record for it. */
export interface AnalyticsDay {
  date: string;
  eggs: number | null;
  mortality: number | null;
  feedKg: number | null;
  /** Flocks with any approved record that day, of those that existed (and were open). */
  flocksReporting: number;
  flocksExpected: number;
  /** The same, counting egg-laying flocks only. Use these for the eggs chart. */
  eggFlocksReporting: number;
  eggFlocksExpected: number;
}

export interface AnalyticsFlockRow {
  flockId: string;
  flockName: string | null;
  flockType: string;
  farmId: string;
  farmName: string;
  status: string;
  /** Head count now, not at the start of the period. */
  birds: number;
  /** Egg-laying flocks only; null otherwise or when nothing was reported. */
  eggs: number | null;
  mortality: number | null;
  /** ESTIMATE: deaths / (birds now + deaths). See estimateMortalityRatePct. */
  mortalityRatePct: number | null;
  feedKg: number | null;
  /** ESTIMATE from the current head count. */
  feedGramsPerBirdDay: number | null;
  /** Days with an approved record in the period. */
  daysReporting: number;
}

/** An egg count too high for the flock's head count. Left out of the egg figures. */
export interface SuspectEggDay {
  flockId: string;
  flockName: string | null;
  date: string;
  eggs: number;
  birds: number;
  eggsPerBird: number;
  window: "current" | "previous";
}

export type AnalyticsSection = "production" | "feed";

export interface DashboardAnalytics {
  generatedAt: string;
  scope: PortfolioScope;
  filters: { flockId: string | null };
  period: AnalyticsRange & {
    preset: AnalyticsPreset;
    /** True when today is inside the period: today"s records are usually not in yet. */
    includesToday: boolean;
  };
  comparison: AnalyticsRange & { rule: AnalyticsComparisonRule };
  /** Eggs per tray, so the UI formats trays exactly as the backend does. */
  eggsPerTray: number;
  totals: {
    eggs: AnalyticsMetric;
    mortality: AnalyticsMetric & {
      /** ESTIMATE, see AnalyticsFlockRow.mortalityRatePct. */
      ratePct: number | null;
    };
    feedKg: AnalyticsMetric;
  };
  /** previous[i] lines up with current[i]; previous can be shorter (month lengths). */
  series: { current: AnalyticsDay[]; previous: AnalyticsDay[] };
  byFlock: AnalyticsFlockRow[];
  /** Optional so an older backend still type-checks; the chart falls back then. */
  suspectDays?: SuspectEggDay[];
  /** Parts that failed to load. The rest is still valid. */
  unavailable: AnalyticsSection[];
}