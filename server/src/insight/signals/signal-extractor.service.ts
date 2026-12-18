// insight/signals/signal-extractor.service.ts

import { Injectable, Logger } from '@nestjs/common';

import { FlockAnalyticsService } from '../../flock-analytics/flock-analytics.service';
import { BenchmarkService } from '../benchmark.service';
import { InsightCategory } from '../insight.types';
import {
  MetricName,
  RangeStatus,
  SeriesGranularity,
  Signal,
  SignalBag,
  SignalBaseline,
  SignalScope,
} from './signal.types';

/**
 * Turns a flock's analytics into a bag of signals.
 *
 * A pure adapter: analytics in, signals out, no claims about meaning.
 * Its main responsibility is HONESTY about the evidence:
 *
 *  - baselines come from the flock's own history, excluding the most
 *    recent days being evaluated;
 *  - benchmarks are only attached when they apply to the flock's type
 *    and age (a day-14 broiler is not compared with a market-weight band);
 *  - period aggregates are never passed off as a daily series;
 *  - data age is recorded so rules can refuse stale readings.
 *
 * ASSUMPTIONS (verify against FlockAnalyticsService):
 *  1. getMortalityTrend().previous/currentMortalityPercent are on the same
 *     basis as each other AND as BenchmarkService's mortalityThreshold.
 *  2. Daily trend rows are objects with a numeric value key
 *     (productionRatePercent / averageWeightKg) and, optionally, a
 *     `date` | `recordDate` | `day` field. Without dates, days are assumed
 *     consecutive.
 *  3. Daily FEED and MORTALITY series are not exposed by the analytics
 *     service, so those metrics are 'period' signals. They get benchmark
 *     comparison only; sustained-deviation and rate-of-change rules skip
 *     them. Expose daily series from analytics to unlock both.
 */

const TREND_WINDOW_DAYS = 14;
const MIN_RECORDS_FOR_INSIGHTS = 3;

/** Most recent points held out of the baseline (= the evaluation window). */
const BASELINE_HOLDOUT_POINTS = 3;
const BASELINE_MIN_POINTS = 7;
const BASELINE_STRONG_POINTS = 10;
/** Coefficient of variation above which the flock's own history is too noisy. */
const BASELINE_MAX_CV = 0.25;
/** |percent change| below this is 'flat'. Percent units (2 = 2%). */
const FLAT_TREND_PERCENT = 2;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type FlockSummaryResult = Awaited<
  ReturnType<FlockAnalyticsService['getFlockSummary']>
>;

interface DailySeries {
  values: number[];
  dates: Date[] | null;
}

interface PeriodTrend {
  previous: number | null;
  current: number | null;
  percentChange: number | null;
}

interface SignalInput {
  metric: MetricName;
  category: InsightCategory;
  scope: SignalScope;
  observed: number;
  previousObserved: number | null;
  granularity: SeriesGranularity;
  series: number[];
  seriesDates: Date[] | null;
  seriesRanges?: Array<{ min: number; max: number }> | null;
  trendMagnitude: number | null;
  benchmarkRange: { min: number; max: number } | null;
  latestDataDate: Date | null;
}

@Injectable()
export class SignalExtractorService {
  private readonly logger = new Logger(SignalExtractorService.name);

  constructor(
    private readonly analytics: FlockAnalyticsService,
    private readonly benchmarks: BenchmarkService,
  ) {}

