// insight/dto/insight.dto.ts

/**
 * The insights API contract.
 *
 * Pure types with NO imports, so the frontend can copy this file (or
 * generate its own types from it). Nothing here may depend on backend
 * enums, entities or rule internals: a UI built on this never has to
 * know which rule fired.
 *
 * Conventions
 *  - Dates are ISO strings. `dataThrough` is a date only (YYYY-MM-DD, UTC).
 *  - Every key ending in `Pct` is a SIGNED FRACTION (0.1 = 10%).
 *  - Unknown values are `null`, never omitted and never a fake default.
 */

export type InsightSeverityValue = 'info' | 'low' | 'medium' | 'high' | 'critical';
export type InsightStatusValue = 'active' | 'acknowledged' | 'resolved' | 'dismissed';
export type InsightCategoryValue =
  | 'production' | 'feed' | 'health' | 'growth' | 'environment'
  | 'financial' | 'water' | 'mortality' | 'uniformity';
export type InsightKindValue = 'reading' | 'pattern' | 'data' | 'quality';
export type EvidenceStrengthValue = 'strong' | 'moderate' | 'weak';

/**
 * What the finding was measured against.
 *  flock-history: the flock's own recent past
 *  benchmark:     a generic expectation for the breed and age
 *  mixed:         one side of each (correlated insights)
 *  records:       about the records themselves, not a metric
 */
export type EvidenceBasis = 'flock-history' | 'benchmark' | 'mixed' | 'records';

/**
 * 'flock':        something about the birds or their performance.
 * 'data-quality': something about the RECORDS (gaps, copy-paste). Show it
 *                 differently: it is not a statement about flock health.
 */
export type InsightConcern = 'flock' | 'data-quality';

/** The numbers behind an insight, in one stable shape for every rule. */
export interface InsightReadingDto {
  metric: string | null;
  observed: number | null;
  /** The single reference value, when there is one. */
  expected: number | null;
  expectedRange: { min: number; max: number } | null;
  previous: number | null;
  deviationPct: number | null;
  /** Corroborating side of a correlated insight; null otherwise. */
  correlated: {
    metric: string | null;
    observed: number | null;
    deviationPct: number | null;
  } | null;
}

export interface InsightActionDto {
  takenAt: string;
  takenBy: { id: string; fullName: string | null };
  note: string | null;
}

export interface InsightDto {
  /** Stable identity. Use it in the acknowledge/dismiss/resolve routes. */
  id: string;

  concern: InsightConcern;
  kind: InsightKindValue;
  /** For support and analytics only. Never display it. */
  ruleId: string;
  category: InsightCategoryValue;
  severity: InsightSeverityValue;
  status: InsightStatusValue;
  /** True while open: no action from a person is currently in force. */
  isActionable: boolean;

  title: string;
  description: string;
  interpretation: string | null;
  suggestedFocus: string | null;

  evidence: {
    strength: EvidenceStrengthValue;
    basis: EvidenceBasis | null;
  };

  metric: string | null;
  reading: InsightReadingDto;

  /** `farm.name` is null unless the endpoint resolves it (portfolio routes do). */
  farm: { id: string; name: string | null };
  /** `house.id` is null when the flock's house is not known. */
  house: { id: string | null };
  flock: {
    id: string;
    name: string | null;
    type: string | null;
    breed: string | null;
    ageDays: number | null;
  };

  /**
   * Date of the newest record behind this insight. THIS is the date to
   * show users ("based on records up to 10 Oct").
   */
  dataThrough: string | null;
  /** When the insight was computed. Insights are recomputed on every request, so never show this as "when it happened". */
  evaluatedAt: string;

  /** The response of a person to this insight, while it is still in force. */
  action: InsightActionDto | null;
}

export interface FlockCoverageDto {
  /** Too few records to evaluate anything. Insights is empty by design. */
  insufficientHistory: boolean;
  /**
   * Categories with a usable signal. A category missing here has NO DATA,
   * which is different from being healthy.
   */
  evaluatedCategories: InsightCategoryValue[];
}

export interface FlockInsightsResponse {
  flockId: string;
  evaluatedAt: string;
  insights: InsightDto[];
  coverage: FlockCoverageDto;
}