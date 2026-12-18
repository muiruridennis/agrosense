// insight/rules/still-outside-range.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity, RULE_ID } from '../insight.types';
import { Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import {
  humanMetric,
  isFresh,
  lastPointsConsecutive,
  patternEvidence,
} from './rule-helpers';
import { ADULT_AGE_DAYS } from '../insight.constants';

/**
 * R7 — Still outside range.
 *
 * R2 fires the day a metric crosses its benchmark limit. After that day
 * it goes quiet, and R3 can only take over when the flock has its own
 * baseline. For a flock without one, a metric could sit past its limit
 * for weeks in silence. This rule closes that gap.
 *
 *  - mortality:  above its threshold in BOTH the previous and the current
 *                period (needs only the two period values the analytics
 *                service already provides);
 *  - production: below the minimum on each of the last K consecutive
 *                days (adult flocks only; the band moves during ramp-up).
 *
 * It ranks BELOW R2 and R3 on purpose: it is the fallback for when
 * neither can speak, not a competitor to them.
 */

const MIN_CONSECUTIVE_DAYS = 3;
const MAX_DATA_AGE_DAYS = 2;

@Injectable()
export class StillOutsideRangeRule implements InsightRule {
  readonly id = RULE_ID.STILL_OUTSIDE_RANGE;

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      if (signal.metric === 'mortality_rate' && this.mortalityPersists(signal)) {
        outputs.push(this.mortalityOutput(signal));
      } else if (
        signal.metric === 'production_rate' &&
        this.productionPersists(signal)
      ) {
        outputs.push(this.productionOutput(signal));
      }
    }

    return outputs;
  }

  private mortalityPersists(signal: Signal): boolean {
    const range = signal.benchmarkRange;
    if (!range || range.max <= 0) return false;
    if (signal.observed == null || signal.previousObserved == null) return false;
    if (!isFresh(signal, MAX_DATA_AGE_DAYS)) return false;

    return signal.previousObserved > range.max && signal.observed > range.max;
  }

  private productionPersists(signal: Signal): boolean {
    const range = signal.benchmarkRange;
    if (!range || signal.seriesGranularity !== 'daily') return false;
    if (signal.scope.ageDays < ADULT_AGE_DAYS) return false;
    if (signal.series.length < MIN_CONSECUTIVE_DAYS) return false;
    if (!isFresh(signal, MAX_DATA_AGE_DAYS)) return false;
    if (!lastPointsConsecutive(signal, MIN_CONSECUTIVE_DAYS)) return false;

    return signal.series
      .slice(-MIN_CONSECUTIVE_DAYS)
      .every((value) => value < range.min);
  }

  private mortalityOutput(signal: Signal): RuleOutput {
    const max = signal.benchmarkRange!.max;
    const who = signal.scope.flockName ?? 'Flock';

    return {
      ruleId: this.id,
      kind: 'pattern',
      direction: 'up',
      category: signal.category,
      severity: InsightSeverity.HIGH,
      title: `${who} mortality is still above the threshold`,
      description: `Mortality has been above the ${max}% threshold in both of the last two periods (${signal.previousObserved}%, then ${signal.observed}%). It has not come back inside range.`,
      interpretation:
        'Staying above the limit means the cause has not gone away. It is no longer a single bad reading.',
      suggestedFocus:
        'Inspect the flock for symptoms and review the mortality records since it first crossed the threshold.',
      primary: signal,
      secondary: [],
      evidenceStrength: patternEvidence(signal),
      data: {
        metric: signal.metric,
        observed: signal.observed,
        previous: signal.previousObserved,
        threshold: max,
        breach: 'above',
        basis: 'benchmark',
      },
      priority: 45,
    };
  }

  private productionOutput(signal: Signal): RuleOutput {
    const min = signal.benchmarkRange!.min;
    const name = humanMetric(signal.metric);

    return {
      ruleId: this.id,
      kind: 'pattern',
      direction: 'down',
      category: signal.category,
      severity: InsightSeverity.MEDIUM,
      title: `${name} has stayed below the minimum`,
      description: `${name} has been below the expected minimum of ${min}% on each of the last ${MIN_CONSECUTIVE_DAYS} days (latest ${signal.observed}%).`,
      interpretation:
        'Several days below the expected floor points to a persistent cause, not a one-day dip.',
      suggestedFocus:
        'Review lighting, feed, water and flock health; check the records for the day it first dropped.',
      primary: signal,
      secondary: [],
      evidenceStrength: patternEvidence(signal),
      data: {
        metric: signal.metric,
        observed: signal.observed,
        previous: signal.previousObserved,
        threshold: min,
        breach: 'below',
        basis: 'benchmark',
        consecutiveDays: MIN_CONSECUTIVE_DAYS,
      },
      priority: 45,
    };
  }
}