  async extractSignals(flockId: string, farmId: string): Promise<SignalBag> {
    const now = new Date();
    const summary = await this.analytics.getFlockSummary(flockId, farmId);
    const flock = summary.flock;

    const scope: SignalScope = {
      farmId,
      flockId,
      flockName: flock.name,
      breed: flock.breed,
      flockType: flock.type,
      ageDays: flock.age.days,
    };

    const [production, growth, mortality, feed] = await Promise.all([
      this.safely('production trend', flockId, () =>
        this.productionTrend(flockId, farmId),
      ),
      this.safely('growth trend', flockId, () =>
        this.growthTrend(flockId, farmId),
      ),
      this.safely('mortality trend', flockId, () =>
        this.mortalityTrend(flockId, farmId),
      ),
      this.safely('feed trend', flockId, () => this.feedTrend(flockId, farmId)),
    ]);

    const productionDate = this.parseDate(summary.production?.latestRecordDate);
    const feedDate = this.parseDate(summary.feed?.latestRecordDate);
    const growthDate = this.parseDate(summary.growth?.latestWeighedOn);
    const latestRecordDate = this.latestOf(productionDate, feedDate);

    const inputs: Array<SignalInput | null> = [
      this.productionInput(summary, scope, production, productionDate),
      this.feedInput(summary, scope, feed, feedDate),
      this.mortalityInput(summary, scope, mortality, latestRecordDate),
      this.growthInput(summary, scope, growth, growthDate),
    ];

    const signals = inputs
      .filter((i): i is SignalInput => i !== null)
      .map((i) => this.makeSignal(i, now));

    return {
      scope,
      window: {
        days: Math.max(1, ...signals.map((s) => s.window.days)),
        latestDate: latestRecordDate ?? now,
      },
      signals,
      insufficientHistory: summary.recordsLogged < MIN_RECORDS_FOR_INSIGHTS,
      recordsLogged: summary.recordsLogged,
      latestRecordDate,
      generatedAt: now,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // PER-METRIC INPUT BUILDERS
  // ═══════════════════════════════════════════════════════════════════════

  private productionInput(
    summary: FlockSummaryResult,
    scope: SignalScope,
    trend: DailySeries | null,
    latestDataDate: Date | null,
  ): SignalInput | null {
    const observed = summary.production?.latestProductionRatePercent;
    if (observed == null) return null;

    const range = this.benchmarks.isProductionBenchmarkApplicable(
      summary.flock.type,
      scope.ageDays,
    )
      ? this.benchmarkRangeOf(summary, 'production', scope)
      : null;

    return {
      metric: 'production_rate',
      category: InsightCategory.PRODUCTION,
      scope,
      observed,
      previousObserved:
        trend && trend.values.length >= 2 ? trend.values[0] : null,
      ...this.dailyFields(trend),
      benchmarkRange: range,
      latestDataDate,
    };
  }

  private feedInput(
    summary: FlockSummaryResult,
    scope: SignalScope,
    trend: PeriodTrend | null,
    latestDataDate: Date | null,
  ): SignalInput | null {
    const observed = summary.feed?.feedPerBirdGramsLatest;
    if (observed == null) return null;

    const range = this.benchmarks.isFeedBenchmarkApplicable(
      summary.flock.type,
      scope.ageDays,
    )
      ? this.benchmarkRangeOf(summary, 'feed', scope)
      : null;

    return {
      metric: 'feed_per_bird',
      category: InsightCategory.FEED,
      scope,
      observed,
      // Latest-day intake and a period average are different bases.
      previousObserved: null,
      ...this.periodFields(trend),
      benchmarkRange: range,
      latestDataDate,
    };
  }

  private mortalityInput(
    summary: FlockSummaryResult,
    scope: SignalScope,
    trend: PeriodTrend | null,
    latestDataDate: Date | null,
  ): SignalInput | null {
    // Prefer the trend's current value so `observed` and `previousObserved`
    // are guaranteed to be on the same basis (assumption 1 above).
    const useTrend = trend?.current != null;
    const observed = useTrend
      ? (trend!.current as number)
      : summary.health?.mortalityPercent;
    if (observed == null) return null;

    return {
      metric: 'mortality_rate',
      category: InsightCategory.HEALTH,
      scope,
      observed,
      previousObserved: useTrend ? (trend!.previous ?? null) : null,
      ...this.periodFields(trend),
      benchmarkRange: this.benchmarkRangeOf(summary, 'mortality', scope),
      latestDataDate,
    };
  }

  private growthInput(
    summary: FlockSummaryResult,
    scope: SignalScope,
    trend: DailySeries | null,
    latestDataDate: Date | null,
  ): SignalInput | null {
    const growth = summary.growth;
    if (!growth?.available) return null;

    const observed = growth.currentAverageWeightKg;
    if (observed == null) return null;

    const range = this.benchmarks.isGrowthBenchmarkApplicable(
      summary.flock.type,
      scope.ageDays,
    )
      ? this.benchmarkRangeOf(summary, 'growth', scope)
      : null;

    return {
      metric: 'average_weight',
      seriesRanges: this.growthRangesAt(summary, scope, trend),
      category: InsightCategory.GROWTH,
      scope,
      observed,
      previousObserved:
        trend && trend.values.length >= 2 ? trend.values[0] : null,
      ...this.dailyFields(trend),
      benchmarkRange: range,
      latestDataDate,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // BENCHMARK RANGES
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * The growth band that applied on each weighing day, so a weight is
   * judged against the band for the flock's age THEN. Null unless every
   * weighing has a date and an applicable benchmark.
   */
  private growthRangesAt(
    summary: FlockSummaryResult,
    scope: SignalScope,
    trend: DailySeries | null,
  ): Array<{ min: number; max: number }> | null {
    if (!trend || !trend.dates || trend.dates.length === 0) return null;

    const now = new Date();
    const ranges: Array<{ min: number; max: number }> = [];
    for (const date of trend.dates) {
      const ageAtPoint = Math.max(
        0,
        scope.ageDays - this.utcDayDiff(now, date),
      );
      if (
        !this.benchmarks.isGrowthBenchmarkApplicable(
          summary.flock.type,
          ageAtPoint,
        )
      ) {
        return null;
      }
      const b = this.benchmarks.getAgeAdjustedBenchmarks(
        summary.flock.type,
        ageAtPoint,
        summary.flock.breed,
      );
      ranges.push({ min: b.growth.minWeight, max: b.growth.maxWeight });
    }
    return ranges;
  }

  private benchmarkRangeOf(
    summary: FlockSummaryResult,
    kind: 'production' | 'feed' | 'mortality' | 'growth',
    scope: SignalScope,
  ): { min: number; max: number } {
    const b = this.benchmarks.getAgeAdjustedBenchmarks(
      summary.flock.type,
      scope.ageDays,
      summary.flock.breed,
    );
    switch (kind) {
      case 'production':
        return { min: b.production.minimum, max: b.production.peak };
      case 'feed':
        return { min: b.feed.min, max: b.feed.max };
      case 'mortality':
        return { min: 0, max: b.health.mortalityThreshold };
      case 'growth':
        return { min: b.growth.minWeight, max: b.growth.maxWeight };
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SIGNAL CONSTRUCTION
  // ═══════════════════════════════════════════════════════════════════════

  private makeSignal(input: SignalInput, now: Date): Signal {
    const baseline = this.computeBaseline(
      input.series,
      input.granularity,
      input.benchmarkRange,
    );

    // Deviation is only meaningful against the flock's OWN history.
    const flockBaseline =
      baseline.source === 'flock' && baseline.value != null
        ? baseline.value
        : null;
    const deviation =
      flockBaseline != null ? input.observed - flockBaseline : null;
    const deviationPct =
      deviation != null && flockBaseline !== 0 && flockBaseline != null
        ? deviation / flockBaseline
        : null;

    const windowDays =
      input.granularity === 'daily'
        ? Math.max(1, input.series.length)
        : input.granularity === 'period'
          ? TREND_WINDOW_DAYS
          : 1;

    return {
      metric: input.metric,
      category: input.category,
      scope: input.scope,
      window: { days: windowDays, latestDate: input.latestDataDate ?? now },
      baseline,
      observed: input.observed,
      previousObserved: input.previousObserved,
      deviation,
      deviationPct,
      trendDirection: this.classifyTrend(input.trendMagnitude),
      trendMagnitude: input.trendMagnitude,
      seriesGranularity: input.granularity,
      series: input.series,
      seriesDates: input.seriesDates,
      seriesRanges: input.seriesRanges ?? null,
      coverageDays: this.coverageDays(input.series, input.seriesDates),
      latestDataDate: input.latestDataDate,
      dataAgeDays: input.latestDataDate
        ? this.utcDayDiff(now, input.latestDataDate)
        : null,
      benchmarkRange: input.benchmarkRange,
      rangeStatus: this.rangeStatus(input.observed, input.benchmarkRange),
    };
  }

  /**
   * Flock baseline when the flock's own history is trustworthy, otherwise
   * the benchmark (weak), otherwise nothing.
   *
   * Trust means: enough observations, low variance — measured on the
   * history BEFORE the evaluation window. The window is held out so a
   * real shift neither dilutes the mean nor inflates the variance that
   * would disqualify the baseline at the moment it matters most.
   */
  private computeBaseline(
    series: number[],
    granularity: SeriesGranularity,
    benchmarkRange: { min: number; max: number } | null,
  ): SignalBaseline {
    if (granularity === 'daily') {
      const history = series.slice(
        0,
        Math.max(0, series.length - BASELINE_HOLDOUT_POINTS),
      );
      const flock = this.flockBaseline(history);
      if (flock) return flock;
    }

    if (benchmarkRange) {
      return {
        value: (benchmarkRange.min + benchmarkRange.max) / 2,
        source: 'benchmark',
        quality: 'weak',
        range: benchmarkRange,
        sampleSize: 0,
      };
    }

    return {
      value: null,
      source: 'none',
      quality: 'insufficient',
      range: null,
      sampleSize: 0,
    };
  }

  private flockBaseline(history: number[]): SignalBaseline | null {
    if (history.length < BASELINE_MIN_POINTS) return null;

    const mean = history.reduce((s, v) => s + v, 0) / history.length;
    if (mean === 0) return null;

    const variance =
      history.reduce((s, v) => s + (v - mean) ** 2, 0) / history.length;
    const cv = Math.sqrt(variance) / Math.abs(mean);
    if (cv > BASELINE_MAX_CV) return null;

    return {
      value: mean,
      source: 'flock',
      quality: history.length >= BASELINE_STRONG_POINTS ? 'strong' : 'moderate',
      range: { min: Math.min(...history), max: Math.max(...history) },
      sampleSize: history.length,
    };
  }

  private classifyTrend(percentChange: number | null): 'up' | 'down' | 'flat' {
    if (percentChange == null || Math.abs(percentChange) < FLAT_TREND_PERCENT) {
      return 'flat';
    }
    return percentChange > 0 ? 'up' : 'down';
  }

  private rangeStatus(
    observed: number,
    range: { min: number; max: number } | null,
  ): RangeStatus | null {
    if (!range) return null;
    if (observed > range.max) return 'above';
    if (observed < range.min) return 'below';
    return 'within';
  }

  private coverageDays(series: number[], dates: Date[] | null): number {
    if (!dates) return series.length;
    return new Set(dates.map((d) => Math.floor(d.getTime() / MS_PER_DAY))).size;
  }

  private dailyFields(trend: DailySeries | null) {
    if (!trend || trend.values.length === 0) {
      return {
        granularity: 'none' as SeriesGranularity,
        series: [] as number[],
        seriesDates: null as Date[] | null,
        trendMagnitude: null as number | null,
      };
    }
    return {
      granularity: 'daily' as SeriesGranularity,
      series: trend.values,
      seriesDates: trend.dates,
      trendMagnitude: this.percentChange(trend.values),
    };
  }

  private periodFields(trend: PeriodTrend | null) {
    return {
      granularity: (trend ? 'period' : 'none') as SeriesGranularity,
      series: [] as number[],
      seriesDates: null as Date[] | null,
      trendMagnitude: trend?.percentChange ?? null,
    };
  }

  /** Percent change (e.g. 5 = 5%). Null when it cannot be computed honestly. */
  private percentChange(series: number[]): number | null {
    if (series.length < 2) return null;
    const first = series[0];
    const last = series[series.length - 1];
    if (first === 0) return last === 0 ? 0 : null;
    return ((last - first) / first) * 100;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // TREND ADAPTERS
  // ═══════════════════════════════════════════════════════════════════════

  private async productionTrend(
    flockId: string,
    farmId: string,
  ): Promise<DailySeries | null> {
    const trend = await this.analytics.getEggProductionTrend(
      flockId,
      farmId,
      TREND_WINDOW_DAYS,
    );
    if (!trend.available) return null;
    return this.readDaily(trend.daily, 'productionRatePercent');
  }

  private async growthTrend(
    flockId: string,
    farmId: string,
  ): Promise<DailySeries | null> {
    const trend = await this.analytics.getGrowthTrend(
      flockId,
      farmId,
      TREND_WINDOW_DAYS,
    );
    if (!trend.available) return null;
    return this.readDaily(trend.daily, 'averageWeightKg');
  }

  private async mortalityTrend(
    flockId: string,
    farmId: string,
  ): Promise<PeriodTrend | null> {
    const trend = await this.analytics.getMortalityTrend(
      flockId,
      farmId,
      TREND_WINDOW_DAYS,
    );
    if (!trend.available) return null;
    return {
      previous: trend.previousMortalityPercent ?? null,
      current: trend.currentMortalityPercent ?? null,
      percentChange: trend.percentChange ?? null,
    };
  }

  private async feedTrend(
    flockId: string,
    farmId: string,
  ): Promise<PeriodTrend | null> {
    const trend = await this.analytics.getFeedTrend(
      flockId,
      farmId,
      TREND_WINDOW_DAYS,
    );
    if (!trend.available) return null;
    return {
      previous: trend.previousFeedPerBirdGrams ?? null,
      current: trend.currentFeedPerBirdGrams ?? null,
      percentChange: trend.percentChange ?? null,
    };
  }

  /** Never throw, never hide: a failing adapter is logged, then skipped. */
  private async safely<T>(
    label: string,
    flockId: string,
    fn: () => Promise<T | null>,
  ): Promise<T | null> {
    try {
      return await fn();
    } catch (err) {
      this.logger.warn(
        `${label} failed for flock ${flockId}; continuing without it: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      return null;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════════════════════════════

  private readDaily(daily: unknown, valueKey: string): DailySeries {
    const rows: unknown[] = Array.isArray(daily) ? daily : [];
    let values: number[] = [];
    let dates: Array<Date | null> = [];

    for (const row of rows) {
      if (typeof row !== 'object' || row === null) continue;
      const rec = row as Record<string, unknown>;
      const value = rec[valueKey];
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      values.push(value);
      dates.push(
        this.parseDate(rec['date'] ?? rec['recordDate'] ?? rec['day']),
      );
    }

    const allDated = dates.length > 0 && dates.every((d) => d !== null);
    if (!allDated) return { values, dates: null };

    const dated = dates as Date[];
    const order = values
      .map((_, i) => i)
      .sort((a, b) => dated[a].getTime() - dated[b].getTime());
    values = order.map((i) => values[i]);
    dates = order.map((i) => dated[i]);
    return { values, dates: dates as Date[] };
  }

  private parseDate(value: unknown): Date | null {
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
    }
    if (typeof value !== 'string' || !value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private latestOf(...dates: Array<Date | null>): Date | null {
    const present = dates.filter((d): d is Date => d !== null);
    if (!present.length) return null;
    return new Date(Math.max(...present.map((d) => d.getTime())));
  }

  /** Whole UTC days from `then` to `now`. */
  private utcDayDiff(now: Date, then: Date): number {
    return (
      Math.floor(now.getTime() / MS_PER_DAY) -
      Math.floor(then.getTime() / MS_PER_DAY)
    );
  }
}
