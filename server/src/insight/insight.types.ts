// insight/insight.types.ts

/**
 * Insight Module - Type Definitions
 *
 * The Insight layer DESCRIBES what the data shows. Recommendations are a
 * separate concern. (`suggestedFocus` is a pointer to where to look, not
 * a decision.)
 */

// ─── ENUMS ────────────────────────────────────────────────────────────────

export enum InsightCategory {
  PRODUCTION = 'production',
  FEED = 'feed',
  HEALTH = 'health',
  GROWTH = 'growth',
  ENVIRONMENT = 'environment',
  FINANCIAL = 'financial',
  WATER = 'water',
  MORTALITY = 'mortality',
  UNIFORMITY = 'uniformity',
}

export enum InsightSeverity {
  INFO = 'info',
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum InsightStatus {
  ACTIVE = 'active',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed',
}

export const SEVERITY_RANK: Record<InsightSeverity, number> = {
  [InsightSeverity.INFO]: 0,
  [InsightSeverity.LOW]: 1,
  [InsightSeverity.MEDIUM]: 2,
  [InsightSeverity.HIGH]: 3,
  [InsightSeverity.CRITICAL]: 4,
};

// ─── INSIGHT ──────────────────────────────────────────────────────────────

/**
 * What an insight is ABOUT.
 *  reading:  one recorded value (e.g. a zero)
 *  pattern:  behaviour over time or against a reference
 *  data:     the records themselves have a gap (e.g. they stopped)
 *  quality:  the records look untrustworthy (e.g. copy-pasted)
 */
export type InsightKind = 'reading' | 'pattern' | 'data' | 'quality';

export interface InsightContext {
  breed?: string;
  age?: number;
  stage?: string;
  type?: string;
  placementDate?: Date;
  farmId?: string;
  houseId?: string;
  flockId?: string;
  flockName?: string;
}

export interface ActingUser {
  id: string;
  fullName: string | null;
}

export interface Insight {
  /** Stable identity of the "subject" (flock + kind + metrics). */
  id: string; // = fingerprint
  fingerprint: string;
  ruleId: string;
  kind: InsightKind;
  category: InsightCategory;
  severity: InsightSeverity;
  status: InsightStatus;

  title: string;
  description: string;
  interpretation?: string;
  suggestedFocus?: string;

  evidenceStrength: 'strong' | 'moderate' | 'weak';

  /**
   * Rule-specific structured data. Convention: every key ending in `Pct`
   * is a SIGNED FRACTION (0.1 = 10%), never a percentage number.
   */
  data: Record<string, unknown>;
  context: InsightContext;

  /** When the signals behind this insight were generated. */
  timestamp: Date;
  /**
   * Date of the newest record behind the PRIMARY signal (UTC). Not when
   * the insight was computed: for a stale-records insight this is the
   * last time anyone recorded anything. Null when unknown.
   */
  dataThrough: Date | null;
  /** True while the insight is open (no action in force). */
  isActionable: boolean;

  actionTakenAt?: Date;
  actionTakenBy?: ActingUser;
  actionNote?: string;
}

/**
 * Result of evaluating one flock. Insights are exceptions, so on their
 * own they cannot distinguish "healthy" from "never evaluated". This can.
 */
export interface FlockEvaluation {
  insights: Insight[];
  /** Categories that had a usable signal. Absent = no data, not healthy. */
  evaluatedCategories: InsightCategory[];
  /** Too little history to say anything; insights is empty by design. */
  insufficientHistory: boolean;
  /** Number of daily/summary records used by the insight extractor. */
  recordsLogged: number;
}

/** @deprecated Not used by the engine. Kept so existing imports compile. */
export interface InsightData {
  actual: number | string;
  expected?: number | string;
  expectedRange?: { min: number; max: number };
  expectedDisplay?: string;
  unit?: string;
  previous?: number | string;
  percentChange?: number;
  dataDate?: Date | string;
}

/** @deprecated Not used by the engine. Kept so existing imports compile. */
export interface InsightCollection {
  insights: Insight[];
  summary: {
    total: number;
    bySeverity: Record<InsightSeverity, number>;
    byCategory: Record<InsightCategory, number>;
    actionable: number;
  };
  highestSeverity: InsightSeverity | null;
  generatedAt: Date;
  flockId: string;
  dataFreshness: {
    daysSinceLastRecord: number;
    hasTodayRecord: boolean;
    lastRecordDate: Date | null;
  };
}

// ─── BENCHMARK TYPES ──────────────────────────────────────────────────────

export interface ProductionBenchmarks {
  peak: number;
  good: number;
  minimum: number;
  dropThreshold: number;
}

export interface FeedBenchmarks {
  min: number;
  max: number;
  target: number;
}

export interface HealthBenchmarks {
  mortalityThreshold: number;
  cullingThreshold: number;
  mortalitySpikeThreshold: number;
  sickBirdThreshold: number;
}

export interface GrowthBenchmarks {
  minWeight: number;
  maxWeight: number;
  targetWeight: number;
  minDailyGain: number;
  uniformityTarget: number;
}

export interface WaterBenchmarks {
  min: number;
  max: number;
  waterToFeedRatioMin: number;
  waterToFeedRatioMax: number;
}

export interface FlockBenchmarks {
  production: ProductionBenchmarks;
  feed: FeedBenchmarks;
  health: HealthBenchmarks;
  growth: GrowthBenchmarks;
  water: WaterBenchmarks;
  version: string;
  effectiveDate: Date;
  isCustom: boolean;
}
export const RULE_ID = {
  ZERO_ANOMALY: 'R1-zero-anomaly',
  THRESHOLD_CROSSING: 'R2-threshold-crossing',
  SUSTAINED_DEVIATION: 'R3-sustained-deviation',
  CORRELATED_DEVIATION: 'R4-correlated-deviation',
  RATE_OF_CHANGE: 'R5-rate-of-change',
  STALE_RECORDS: 'R6-stale-records',
  STILL_OUTSIDE_RANGE: 'R7-still-outside-range',
  WEEKLY_PRODUCTION_DROP: 'R8-weekly-production-drop',
  GROWTH_OFF_CURVE: 'R9-growth-off-curve',
  REPEATED_VALUES: 'R10-repeated-values',
} as const;

export type RuleId = (typeof RULE_ID)[keyof typeof RULE_ID];
