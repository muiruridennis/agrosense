// insight/rules/growth-off-curve.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity, RULE_ID } from '../insight.types';
import { Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import { humanMetric, isFresh, patternEvidence, round2 } from './rule-helpers';

/**
 * R9 — Growth off-curve.
 *
 * Fires when the flock's average weight is below the expected band for
 * its age at BOTH of the last two weighings. One light weighing is often
 * just a small or unlucky sample; two in a row is a flock that is behind.
 *
 * Each weighing is judged against the band that applied ON THAT DAY
 * (`signal.seriesRanges`), because the band rises with age. Comparing an
 * older weight to today's band would flag every healthy, growing bird.
 *
 * If the band at each weighing is unknown (no dates, or no applicable
 * benchmark) the rule stays silent rather than guess.
 *
 * Weighings are infrequent, so the latest one may be a week old.
 */

/** Weights are recorded about weekly, so allow a longer freshness window. */
const MAX_WEIGH_IN_AGE_DAYS = 10;
/** Latest weighing must be at least this far below the band's minimum. */
const MIN_SHORTFALL = 0.05;
const HIGH_SHORTFALL = 0.15;

@Injectable()
export class GrowthOffCurveRule implements InsightRule {
  readonly id = RULE_ID.GROWTH_OFF_CURVE;

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      if (signal.metric !== 'average_weight') continue;
      if (signal.seriesGranularity !== 'daily') continue;

      const ranges = signal.seriesRanges;
      const n = signal.series.length;
      if (!ranges || ranges.length !== n || n < 2) continue;
      if (!isFresh(signal, MAX_WEIGH_IN_AGE_DAYS)) continue;

      const latest = this.shortfall(signal.series[n - 1], ranges[n - 1]);
      const previous = this.shortfall(signal.series[n - 2], ranges[n - 2]);

      if (latest < MIN_SHORTFALL || previous <= 0) continue;

      outputs.push(this.buildOutput(signal, latest, previous));
    }

    return outputs;
  }

  /** Fraction below the band's minimum; 0 when inside or above. */
  private shortfall(value: number, range: { min: number; max: number }): number {
    return range.min > 0 && value < range.min ? (range.min - value) / range.min : 0;
  }

  private buildOutput(
    signal: Signal,
    latestShortfall: number,
    previousShortfall: number,
  ): RuleOutput {
    const n = signal.series.length;
    const ranges = signal.seriesRanges!;
    const latest = signal.series[n - 1];
    const previous = signal.series[n - 2];
    const latestMin = ranges[n - 1].min;
    const previousMin = ranges[n - 2].min;
    const name = humanMetric(signal.metric);

    const dates = signal.seriesDates;
    const when = (i: number): string =>
      dates && dates[i] ? ` on ${dates[i].toISOString().slice(0, 10)}` : '';

    return {
      ruleId: this.id,
      kind: 'pattern',
      direction: 'down',
      category: signal.category,
      severity:
        latestShortfall >= HIGH_SHORTFALL
          ? InsightSeverity.HIGH
          : InsightSeverity.MEDIUM,
      title: `Flock is behind the expected growth curve`,
      description: `${name} was below the expected minimum at the last two weighings: ${previous} kg${when(n - 2)} (minimum for its age then: ${round2(previousMin)} kg) and ${latest} kg${when(n - 1)} (minimum: ${round2(latestMin)} kg). The latest is ${(latestShortfall * 100).toFixed(1)}% under.`,
      interpretation:
        'Two weighings in a row below the age curve make a sampling error unlikely. The flock is behind where it should be for its age.',
      suggestedFocus:
        'Weigh a fresh sample, then review feed intake, water and flock health against the growth curve.',
      primary: signal,
      secondary: [],
      evidenceStrength: patternEvidence(signal),
      data: {
        metric: signal.metric,
        observed: latest,
        previous,
        lowerBound: round2(latestMin),
        previousLowerBound: round2(previousMin),
        shortfallPct: -latestShortfall,
        previousShortfallPct: -previousShortfall,
        weighIns: 2,
      },
      priority: 55,
    };
  }
}