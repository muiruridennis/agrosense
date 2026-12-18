// insight/rules/repeated-values.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity, RULE_ID } from '../insight.types';
import { MetricName, Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import {
  humanMetric,
  isFresh,
  lastPointsConsecutive,
} from './rule-helpers';

/**
 * R10 — Repeated values.
 *
 * The exact same figure recorded on N consecutive days. Real flocks
 * wobble from day to day, so an identical production rate five days in a
 * row almost always means a value was copied forward instead of
 * measured. That quietly poisons every baseline built from the series.
 *
 * It is about the RECORDS, not the flock, so it is standalone and never
 * competes with insights about the flock. Severity stays LOW: it is a
 * nudge to check, not an alarm.
 *
 * Zero is excluded: a repeated zero is the zero-anomaly rule's business.
 * Only metrics recorded every day are watched; weights are weekly.
 */

const WATCHED: MetricName[] = ['production_rate', 'feed_per_bird'];
const CONSECUTIVE_DAYS = 5;
const MAX_DATA_AGE_DAYS = 2;
const EPSILON = 1e-9;

@Injectable()
export class RepeatedValuesRule implements InsightRule {
  readonly id = RULE_ID.REPEATED_VALUES;

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      if (!WATCHED.includes(signal.metric)) continue;
      if (signal.seriesGranularity !== 'daily') continue;
      if (signal.series.length < CONSECUTIVE_DAYS) continue;
      if (!isFresh(signal, MAX_DATA_AGE_DAYS)) continue;
      if (!lastPointsConsecutive(signal, CONSECUTIVE_DAYS)) continue;

      const recent = signal.series.slice(-CONSECUTIVE_DAYS);
      const value = recent[0];
      if (value === 0) continue;
      if (!recent.every((v) => Math.abs(v - value) < EPSILON)) continue;

      outputs.push(this.buildOutput(signal, value));
    }

    return outputs;
  }

  private buildOutput(signal: Signal, value: number): RuleOutput {
    const name = humanMetric(signal.metric);

    return {
      ruleId: this.id,
      kind: 'quality',
      standalone: true,
      category: signal.category,
      severity: InsightSeverity.LOW,
      title: `${name} recorded as ${value} for ${CONSECUTIVE_DAYS} days in a row`,
      description: `${name} is exactly ${value} on each of the last ${CONSECUTIVE_DAYS} recorded days. Real values normally vary a little from day to day, so these may have been copied forward rather than measured.`,
      interpretation:
        'Repeated identical values can hide real changes and distort the flock’s baseline, which weakens every other insight.',
      suggestedFocus:
        'Check the last few records against the actual counts and correct any that were copied.',
      primary: signal,
      secondary: [],
      evidenceStrength: 'moderate',
      data: {
        metric: signal.metric,
        repeatedValue: value,
        consecutiveDays: CONSECUTIVE_DAYS,
      },
      priority: 30,
    };
  }
}