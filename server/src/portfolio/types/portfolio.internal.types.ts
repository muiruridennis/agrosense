// portfolio/portfolio.internal.types.ts
//
// Internal contracts of the Portfolio module.
//
// These are NOT part of the HTTP response contract (that lives in
// portfolio.types.ts). They describe the shapes PortfolioService derives from
// the services it consumes, so the service file holds behaviour, not
// declarations.

import type { InsightSeverity } from '../../insight/insight.types';
import type { FarmFlockPerformanceService } from '../../farm-flock-performance/farm-flock-performance.service';
import type { FlockRecordsService } from '../../flock-records/flock-records.service';
import type { FinanceReportsService } from '../../finance/finance-reports.service';
import type {
  CostsQuality,
  PortfolioResponse,
  PortfolioSignal,
} from '../types/portfolio.types';

/**
 * Result returned by FarmFlockPerformanceService.evaluateFarm().
 *
 * Derived directly from the injected service class instead of importing the
 * interface from the service file, so Portfolio stays coupled to the real
 * contract rather than a duplicate of it.
 */
export type FarmFlockPerformance = Awaited<
  ReturnType<FarmFlockPerformanceService['evaluateFarm']>
>;

/**
 * Result returned by one flock inside FarmFlockPerformanceService.
 */
export type FlockPerformance =
  FarmFlockPerformance['flocksPerformance'][number];

/**
 * One concern returned by FlockPerformance.
 */
export type PerformanceConcern = FlockPerformance['topConcerns'][number];

/**
 * Portfolio health is an operational state.
 *
 * It is NOT a scientific biological measurement.
 */
export type PortfolioHealth = 'healthy' | 'attention' | 'critical';

/**
 * Normalized item shown in the Portfolio attention/insights feeds.
 */
export interface PortfolioAttentionItem {
  flockId: string;

  flockName: string | null;

  /**
   * Which lane the insight belongs to, by the same rule as the summary:
   * `action` (real finding, MEDIUM or above), `data_gap` (missing or poor
   * data) or `info` (real finding below MEDIUM). `attention` lists only
   * `action` items; `insights` lists all three so the UI can split them.
   */
  lane: 'action' | 'data_gap' | 'info';

  category: string;

  severity: InsightSeverity;

  title: string;

  description: string;

  isActionable: boolean;

  /**
   * @deprecated v2 insight engine no longer produces a numeric
   * confidence. Always null. Read `evidenceStrength` instead.
   * Kept so existing API consumers that destructure this field
   * still type-check.
   */
  confidence: number | null;

  /**
   * v2 replacement for `confidence`: a tier, not a percentage.
   * 'strong' means a strong flock baseline backed the insight;
   * 'moderate' or 'weak' mean the reference was thinner.
   */
  evidenceStrength: 'strong' | 'moderate' | 'weak';

  timestamp: Date;
}

/**
 * Farm-level portfolio aggregation.
 */
export interface PortfolioFarmBreakdown {
  farmId: string;

  farmName: string;

  houses: {
    total: number;
    available: number;
    occupied: number;
    maintenance: number;
    decommissioned: number;
    resting: number;
  };

  flocks: {
    total: number;
    active: number;
    suspended: number;
    closed: number;
  };

  birds: {
    current: number;
    active: number;
  };

  intelligence: {
    health: PortfolioHealth;

    insightCount: number;

    actionableInsightCount: number;

    criticalInsightCount: number;

    highInsightCount: number;
  };

  /**
   * Canonical performance score supplied by
   * FarmFlockPerformanceService.
   */
  performanceScore: number | null;
}

/**
 * Detailed farm command-center response.
 */
export interface FarmOverview extends PortfolioFarmBreakdown {
  attention: PortfolioAttentionItem[];

  /**
   * Sourced from FlockPerformance.allConcerns, so informational,
   * non-actionable insights are visible here — not only the actionable
   * subset that `attention` carries.
   */
  insights: PortfolioAttentionItem[];

