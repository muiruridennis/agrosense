// lib/types/portfolio.ts
//
// Frontend mirror of src/portfolio/portfolio.types.ts.
//
// This file is the contract between backend and frontend. It is kept in sync
// with the backend's `portfolio.types.ts` — when the backend shape changes,
// this file changes to match.
//
// Conventions the frontend can rely on (mirrored from the backend):
//
//  - A section that is `null` AND not listed in `unavailable` means "does not
//    apply to this user" (no finance permission, or no egg-laying flocks). It
//    is not an error and not zero.
//  - A section listed in `unavailable` failed to load. The rest of the
//    dashboard is still valid.
//  - Money is KES. Dates are farm-calendar days ('YYYY-MM-DD'). Timestamps
//    are ISO-8601 strings.
//  - Nothing here is a score. Farm and flock states come from the insight
//    engine and the other sources.

// ─────────────────────────────────────────────────────────────────────────
// Sources and states
// ─────────────────────────────────────────────────────────────────────────

export type SignalSource =
  | "insight"
  | "health"
  | "finance"
  | "inventory"
  | "vaccination"
  | "records";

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
  | "healthy"
  | "attention"
  | "critical"
  | "data_incomplete"
  | "idle"
  | "unavailable";

export type PortfolioReason =
  | "real_event"
  | "threshold"
  | "verification_needed"
  | "financial_exposure"
  | "missing_data"
  | "insufficient_history"
  | "stale_records";

export type PortfolioNote =
  | "finance_partial"
  | "no_costs_recorded"
  | "feed_not_costed"
  | "sections_unavailable"
  | "source_partial"
  | "source_truncated";

export type PortfolioUnavailableSection =
  | "insights"
  | "health"
  | "inventory"
  | "finance"
  | "records"
  | "production";

// ─────────────────────────────────────────────────────────────────────────
// Production / egg formatting
// ─────────────────────────────────────────────────────────────────────────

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

export interface ProductionRate {
  currentAvgPercent: number | null;
  flocksWithRate: number;
}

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

  productionRate: ProductionRate | null;

  layerFlocksTotal: number;
  layerFlocksReporting: number;
}

// ─────────────────────────────────────────────────────────────────────────
// Signals
// ─────────────────────────────────────────────────────────────────────────

export interface PortfolioSignal {
  key: string;
  lane: "needs_action" | "data_gap";
  source: SignalSource;
  sources: SignalSource[];
  farmId: string;
  farmName: string;
  flockId: string | null;
  flockName: string | null;
  severity: "critical" | "high" | "medium" | "low";
  reason: PortfolioReason;
  title: string;
  description: string;
  detectedAt: string;
  dataThrough: string | null;
  deepLink: { farmId: string; flockId: string | null };
}

// ─────────────────────────────────────────────────────────────────────────
// Scope
// ─────────────────────────────────────────────────────────────────────────

export interface PortfolioScope {
  kind: "portfolio" | "farm";
  farmId: string | null;
  farmName: string | null;
}

// ─────────────────────────────────────────────────────────────────────────
// Money
// ─────────────────────────────────────────────────────────────────────────

export interface CostsQuality {
  /** % of recorded feed kg costed via STOCK_USAGE entries. Null when not computable. */
  coverage: number | null;
  status: "complete" | "partial" | "unavailable";
  /** Null when status is 'complete'. Explains partial or unavailable. */
  reason: string | null;
}

export interface PreviousPeriodMoney {
  /** The window compared against. Null on the legacy month-to-date summary. */
  period?: { from: string; to: string } | null;
  revenue: number;
  costs: number;
  operatingProfit: number | null;
}

export interface MoneyChange {
  revenuePct: number | null;
  costsPct: number | null;
  operatingProfitChange: number | null;
}

export interface PortfolioMoney {
  currency: "KES";
  basis: "accrual";
  /** `selected` follows the period selector; `month_to_date` is the legacy default. */
  periodMode?: "selected" | "month_to_date";
  period: { from: string; to: string; days?: number };
  revenue: number;
  costs: number;
  /** Null when no costs are recorded: profit is unknown, not "equal to revenue". */
  operatingProfit: number | null;
  profitReason: "no_costs_recorded" | null;
  receivablesOutstanding: number;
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
  change: MoneyChange | null;
}

// ─────────────────────────────────────────────────────────────────────────
// Farm row (inside PortfolioResponse.farms)
// ─────────────────────────────────────────────────────────────────────────

export interface PortfolioFarmRow {
  farmId: string;
  name: string;
  state: FarmState;
  openFlocks: number;
  liveBirds: number;
  unassessableFlocks: number;
  needsActionCount: number;
  dataGapCount: number;
  /** Most urgent action, else most urgent data gap, else "checks could not be run". */
  topSignal: {
    title: string;
    severity: PortfolioSignal["severity"];
    source: PortfolioSignal["source"];
    reason: PortfolioReason;
  } | null;
  /** Sources that could not be checked for THIS farm. */
  sourcesUnavailable: Array<
    "insights" | "health" | "inventory" | "finance" | "records"
  >;
  /** Last SUBMITTED/APPROVED record across the farm's open flocks. */
  lastRecordDate: string | null;
  activeWithdrawalCount: number;
  operatingProfit: number | null;
}

// ─────────────────────────────────────────────────────────────────────────
// Summary response (GET /dashboard/summary[?farmId=])
// ─────────────────────────────────────────────────────────────────────────

export interface PortfolioResponse {
  generatedAt: string;
  scope: PortfolioScope;
  unavailable: PortfolioUnavailableSection[];
  needsAction: { totalCount: number; items: PortfolioSignal[] };
  dataGaps: {
    /** Signals, not flocks. */
    totalCount: number;
    /** Distinct flocks behind them. Optional for an older backend. */
    flocksAffected?: number;
    items: PortfolioSignal[];
    asOfDate: string;
  };
  money: PortfolioMoney | null;
  production: ProductionSection | null;
  farms: PortfolioFarmRow[];
  notes: PortfolioNote[];
}

// ─────────────────────────────────────────────────────────────────────────
// Flock breakdown (GET /dashboard/flocks?farmId=)
// ─────────────────────────────────────────────────────────────────────────

/** `idle` is reserved: the breakdown only lists open flocks today. */
export type FlockBreakdownState =
  | "critical"
  | "attention"
  | "unassessable"
  | "healthy"
  | "idle";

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
  /** Distinct needs-action signals targeting this flock after dedupe. */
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