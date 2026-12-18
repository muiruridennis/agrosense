// portfolio/portfolio.types.ts
//
// Response contract for GET /dashboard/summary (and its legacy alias
// /portfolio/summary) and GET /dashboard/flocks.
//
// Conventions the frontend can rely on:
//
//  - A section that is `null` AND not listed in `unavailable` means "does not
//    apply to this user" (no finance permission, or no egg-laying flocks). It
//    is not an error and not zero.
//  - A section listed in `unavailable` failed to load. The rest of the
//    dashboard is still valid.
//  - Money is KES. Dates are farm-calendar days ('YYYY-MM-DD'). Timestamps
//    are ISO-8601 strings.
//  - Nothing here is a score. Farm and flock states come from the insight
//    engine and the other sources, so they mean what they mean on the farm
//    pages.

export type SignalSource =
  | 'insight'
  | 'health'
  | 'finance'
  | 'inventory'
  | 'vaccination'
  | 'records';

/**
 * critical         an open critical action exists
 * attention        an open action exists (medium or above)
 * data_incomplete  nothing is wrong that we can see, but we could not see
 *                  everything (unassessable flocks, record gaps, failed sources)
 * unavailable      the farm has open flocks but they could not be evaluated
 *                  (NOT the same as healthy)
 * idle             the farm has no ACTIVE or SUSPENDED flocks (normal between cycles)
 */
export type FarmState =
  | 'healthy'
  | 'attention'
  | 'critical'
  | 'data_incomplete'
  | 'idle'
  | 'unavailable';

export type PortfolioReason =
  | 'real_event'
  | 'threshold'
  | 'verification_needed'
  | 'financial_exposure'
  | 'missing_data'
  | 'insufficient_history'
  | 'stale_records';

export type PortfolioNote =
  | 'finance_partial'
  | 'no_costs_recorded'
  | 'feed_not_costed'
  | 'sections_unavailable'
  /** A source failed for some farms but not all. */
  | 'source_partial'
  /** A source had more rows than Portfolio received. */
  | 'source_truncated';

// ─── Production / egg formatting ─────────────────────────────────────

export interface EggTrayBreakdown {
  totalEggs: number;
  fullTrays: number;
  looseEggs: number;
  /** Human display, matching FlockAnalyticsService.getFlockSummary's format. */
  display: string;
}

export interface ProductionEggsDay {
  date: string; // YYYY-MM-DD
  totalEggs: number;
  fullTrays: number;
  looseEggs: number;
  flocksReporting: number;
  flocksExpected: number;
}

export interface ProductionMortalityDay {
  date: string;
  mortality: number;
  flocksReporting: number;
  flocksExpected: number;
}

/**
 * Scope: ACTIVE and SUSPENDED flocks that can lay eggs. Approved records only
 * (the rule every analytics query uses). Mortality covers those same flocks,
 * not the whole fleet.
 */
export interface ProductionSection {
  period: { from: string; to: string };
  previousPeriod: { from: string; to: string };

  eggs: {
    current: EggTrayBreakdown;
    previous: EggTrayBreakdown;
    /**
     * Like-for-like: average eggs per reported day, summed over flocks that
     * have approved records in BOTH windows. Null when no flock qualifies or
     * the previous rate is zero, so a week nobody logged is never shown as a
     * -100% collapse. `current` and `previous` above are raw totals and are
     * not what this percentage is computed from.
     */
    changePct: number | null;

    awaitingApproval: EggTrayBreakdown;
    flocksWithPendingApproval: number;

    perDay: ProductionEggsDay[];
  };

  mortality: {
    current: number;
    previous: number;
    /** Same like-for-like rule as `eggs.changePct`. */
    changePct: number | null;
    perDay: ProductionMortalityDay[];
  };

  productionRate: {
    /** Mean across flocks that reported a rate in the period. */
    currentAvgPercent: number | null;
    flocksWithRate: number;
  } | null;

  layerFlocksTotal: number;
  layerFlocksReporting: number;
}

// ─── Signals ─────────────────────────────────────────────────────────

export interface PortfolioSignal {
  key: string;
  lane: 'needs_action' | 'data_gap';
  source: SignalSource;
  sources: SignalSource[];
  farmId: string;
  farmName: string;
  flockId: string | null;
  flockName: string | null;
  severity: 'critical' | 'high' | 'medium' | 'low';
  reason: PortfolioReason;
  title: string;
  description: string;
  detectedAt: string;
  dataThrough: string | null;
  deepLink: { farmId: string; flockId: string | null };
}

/**
 * Top-level sections that can fail to load. A section listed here failed; the
 * rest of the dashboard is still valid.
 *
 * `production` is a section of its own, not a per-farm signal source, so it
 * never appears in a farm's `sourcesUnavailable`.
 */
export type PortfolioUnavailableSection =
  | 'insights'
  | 'health'
  | 'inventory'
  | 'finance'
  | 'records'
  | 'production';

export interface PortfolioScope {
  kind: 'portfolio' | 'farm';
  farmId: string | null;
  farmName: string | null;
}

// ─── Money ───────────────────────────────────────────────────────────

export interface CostsQuality {
  /** % of recorded feed kg costed via STOCK_USAGE entries. Null when not computable. */
  coverage: number | null;
  status: 'complete' | 'partial' | 'unavailable';
  /** Null when status is 'complete'. Explains partial or unavailable. */
  reason: string | null;
}

export interface PreviousPeriodMoney {
  /** The window compared against. Null when the summary used its default month to date. */
  period: { from: string; to: string } | null;
  revenue: number;
  costs: number;
  operatingProfit: number | null;
}

