// types/analytics.ts

export type AnalyticsSection = "production" | "feed";
export type ComparisonRule =
  | "previous_period"
  | "previous_day"
  | "same_days_previous_month";
export type ChangeBasis = "per_reported_day";

export interface AnalyticsScope {
  kind: "portfolio" | "farm";
  farmId: string | null;
  farmName: string | null;
}

export interface AnalyticsFilters {
  flockId: string | null;
}

export interface AnalyticsPeriod {
  from: string;
  to: string;
  days: number;
  preset: string;
  includesToday: boolean;
}

export interface AnalyticsComparison {
  from: string;
  to: string;
  days: number;
  rule: ComparisonRule;
}

export interface AnalyticsMetric {
  current: number | null;
  previous: number | null;
  changePct: number | null;
  rawChangePct: number | null;
  changeBasis: ChangeBasis;
}

export interface AnalyticsMortalityMetric extends AnalyticsMetric {
  ratePct: number | null;
}

export interface AnalyticsTotals {
  eggs: AnalyticsMetric;
  mortality: AnalyticsMortalityMetric;
  feedKg: AnalyticsMetric;
}

export interface AnalyticsSeriesPoint {
  date: string;
  eggs: number | null;
  mortality: number | null;
  feedKg: number | null;
  flocksReporting: number;
  flocksExpected: number;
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
  birds: number;
  eggs: number | null;
  mortality: number | null;
  mortalityRatePct: number | null;
  feedKg: number | null;
  feedGramsPerBirdDay: number | null;
  daysReporting: number;
}

export interface DashboardAnalytics {
  generatedAt: string;
  scope: AnalyticsScope;
  filters: AnalyticsFilters;
  period: AnalyticsPeriod;
  comparison: AnalyticsComparison;
  eggsPerTray: number;
  totals: AnalyticsTotals;
  series: {
    current: AnalyticsSeriesPoint[];
    previous: AnalyticsSeriesPoint[];
  };
  byFlock: AnalyticsFlockRow[];
  unavailable: AnalyticsSection[];
}