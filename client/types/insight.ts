// lib/types/insight.ts

/**
 * The insights API contract — mirrors insight/dto/insight.dto.ts.
 *
 * No imports, no runtime deps. If the backend DTO changes, this
 * must change with it; the two are kept deliberately in sync by hand.
 *
 *  - Dates are ISO strings; `dataThrough` is a date only (YYYY-MM-DD).
 *  - Every key ending in `Pct` is a SIGNED FRACTION (0.1 = 10%).
 *  - Unknown values are `null`, never omitted and never a fake default.
 */

export type InsightSeverityValue =
  | "info"
  | "low"
  | "medium"
  | "high"
  | "critical";

export type InsightStatusValue =
  | "active"
  | "acknowledged"
  | "resolved"
  | "dismissed";

export type InsightCategoryValue =
  | "production"
  | "feed"
  | "health"
  | "growth"
  | "environment"
  | "financial"
  | "water"
  | "mortality"
  | "uniformity";

export type InsightKindValue = "reading" | "pattern" | "data" | "quality";

export type EvidenceStrengthValue = "strong" | "moderate" | "weak";

export type EvidenceBasis = "flock-history" | "benchmark" | "mixed" | "records";

export type InsightConcern = "flock" | "data-quality";

export interface InsightReadingDto {
  metric: string | null;
  observed: number | null;
  expected: number | null;
  expectedRange: { min: number; max: number } | null;
  previous: number | null;
  deviationPct: number | null;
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
  id: string;

  concern: InsightConcern;
  kind: InsightKindValue;
  ruleId: string;
  category: InsightCategoryValue;
  severity: InsightSeverityValue;
  status: InsightStatusValue;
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

  farm: { id: string; name: string | null };
  house: { id: string | null };
  flock: {
    id: string;
    name: string | null;
    type: string | null;
    breed: string | null;
    ageDays: number | null;
  };

  dataThrough: string | null;
  evaluatedAt: string;

  action: InsightActionDto | null;
}

export interface FlockCoverageDto {
  insufficientHistory: boolean;
  evaluatedCategories: InsightCategoryValue[];
}

export interface FlockInsightsResponse {
  flockId: string;
  evaluatedAt: string;
  insights: InsightDto[];
  coverage: FlockCoverageDto;
}

/** Envelope shape returned by the API client. */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

/**
 * An InsightDto augmented with the flock name resolved client-side
 * (the raw endpoint returns farm.name = null on non-portfolio routes).
 */
export interface ScopedInsight extends InsightDto {
  farmName: string | null;
}