export interface PortfolioMoney {
  currency: 'KES';
  basis: 'accrual';
  /** `selected`: follows the requested period. `month_to_date`: the legacy default. */
  periodMode: 'selected' | 'month_to_date';
  period: { from: string; to: string; days?: number };
  revenue: number;
  costs: number;
  /** Null when no costs are recorded: profit is unknown, not "equal to revenue". */
  operatingProfit: number | null;
  profitReason: 'no_costs_recorded' | null;
  receivablesOutstanding: number;
  /**
   * Computed from the first RECEIVABLES_LIMIT receivable rows per farm. When a
   * farm reaches that limit the response carries the `source_truncated` note.
   */
  overdueReceivables: number;
  overdueBuyerCount: number;
  oldestOverdueDays: number | null;
  topDebtors: Array<{
    buyerName: string;
    amount: number;
    oldestOverdueDays: number;
  }>;
  farmsIncluded: number;
  farmsTotal: number;
  costsQuality: CostsQuality;
  /** Null when any eligible farm lacks a previous period or previous costs are zero. */
  previous: PreviousPeriodMoney | null;
  /** Null when the previous period is incomplete. Individual fields can be null too. */
  change: {
    revenuePct: number | null;
    costsPct: number | null;
    operatingProfitChange: number | null;
  } | null;
}

// ─── Summary response ────────────────────────────────────────────────

export interface PortfolioFarmRow {
  farmId: string;
  name: string;
  state: FarmState;
  openFlocks: number;
  liveBirds: number;
  unassessableFlocks: number;
  needsActionCount: number;
  dataGapCount: number;
  /** The most urgent action, else the most urgent data gap, else a "checks could not be run" note. */
  topSignal: {
    title: string;
    severity: PortfolioSignal['severity'];
    source: PortfolioSignal['source'];
    reason: PortfolioReason;
  } | null;
  /** Sources that could not be checked for THIS farm. */
  sourcesUnavailable: Array<
    'insights' | 'health' | 'inventory' | 'finance' | 'records'
  >;
  /** Last SUBMITTED/APPROVED record across the farm's open flocks. */
  lastRecordDate: string | null;
  activeWithdrawalCount: number;
  operatingProfit: number | null;
}

export interface PortfolioResponse {
  generatedAt: string;
  scope: PortfolioScope;
  unavailable: PortfolioUnavailableSection[];
  needsAction: { totalCount: number; items: PortfolioSignal[] };
  dataGaps: {
    /** Signals, not flocks: one flock can raise more than one. */
    totalCount: number;
    /** Distinct flocks behind those signals. Use this for "N flocks need records". */
    flocksAffected: number;
    items: PortfolioSignal[];
    asOfDate: string;
  };
  money: PortfolioMoney | null;
  production: ProductionSection | null;
  farms: PortfolioFarmRow[];
  notes: PortfolioNote[];
}

// ─── Flock breakdown ─────────────────────────────────────────────────

/** `idle` is reserved: the breakdown only lists open flocks today. */
export type FlockBreakdownState =
  | 'critical'
  | 'attention'
  | 'unassessable'
  | 'healthy'
  | 'idle';

export interface FlockBreakdownRow {
  flockId: string;
  flockName: string | null;
  flockType: string;
  /** Snapshot at request time — not a period total. */
  currentCount: number;
  placementDate: string; // YYYY-MM-DD
  ageDays: number;
  /** FlockStatus value as stored (ACTIVE or SUSPENDED in this response). */
  status: string;
  /** Last SUBMITTED/APPROVED record. Never logged → null. */
  latestRecordDate: string | null;
  /** Eggs in the most recent approved record that has an egg collection. Null = never logged eggs. */
  latestEggs: number | null;
  /** Mortality in the most recent approved record. Null = never logged. */
  latestMortality: number | null;
  /** Approved-record count, lifetime. */
  recordsLogged: number;
  /** The insight engine's own verdict (FlockPerformance.assessable). */
  assessable: boolean;
  /**
   * Distinct needs-action signals targeting this flock, from insights and
   * Health, after the same de-duplication the summary uses. Farm-wide signals
   * (stock, receivables) have no flock and are not counted.
   */
  attentionCount: number;
  /** Data-gap signals targeting this flock right now. */
  dataGapCount: number;
  /** critical → attention → unassessable → healthy, matching the farm rules. */
  state: FlockBreakdownState;
}

export interface FlockBreakdownResponse {
  generatedAt: string;
  scope: PortfolioScope; // always kind: 'farm'
  flocks: FlockBreakdownRow[];
}

// ─── Period analytics (GET /dashboard/analytics) ─────────────────────

import type { ComparisonRule, PeriodPreset } from '../portfolio.period';

export type AnalyticsPreset = PeriodPreset;
export type AnalyticsComparisonRule = ComparisonRule;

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
  changePct: number | null;         // per-reported-day
  rawChangePct: number | null;      // (current - previous) / previous
  changeBasis: 'per_reported_day';  // constant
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

/**
 * An egg count too high for the flock's head count (see portfolio.plausibility).
 * Excluded from the egg series, totals and changePct, and reported here instead.
 */
export interface SuspectEggDay {
  flockId: string;
  flockName: string | null;
  date: string;
  eggs: number;
  birds: number;
  eggsPerBird: number;
  window: 'current' | 'previous';
}

export type AnalyticsSection = 'production' | 'feed';

export interface DashboardAnalytics {
  generatedAt: string;
  scope: PortfolioScope;
  filters: { flockId: string | null };
  period: AnalyticsRange & {
    preset: AnalyticsPreset;
    /** True when today is inside the period: today's records are usually not in yet. */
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
  /** Days left out of the egg figures because the count looked impossible. */
  suspectDays: SuspectEggDay[];
  /** Parts that failed to load. The rest is still valid. */
  unavailable: AnalyticsSection[];
}