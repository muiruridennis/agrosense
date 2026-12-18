// insight/rules/rate-of-change.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity } from '../insight.types';
import { MetricName, Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import {
  dayGaps,
  humanMetric,
  isFresh,
  patternEvidence,
} from './rule-helpers';

/**
 * R5 — Rate-of-change exceedance.
 *
 * Fires when the SPEED of change is alarming, independent of the value:
 * the last few intervals must all move in the SAME direction (so noise
 * can't fire it) at an average per-day rate above the metric's limit,
 * and the total move must exceed a minimum absolute size (so tiny
 * numbers can't fire it).
 *
 * Distinct from R3: R3 is a persistent LEVEL, R5 is a VELOCITY.
 *
 * Only concerning directions fire. Rising weight or rising production is
 * expected growth, not an alert. Requires a daily series, so metrics with
 * only period aggregates (feed, mortality today) are skipped.
 *
 * Thresholds are starting points and need review by someone who knows
 * the flocks.
 */

const RECENT_INTERVALS = 3;
/** The recent intervals must span no more than this many calendar days. */
const MAX_SPAN_DAYS = 6;
const MAX_DATA_AGE_DAYS = 2;

type Direction = 'up' | 'down';

interface RateRule {
  metric: MetricName;
  /** Maximum average change per day (fraction) before firing. */
  maxPerDay: number;
  /** Minimum total absolute change (metric units) over the window. */
  minAbsChange: number;
  directions: Direction[];
}

const RATE_RULES: RateRule[] = [
  { metric: 'mortality_rate', maxPerDay: 0.15, minAbsChange: 0.1, directions: ['up'] },
  { metric: 'production_rate', maxPerDay: 0.05, minAbsChange: 2, directions: ['down'] },
  { metric: 'feed_per_bird', maxPerDay: 0.08, minAbsChange: 3, directions: ['up', 'down'] },
  { metric: 'average_weight', maxPerDay: 0.05, minAbsChange: 0.03, directions: ['down'] },
];

interface Measurement {
  direction: Direction;
  ratePerDay: number;
  firstValue: number;
  lastValue: number;
  spanDays: number;
}

@Injectable()
export class RateOfChangeRule implements InsightRule {
  readonly id = 'R5-rate-of-change';

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      const cfg = RATE_RULES.find((r) => r.metric === signal.metric);
      if (!cfg) continue;
      if (signal.seriesGranularity !== 'daily') continue;
      if (signal.series.length < RECENT_INTERVALS + 1) continue;
      if (!isFresh(signal, MAX_DATA_AGE_DAYS)) continue;

      const m = this.measure(signal, cfg);
      if (!m) continue;
      outputs.push(this.buildOutput(signal, m));
    }

    return outputs;
  }

  private measure(signal: Signal, cfg: RateRule): Measurement | null {
    const recent = signal.series.slice(-(RECENT_INTERVALS + 1));
    const gaps = dayGaps(signal).slice(-RECENT_INTERVALS);

    const rates: number[] = [];
    for (let i = 0; i < RECENT_INTERVALS; i++) {
      const prev = recent[i];
      if (prev <= 0) return null;
      rates.push((recent[i + 1] - prev) / prev / gaps[i]);
    }

    const allUp = rates.every((r) => r > 0);
    const allDown = rates.every((r) => r < 0);
    if (!allUp && !allDown) return null;

    const direction: Direction = allUp ? 'up' : 'down';
    if (!cfg.directions.includes(direction)) return null;

    const spanDays = gaps.reduce((s, g) => s + g, 0);
    if (spanDays > MAX_SPAN_DAYS) return null;

    const ratePerDay = rates.reduce((s, r) => s + r, 0) / rates.length;
    if (Math.abs(ratePerDay) < cfg.maxPerDay) return null;

    const firstValue = recent[0];
    const lastValue = recent[recent.length - 1];
    if (Math.abs(lastValue - firstValue) < cfg.minAbsChange) return null;

    return { direction, ratePerDay, firstValue, lastValue, spanDays };
  }

  private buildOutput(signal: Signal, m: Measurement): RuleOutput {
    const name = humanMetric(signal.metric);
    const direction = m.direction === 'up' ? 'rising' : 'falling';

    return {
      ruleId: this.id,
      kind: 'pattern',
      category: signal.category,
      severity:
        signal.metric === 'mortality_rate' && m.direction === 'up'
          ? InsightSeverity.HIGH
          : InsightSeverity.MEDIUM,
      title: `${name} is ${direction} sharply`,
      description: `${name} moved from ${m.firstValue} to ${m.lastValue} over ${m.spanDays} days, changing every day in the same direction — an average of ${(Math.abs(m.ratePerDay) * 100).toFixed(1)}% per day.`,
      interpretation:
        'The rate of change is unusual for this metric, independent of the absolute value.',
      suggestedFocus: this.focusFor(signal.metric),
      primary: signal,
      secondary: [],
      evidenceStrength: patternEvidence(signal),
      data: {
        metric: signal.metric,
        firstValue: m.firstValue,
        lastValue: m.lastValue,
        ratePerDay: m.ratePerDay,
        windowDays: m.spanDays,
      },
      priority: 60,
    };
  }

  private focusFor(metric: MetricName): string {
    switch (metric) {
      case 'mortality_rate':
        return 'Inspect the flock immediately and review the last 3 days of records.';
      case 'production_rate':
        return 'Check lighting, feed, and water supply.';
      case 'feed_per_bird':
        return "Compare today's intake against the flock's recent average.";
      case 'average_weight':
        return 'Verify the weighing was accurate, then review the growth curve.';
      default:
        return "Open the flock's records to review the last few days.";
    }
  }
}