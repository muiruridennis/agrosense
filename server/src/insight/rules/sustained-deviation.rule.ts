// insight/rules/sustained-deviation.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity, RULE_ID } from '../insight.types';
import { MetricName, Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import {
  isFresh,
  lastPointsConsecutive,
  toEvidence,
} from './rule-helpers';

/**
 * R3 — Sustained deviation.
 *
 * Detects a concerning change from a flock's own baseline when the
 * same direction of deviation persists across the last K consecutive
 * recorded days.
 *
 * This rule identifies a pattern, not its cause.
 *
 * Requirements:
 * - A flock-specific baseline; benchmark-only baselines do not qualify.
 * - A daily time series.
 * - At least K consecutive recorded days deviating by the threshold.
 * - Fresh data.
 *
 * Only concerning directions generate insights.
 */

const K_DAYS = 3;
const DEVIATION_THRESHOLD = 0.1; // 10% relative deviation
const MAX_DATA_AGE_DAYS = 2;

type Direction = 'up' | 'down';

const CONCERNING: Partial<Record<MetricName, Direction[]>> = {
  feed_per_bird: ['down', 'up'],
  production_rate: ['down'],
  mortality_rate: ['up'],
  average_weight: ['down'],
};

/**
 * Use farmer-friendly names rather than exposing internal metric IDs.
 */
const METRIC_LABELS: Partial<Record<MetricName, string>> = {
  feed_per_bird: 'feed intake per bird',
  production_rate: 'egg production',
  mortality_rate: 'mortality rate',
  average_weight: 'average bird weight',
};

@Injectable()
export class SustainedDeviationRule implements InsightRule {
  readonly id = RULE_ID.SUSTAINED_DEVIATION;

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      const concerning = CONCERNING[signal.metric];

      if (!concerning) continue;
      if (signal.seriesGranularity !== 'daily') continue;
      if (signal.baseline.source !== 'flock') continue;

      const baseline = signal.baseline.value;

      if (baseline == null || baseline === 0) continue;
      if (signal.series.length < K_DAYS) continue;
      if (!isFresh(signal, MAX_DATA_AGE_DAYS)) continue;
      if (!lastPointsConsecutive(signal, K_DAYS)) continue;

      const direction = this.sustainedDirection(signal);

      if (!direction || !concerning.includes(direction)) continue;

      outputs.push(this.buildOutput(signal, direction));
    }

    return outputs;
  }

  /**
   * Returns a direction only when every one of the last K recorded
   * values deviates from the baseline by at least the threshold,
   * in the same direction.
   */
  private sustainedDirection(signal: Signal): Direction | null {
    const baseline = signal.baseline.value!;

    let direction: Direction | null = null;

    for (const value of signal.series.slice(-K_DAYS)) {
      const deviation = (value - baseline) / baseline;

      if (Math.abs(deviation) < DEVIATION_THRESHOLD) {
        return null;
      }

      const currentDirection: Direction =
        deviation > 0 ? 'up' : 'down';

      if (direction === null) {
        direction = currentDirection;
      } else if (direction !== currentDirection) {
        return null;
      }
    }

    return direction;
  }

  private buildOutput(
    signal: Signal,
    direction: Direction,
  ): RuleOutput {
    const baseline = signal.baseline.value!;
    const latestValue = signal.series[signal.series.length - 1];
    const deviation = (latestValue - baseline) / baseline;
    const deviationPercent = Math.abs(deviation) * 100;

    const metricLabel = this.labelOf(signal.metric);
    const comparison = direction === 'down' ? 'below' : 'above';

    const severity =
      (signal.metric === 'feed_per_bird' && direction === 'down') ||
      (signal.metric === 'mortality_rate' && direction === 'up')
        ? InsightSeverity.HIGH
        : InsightSeverity.MEDIUM;

    return {
      ruleId: this.id,
      kind: 'pattern',
      direction,
      category: signal.category,
      severity,

      title: this.titleFor(signal.metric, direction),

      description:
        `Over the last ${K_DAYS} consecutive recorded days, ` +
        `${metricLabel} has remained ${comparison} this flock's usual ` +
        `level. The latest reading is ${deviationPercent.toFixed(1)}% ` +
        `${comparison} its baseline, calculated from ` +
        `${signal.baseline.sampleSize} earlier days.`,

      interpretation: this.interpretationFor(
        signal.metric,
        direction,
      ),

      suggestedFocus: this.focusFor(signal.metric, direction),

      primary: signal,
      secondary: [],

      evidenceStrength: toEvidence(signal.baseline.quality),

      data: {
        metric: signal.metric,
        baseline,
        current: latestValue,
        deviationPct: deviation,
        consecutiveDays: K_DAYS,
        baselineSource: 'flock',
        baselineSampleSize: signal.baseline.sampleSize,
      },

      priority: 50,
    };
  }

  private titleFor(
    metric: MetricName,
    direction: Direction,
  ): string {
    switch (metric) {
      case 'feed_per_bird':
        return direction === 'down'
          ? 'Feed intake per bird has been lower for 3 days'
          : 'Feed intake per bird has been higher for 3 days';

      case 'production_rate':
        return 'Egg production has been lower for 3 days';

      case 'mortality_rate':
        return 'Mortality rate has been higher for 3 days';

      case 'average_weight':
        return 'Average bird weight has been lower for 3 days';

      default:
        return 'A flock metric has changed for 3 days';
    }
  }

  private interpretationFor(
    metric: MetricName,
    direction: Direction,
  ): string {
    if (metric === 'feed_per_bird' && direction === 'down') {
      return (
        'Feed intake has stayed below this flock’s usual level for ' +
        'several days. Check whether feed access, water availability, ' +
        'recording accuracy, or changes in flock behaviour could ' +
        'help explain the difference.'
      );
    }

    if (metric === 'feed_per_bird' && direction === 'up') {
      return (
        'Feed intake has stayed above this flock’s usual level for ' +
        'several days. Review feed records, recent management changes, ' +
        'and whether the increase matches the flock’s needs.'
      );
    }

    if (metric === 'production_rate' && direction === 'down') {
      return (
        'Egg production has remained below this flock’s usual level. ' +
        'Review recent egg collection records, feed and water supply, ' +
        'lighting, and other management changes before drawing ' +
        'conclusions about the cause.'
      );
    }

    if (metric === 'mortality_rate' && direction === 'up') {
      return (
        'Recorded mortality has remained above this flock’s usual ' +
        'level. Verify the daily records and promptly assess the ' +
        'flock for signs of illness or other concerns. The pattern ' +
        'alone does not identify the cause.'
      );
    }

    if (metric === 'average_weight' && direction === 'down') {
      return (
        'Average bird weight has stayed below this flock’s usual ' +
        'level. Confirm the weighing records and compare a fresh ' +
        'sample with the appropriate breed and age expectations.'
      );
    }

    return (
      'This metric has remained away from the flock’s usual level ' +
      'for several consecutive recorded days. Review the recent ' +
      'records and farm conditions to understand what may have changed.'
    );
  }

  private focusFor(
    metric: MetricName,
    direction: Direction,
  ): string {
    switch (metric) {
      case 'feed_per_bird':
        return direction === 'down'
          ? 'Check feed availability, feeder access, water supply, and flock appetite. Confirm that the latest feed records are accurate.'
          : 'Verify feed quantities and recording accuracy, then review recent changes in feeding and flock management.';

      case 'production_rate':
        return (
          'Verify egg collection records and review feed, water, ' +
          'lighting, and recent flock management changes.'
        );

      case 'mortality_rate':
        return (
          'Verify mortality records and assess the flock promptly. ' +
          'Follow your farm health protocol and seek veterinary ' +
          'advice if mortality remains elevated or birds show signs of illness.'
        );

      case 'average_weight':
        return (
          'Weigh a fresh, representative sample and compare the ' +
          'results with the appropriate breed and age growth targets.'
        );

      default:
        return "Review this flock's recent records and investigate what may have changed.";
    }
  }

  private labelOf(metric: MetricName): string {
    return METRIC_LABELS[metric] ?? 'this metric';
  }
}