  flockPerformance: {
    flockId: string;

    flockName: string | null;

    currentCount: number;

    insightCount: number;

    actionableInsightCount: number;

    /** Highest severity among this flock's action items; null when it has none. */
    highestSeverity: InsightSeverity | null;

    performanceScore: number;
  }[];

  questions: {
    performingWell: boolean;

    needsAttention: boolean;

    criticalRisk: boolean;
  };

  generatedAt: Date;
}

/** One row of the summary response's `farms` array. */
export type FarmRow = PortfolioResponse['farms'][number];

/**
 * Sources a single farm can report as unchecked.
 *
 * Deliberately narrower than the top-level `unavailable` list: production is a
 * fleet-wide section, not a per-farm signal source, so it can never appear in
 * `sourcesUnavailable` and cannot be mapped to a `PortfolioSignal['source']`.
 */
export type SourceName = FarmRow['sourcesUnavailable'][number];

/** Every top-level section that can fail to load (per-farm sources + production). */
export type UnavailableSection = PortfolioResponse['unavailable'][number];

/** Finance summary as returned by FinanceReportsService.getSummary(). */
export type FinanceSummary = Awaited<
  ReturnType<FinanceReportsService['getSummary']>
>;

/** One row of FlockRecordsService.getPortfolioMissingRecords(). */
export type MissingRow = Awaited<
  ReturnType<FlockRecordsService['getPortfolioMissingRecords']>
>[number];

/**
 * Last record dates per flock.
 *
 * `lastSubmittedDate` = last SUBMITTED/APPROVED record (what the insight
 * engine sees); `lastRecordDate` = last saved record in any status.
 */
export interface LastRecordInfo {
  lastRecordDate: string;
  lastSubmittedDate: string | null;
}

interface SourceFailures {
  /** Farms for which this source could not be fully read. */
  failedFarmIds: Set<string>;
  /** Farms whose source returned more rows than Portfolio received. */
  truncatedFarmIds: Set<string>;
}

export interface HealthLoadResult extends SourceFailures {
  byFarm: Map<
    string,
    {
      signals: PortfolioSignal[];
      activeWithdrawalCount: number;
      /** Flocks for which Health itself raised a "no records" alert. */
      recordsGapFlockIds: Set<string>;
    }
  >;
}

export interface InventoryLoadResult extends SourceFailures {
  byFarm: Map<string, PortfolioSignal[]>;
}

export interface PortfolioFinanceResult {
  period: { from: string; to: string };
  revenue: number;
  costs: number;
  operatingProfit: number | null;
  profitReason: 'no_costs_recorded' | null;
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
  partial: boolean;
  /** Eligible farms whose summary or receivables could not be read. */
  failedFarmIds: Set<string>;
  /** Farms whose receivables reached RECEIVABLES_LIMIT, so overdue totals may be incomplete. */
  truncatedFarmIds: Set<string>;
  /** Feed costing coverage over the farms that were actually included. */
  costsQuality: CostsQuality;
  signalsByFarm: Map<string, PortfolioSignal[]>;
  operatingProfitByFarm: Map<string, number | null>;
  previousRevenue: number;
  previousCosts: number;
  previousOperatingProfit: number | null;
  previousPartial: boolean;
  /** The window compared against, when the caller chose the period. */
  previousPeriod: { from: string; to: string } | null;
  periodMode: 'selected' | 'month_to_date';
  change: {
    revenuePct: number | null;
    costsPct: number | null;
    operatingProfitChange: number | null;
  };
}

/** One row of FlockRecordsService.getDailyProductionAggregates(). */
export type DailyProductionRow = Awaited<
  ReturnType<FlockRecordsService['getDailyProductionAggregates']>
>[number];

/** Per-flock totals over one production window. */
export interface WindowTotals {
  eggs: number;
  mortality: number;
  /** Distinct days with an approved record. */
  days: Set<string>;
}

/** Lifetime stats the flock breakdown needs, from PortfolioQueries. */
export interface FlockCumulativeStats {
  recordCount: number;
  latestEggs: number | null;
  latestMortality: number | null;
}
export interface DailyFeedRow {
  flockId: string;
  date: string; // YYYY-MM-DD
  feedKg: number;
}