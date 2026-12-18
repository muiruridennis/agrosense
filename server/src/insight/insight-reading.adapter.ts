// insight/insight-reading.adapter.ts

import {
  Insight,
  InsightCategory,
  InsightSeverity,
} from './insight.types';

/**
 * A stable, rule-agnostic view of the measurement behind an insight.
 *
 * v2's `Insight.data` is deliberately rule-specific: R1 emits
 * `{metric, observed}`, R3 emits `{metric, baseline, current, ...}`,
 * R4 emits `{primary: {...}, secondary: {...}}`, and so on. Consumers
 * that just want "what was measured, what did we compare it to" should
 * not have to know which rule fired.
 *
 * Every field is nullable. When the adapter cannot honestly extract a
 * value for a given rule, it returns null rather than a plausible-
 * looking default. A null here means "this rule does not report this
 * field", not "the field was zero".
 */
export interface InsightReading {
  /** Metric name, when the rule reports one. */
  metric: string | null;

  /** Current value the rule evaluated. */
  observed: number | null;

  /**
   * The single reference value the rule compared against, when there
   * is one. For R2 this is the threshold; for R3 it is the baseline;
   * for R5 it is the first value in the window. Null for R4 (which
   * has two references, one per side).
   */
  expected: number | null;

  /** Accepted range, when the rule has one (benchmark-based rules). */
  expectedRange: { min: number; max: number } | null;

  /** Previous value on the same basis as `observed`, when known. */
  previous: number | null;

  /** Signed deviation as a fraction (0.1 = 10%). Null when unavailable. */
  deviationPct: number | null;

  /**
   * For paired-rule insights (R4): the corroborating side.
   * Null for single-metric rules.
   */
  correlated: {
    metric: string | null;
    observed: number | null;
    deviationPct: number | null;
  } | null;
}

const EMPTY: InsightReading = {
  metric: null,
  observed: null,
  expected: null,
  expectedRange: null,
  previous: null,
  deviationPct: null,
  correlated: null,
};

export function readInsight(insight: Insight): InsightReading {
  const data = insight.data;

  // R6 — stale records: about the data, not a measurement. Report the
  // stalest metric only; every numeric field stays null on purpose.
  if ('staleMetrics' in data) {
    return { ...EMPTY, metric: stringOrNull(data.metric) };
  }

  // R8 — weekly production drop: this week's mean vs last week's.
  if ('priorMean' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.recentMean),
      expected: numberOrNull(data.priorMean),
      deviationPct: signedFractionOrNull(data.changePct),
    };
  }

  // R9 — growth off-curve: latest weight vs the lower bound of its band.
  if ('lowerBound' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.observed),
      expected: numberOrNull(data.lowerBound),
      previous: numberOrNull(data.previous),
      deviationPct: signedFractionOrNull(data.shortfallPct),
    };
  }

  // R10 — repeated values: a data-quality finding, no reference value.
  if ('repeatedValue' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.repeatedValue),
    };
  }

  // R4 — correlated deviation: paired shape.
  if (isRecord(data.primary) && isRecord(data.secondary)) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.primary.metric),
      observed: numberOrNull(data.primary.observed),
      expected: numberOrNull(data.primary.baseline),
      expectedRange: rangeOrNull(data.primary.benchmarkRange),
      deviationPct: signedFractionOrNull(data.primary.deviationPct),
      correlated: {
        metric: stringOrNull(data.secondary.metric),
        observed: numberOrNull(data.secondary.observed),
        deviationPct: signedFractionOrNull(data.secondary.deviationPct),
      },
    };
  }

  // R2 — threshold crossing: metric, observed, previous, threshold, breach.
  if ('threshold' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.observed),
      expected: numberOrNull(data.threshold),
      previous: numberOrNull(data.previous),
    };
  }

  // R5 — rate of change: metric, firstValue, lastValue, ratePerDay.
  if ('ratePerDay' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.lastValue),
      expected: numberOrNull(data.firstValue),
      deviationPct: signedFractionOrNull(data.ratePerDay),
    };
  }

  // R3 — sustained deviation: metric, baseline, current, deviationPct.
  if ('baseline' in data && 'current' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.current),
      expected: numberOrNull(data.baseline),
      deviationPct: signedFractionOrNull(data.deviationPct),
    };
  }

  // R1 — zero anomaly: metric, observed (always 0).
  if ('observed' in data && 'metric' in data) {
    return {
      ...EMPTY,
      metric: stringOrNull(data.metric),
      observed: numberOrNull(data.observed),
    };
  }

  return EMPTY;
}

// ─── internal guards ────────────────────────────────────────────────────

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function numberOrNull(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function stringOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

function rangeOrNull(v: unknown): { min: number; max: number } | null {
  if (!isRecord(v)) return null;
  const min = numberOrNull(v.min);
  const max = numberOrNull(v.max);
  return min != null && max != null ? { min, max } : null;
}

function signedFractionOrNull(v: unknown): number | null {
  return numberOrNull(v);
}

// ─── convenience, so consumers do not re-derive these ───────────────────

/** Human label for a metric name, e.g. 'feed_per_bird' → 'feed per bird'. */
export function humanMetricName(metric: string | null): string {
  return metric ? metric.replace(/_/g, ' ') : 'this metric';
}

/** Numeric sort weight for an evidence tier, highest = most confident. */
export function evidenceWeight(
  strength: Insight['evidenceStrength'],
): number {
  return strength === 'strong' ? 3 : strength === 'moderate' ? 2 : 1;
}

/** Category label used by consumers that need a slug. */
export function categorySlug(category: InsightCategory): string {
  return String(category);
}

/** Severity label passthrough, kept so consumers don't import the enum. */
export function severityLabel(severity: InsightSeverity): string {
  return String(severity);
}