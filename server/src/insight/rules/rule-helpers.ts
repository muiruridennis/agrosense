// insight/rules/rule-helpers.ts

import { EvidenceStrength, Signal } from '../signals/signal.types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type Evidence = 'strong' | 'moderate' | 'weak';

export function humanMetric(metric: string): string {
  return metric.replace(/_/g, ' ');
}

/** 'insufficient' and 'weak' both surface as 'weak'. Never inflate. */
export function toEvidence(quality: EvidenceStrength): Evidence {
  if (quality === 'strong') return 'strong';
  if (quality === 'moderate') return 'moderate';
  return 'weak';
}

/**
 * Evidence for patterns that compare against a reference or measure a
 * velocity: strong only with a strong flock baseline, otherwise moderate.
 */
export function patternEvidence(signal: Signal): Evidence {
  return signal.baseline.source === 'flock' &&
    signal.baseline.quality === 'strong'
    ? 'strong'
    : 'moderate';
}

/**
 * True when the signal's latest record is recent enough to act on.
 * Unknown age is treated as fresh (the extractor could not tell).
 */
export function isFresh(signal: Signal, maxAgeDays: number): boolean {
  return signal.dataAgeDays == null || signal.dataAgeDays <= maxAgeDays;
}

export function round2(n: number | null): number | null {
  return n == null ? null : Number(n.toFixed(2));
}

export interface DirectionalDeviation {
  direction: 'up' | 'down';
  /** Always positive, as a fraction. */
  magnitude: number;
  /**
   * 'flock': relative to the flock's own baseline.
   * 'benchmark': distance OUTSIDE the benchmark range, relative to the
   *              violated bound. Inside the range is never a deviation.
   */
  basis: 'flock' | 'benchmark';
}

/**
 * The one place that decides "is this signal deviating, which way, and
 * by how much" — so no rule can mistake a benchmark midpoint for a
 * baseline.
 */
export function directionalDeviation(
  signal: Signal,
): DirectionalDeviation | null {
  if (signal.observed == null) return null;

  if (
    signal.baseline.source === 'flock' &&
    signal.deviationPct != null &&
    signal.deviationPct !== 0
  ) {
    return {
      direction: signal.deviationPct > 0 ? 'up' : 'down',
      magnitude: Math.abs(signal.deviationPct),
      basis: 'flock',
    };
  }

  const range = signal.benchmarkRange;
  if (range && signal.rangeStatus === 'above' && range.max > 0) {
    return {
      direction: 'up',
      magnitude: (signal.observed - range.max) / range.max,
      basis: 'benchmark',
    };
  }
  if (range && signal.rangeStatus === 'below' && range.min > 0) {
    return {
      direction: 'down',
      magnitude: (range.min - signal.observed) / range.min,
      basis: 'benchmark',
    };
  }
  return null;
}

export function signedMagnitude(d: DirectionalDeviation): number {
  return d.direction === 'up' ? d.magnitude : -d.magnitude;
}

/** Days between consecutive series points. Assumes 1 when dates unknown. */
export function dayGaps(signal: Signal): number[] {
  const n = signal.series.length;
  if (n < 2) return [];

  const dates = signal.seriesDates;
  if (!dates || dates.length !== n) return new Array<number>(n - 1).fill(1);

  const gaps: number[] = [];
  for (let i = 1; i < n; i++) {
    gaps.push(
      Math.max(
        1,
        Math.round((dates[i].getTime() - dates[i - 1].getTime()) / MS_PER_DAY),
      ),
    );
  }
  return gaps;
}

/** True when the last `points` observations are on consecutive days. */
export function lastPointsConsecutive(signal: Signal, points: number): boolean {
  if (points < 2 || signal.series.length < points) return false;
  return dayGaps(signal)
    .slice(-(points - 1))
    .every((g) => g === 1);
}