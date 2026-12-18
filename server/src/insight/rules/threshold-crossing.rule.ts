// insight/rules/threshold-crossing.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity } from '../insight.types';
import { MetricName, Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import { isFresh, patternEvidence } from './rule-helpers';
import { ADULT_AGE_DAYS } from '../insight.constants';

/**
 * R2 — Threshold crossing.
 *
 * Detects when a metric moves from within its benchmark range
 * to the concerning side of that range.
 *
 * This rule identifies a new threshold breach. It does not diagnose
 * the cause or repeat the same alert while the metric remains outside
 * the range. Sustained deviations are handled by R3.
 *
 * Requirements:
 * - A benchmark range must exist.
 * - Both previous and current readings must be available.
 * - The previous reading must be within the benchmark range.
 * - The current reading must cross the concerning boundary.
 * - The data must be fresh.
 *
 * Only concerning directions are monitored:
 * - Mortality above its maximum.
 * - Egg production below its minimum.
 *
 * Production thresholds are only evaluated for adult flocks because
 * expected production ranges can change during the ramp-up period.
 */

const MAX_DATA_AGE_DAYS = 1;

interface Watch {
  metric: MetricName;
  breach: 'above' | 'below';
}

const WATCHED: Watch[] = [
  { metric: 'mortality_rate', breach: 'above' },
  { metric: 'production_rate', breach: 'below' },
];

@Injectable()
export class ThresholdCrossingRule implements InsightRule {
  readonly id = 'R2-threshold-crossing';

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      const watch = WATCHED.find(
        (item) => item.metric === signal.metric,
      );

      if (!watch) continue;
      if (!this.isFreshCrossing(signal, watch)) continue;

      outputs.push(this.buildOutput(signal, watch));
    }

    return outputs;
  }

  /**
   * A fresh crossing occurs when the previous reading was inside
   * the benchmark range and the latest reading is beyond the
   * concerning boundary.
   */
  private isFreshCrossing(
    signal: Signal,
    watch: Watch,
  ): boolean {
    const range = signal.benchmarkRange;

    if (
      !range ||
      signal.observed == null ||
      signal.previousObserved == null
    ) {
      return false;
    }

    if (!isFresh(signal, MAX_DATA_AGE_DAYS)) {
      return false;
    }

    // Do not evaluate age-adjusted production bands during ramp-up.
    if (
      signal.metric === 'production_rate' &&
      signal.scope.ageDays < ADULT_AGE_DAYS
    ) {
      return false;
    }

    const previous = signal.previousObserved;
    const current = signal.observed;

    const previousWasWithinRange =
      previous >= range.min && previous <= range.max;

    if (!previousWasWithinRange) {
      return false;
    }

    return watch.breach === 'above'
      ? current > range.max
      : current < range.min;
  }

  private buildOutput(
    signal: Signal,
    watch: Watch,
  ): RuleOutput {
    const range = signal.benchmarkRange!;
    const threshold =
      watch.breach === 'above' ? range.max : range.min;

    const isMortality = signal.metric === 'mortality_rate';

    const title = this.titleFor(signal.metric);

    const description = this.descriptionFor(
      signal,
      threshold,
      watch.breach,
    );

    return {
      ruleId: this.id,
      kind: 'pattern',
      category: signal.category,

      severity: isMortality
        ? InsightSeverity.HIGH
        : InsightSeverity.MEDIUM,

      direction: watch.breach === 'above' ? 'up' : 'down',

      title,
      description,

      interpretation: this.interpretationFor(signal.metric),

      suggestedFocus: this.focusFor(signal.metric),

      primary: signal,
      secondary: [],

      evidenceStrength: patternEvidence(signal),

      data: {
        metric: signal.metric,
        observed: signal.observed,
        previous: signal.previousObserved,
        threshold,
        breach: watch.breach,
        windowDays: signal.window.days,
      },

      priority: 70,
    };
  }

  private titleFor(metric: MetricName): string {
    switch (metric) {
      case 'mortality_rate':
        return 'Mortality rate is above the expected limit';

      case 'production_rate':
        return 'Egg production is below the expected minimum';

      default:
        return 'A flock metric is outside its expected range';
    }
  }

  private descriptionFor(
    signal: Signal,
    threshold: number,
    breach: 'above' | 'below',
  ): string {
    const current = this.formatValue(signal.observed!);
    const previous = this.formatValue(signal.previousObserved!);
    const limit = this.formatValue(threshold);

    if (signal.metric === 'mortality_rate') {
      return (
        `The latest recorded mortality rate is ${current}, ` +
        `above the expected maximum of ${limit}. ` +
        `The previous reading was ${previous}, within the expected range.`
      );
    }

    if (signal.metric === 'production_rate') {
      return (
        `The latest recorded egg production rate is ${current}, ` +
        `below the expected minimum of ${limit}. ` +
        `The previous reading was ${previous}, within the expected range.`
      );
    }

    const comparison =
      breach === 'above' ? 'above' : 'below';

    return (
      `The latest reading is ${current}, ${comparison} the expected ` +
      `limit of ${limit}. The previous reading was ${previous}.`
    );
  }

  private interpretationFor(metric: MetricName): string {
    if (metric === 'mortality_rate') {
      return (
        'The mortality rate has moved beyond the expected range. ' +
        'Confirm the recorded figures and assess the flock promptly ' +
        'to determine whether further action is needed.'
      );
    }

    if (metric === 'production_rate') {
      return (
        'Egg production has fallen below the expected minimum. ' +
        'This may reflect a change in flock performance, a recording ' +
        'issue, or a change in farm conditions. The reading alone ' +
        'does not establish the cause.'
      );
    }

    return (
      'A recorded value has moved outside its expected range. ' +
      'Check the latest record and review relevant farm conditions.'
    );
  }

  private focusFor(metric: MetricName): string {
    switch (metric) {
      case 'mortality_rate':
        return (
          'Verify the mortality record and assess the flock for ' +
          'signs of illness or other concerns. Follow your farm ' +
          'health protocol and seek veterinary advice if needed.'
        );

      case 'production_rate':
        return (
          'Verify egg collection figures, then review feed and water ' +
          'supply, lighting, and recent management changes.'
        );

      default:
        return "Review this flock's latest record and investigate the change.";
    }
  }

  /**
   * Current metrics are expected to use the same units as their
   * corresponding benchmark thresholds.
   *
   * Both mortality and production rates are displayed as percentages.
   */
  private formatValue(value: number): string {
    return `${value}%`;
  }
}
