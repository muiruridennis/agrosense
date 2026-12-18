// insight/rules/zero-anomaly.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity } from '../insight.types';
import { MetricName, Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import { humanMetric } from './rule-helpers';
import { ADULT_AGE_DAYS } from '../insight.constants';

/**
 * R1 — Zero anomaly.
 *
 * A metric that should never be zero is zero. Fires on a single recent
 * reading; no baseline required. Reports EVERY zero it finds, so a
 * low-severity zero can never shadow a critical one.
 *
 * Only metrics the extractor actually produces are listed. Add
 * water_per_bird (CRITICAL) here when a water signal exists.
 */

/** A zero older than this is history, not news. */
const MAX_DATA_AGE_DAYS = 1;

const ZERO_SEVERITY: Partial<Record<MetricName, InsightSeverity>> = {
  feed_per_bird: InsightSeverity.CRITICAL,
  production_rate: InsightSeverity.LOW,
  average_weight: InsightSeverity.LOW,
};

@Injectable()
export class ZeroAnomalyRule implements InsightRule {
  readonly id = 'R1-zero-anomaly';

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      const severity = ZERO_SEVERITY[signal.metric];
      if (!severity) continue;
      if (signal.observed !== 0) continue;
      if (signal.dataAgeDays != null && signal.dataAgeDays > MAX_DATA_AGE_DAYS) {
        continue;
      }
      // Zero eggs from a pullet that has not started laying is normal.
      if (
        signal.metric === 'production_rate' &&
        signal.scope.ageDays < ADULT_AGE_DAYS
      ) {
        continue;
      }
      outputs.push(this.buildOutput(signal, severity));
    }

    return outputs;
  }

  private buildOutput(signal: Signal, severity: InsightSeverity): RuleOutput {
    const isFeed = signal.metric === 'feed_per_bird';
    const who = signal.scope.flockName ?? 'The flock';

    const description = isFeed
      ? `${who} recorded zero feed consumption. This is not a normal value — it usually means feeders were empty or a feed delivery did not arrive.`
      : `${who} recorded zero ${humanMetric(signal.metric)}. Verify the record was entered correctly before treating this as a real drop.`;

    return {
      ruleId: this.id,
      kind: 'reading',
      category: signal.category,
      severity,
      title: `${humanMetric(signal.metric)} recorded as zero`,
      description,
      interpretation: isFeed
        ? 'Birds that have eaten nothing for a full day are typically in distress or without access.'
        : 'Zero readings are more often a data-entry issue than an actual operational zero.',
      suggestedFocus: isFeed
        ? 'Inspect the feeders in this house immediately.'
        : "Open today's record and verify the value.",
      primary: signal,
      secondary: [],
      evidenceStrength: 'strong',
      data: {
        metric: signal.metric,
        observed: 0,
        recordAgeDays: signal.dataAgeDays,
      },
      priority: 100,
    };
  }
}