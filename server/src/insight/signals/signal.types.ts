// insight/signals/signal.types.ts

/**
 * A Signal is a raw observation about one metric on one flock over one
 * window. It is not yet an insight — it is the raw material rules
 * evaluate. Every signal carries its own evidence and uncertainty.
 */

import { InsightCategory } from '../insight.types';

export type MetricName =
  | 'production_rate'
  | 'feed_per_bird'
  | 'water_per_bird'
  | 'mortality_rate'
  | 'culling_rate'
  | 'average_weight'
  | 'weight_gain'
  | 'fcr';

export type BaselineSource = 'flock' | 'benchmark' | 'none';

export type EvidenceStrength = 'strong' | 'moderate' | 'weak' | 'insufficient';

/**
 * What `series` contains.
 *  - 'daily':  one value per recorded day (dates in `seriesDates` when known)
 *  - 'period': NOT a daily series. Only period aggregates exist, so `series`
 *              is empty and rules needing day-level history must skip it.
 *  - 'none':   no history at all.
 */
export type SeriesGranularity = 'daily' | 'period' | 'none';

export type RangeStatus = 'below' | 'within' | 'above';

export interface SignalScope {
  farmId: string;
  flockId: string;
  flockName: string | null;
  houseId?: string | null;
  breed: string;
  flockType: string;
  ageDays: number;
}

export interface SignalWindow {
  /** Days the signal covers. */
  days: number;
  /** Date of the most recent data point (not "now"). */
  latestDate: Date;
}

export interface SignalBaseline {
  /**
   * 'flock': mean of the flock's own history BEFORE the evaluation
   *          window (the most recent days are held out, so a developing
   *          problem cannot contaminate its own yardstick).
   * 'benchmark': midpoint of the benchmark range. Informational only —
   *          a midpoint is not a baseline, so no deviation is computed
   *          from it. Rules must use `rangeStatus` instead.
   */
  value: number | null;
  source: BaselineSource;
  /** 'insufficient'/'weak' means a rule must not fire on this alone. */
  quality: EvidenceStrength;
  /** The flock's own min/max or the benchmark range. */
  range: { min: number; max: number } | null;
  /** Number of observations the baseline was computed from. */
  sampleSize: number;
}

export interface Signal {
  metric: MetricName;
  category: InsightCategory;
  scope: SignalScope;
  window: SignalWindow;
  baseline: SignalBaseline;

  /** The metric's current value. Null when no recent data. */
  observed: number | null;

  /**
   * The value at the start of the comparison window, on the SAME basis
   * as `observed`. Null when unknown.
   */
  previousObserved: number | null;

  /** Signed absolute deviation. ONLY set when baseline.source === 'flock'. */
  deviation: number | null;

  /** Signed relative deviation (fraction). ONLY set when source === 'flock'. */
  deviationPct: number | null;

  trendDirection: 'up' | 'down' | 'flat';

  /** Percent change (e.g. 5 = 5%) from window start to end. Signed. */
  trendMagnitude: number | null;

  seriesGranularity: SeriesGranularity;

  /** Recorded daily values, ascending by date. Empty unless 'daily'. */
  series: number[];

  /** Dates aligned with `series`; null when the source gave no dates. */
  seriesDates: Date[] | null;

  /**
   * Benchmark range that applied at each `series` point, for metrics
   * whose range moves with the flock's age (weight). A weight from last
   * week must be judged against last week's band, not today's. Null when
   * not available (no dates, or no applicable benchmark).
   */
  seriesRanges: Array<{ min: number; max: number }> | null;

  /** Distinct recorded days in the window. */
  coverageDays: number;

  /** Date of the latest underlying record, when known. */
  latestDataDate: Date | null;

  /** UTC days between the latest record and now. Null = unknown. */
  dataAgeDays: number | null;

  /** Benchmark range applicable to this flock's type and age, if any. */
  benchmarkRange: { min: number; max: number } | null;

  /** Where `observed` sits against `benchmarkRange`. Null if no range. */
  rangeStatus: RangeStatus | null;
}

export interface SignalBag {
  scope: SignalScope;
  window: SignalWindow;
  signals: Signal[];
  /** True when the flock has too little history for meaningful signals. */
  insufficientHistory: boolean;
  recordsLogged: number;
  latestRecordDate: Date | null;
  generatedAt: Date;
}
