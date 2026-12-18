// insight/rules/correlated-deviation.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity } from '../insight.types';
import { Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import { COUPLED_PAIRS, CoupledPair } from './coupled-metrics';
import {
  DirectionalDeviation,
  Evidence,
  directionalDeviation,
  humanMetric,
  isFresh,
  round2,
  signedMagnitude,
  toEvidence,
} from './rule-helpers';

/**
 * R4 — Correlated deviation.
 *
 * Two metrics that co-move when something is wrong are both deviating in
 * the expected directions in the same window. Each is weak alone;
 * together they tell a story.
 *
 * A "deviation" is either:
 *  - from the flock's own baseline (strong reference), or
 *  - OUTSIDE the benchmark range (weaker reference). Being inside the
 *    range is never a deviation, even if it is off the midpoint.
 *
 * Severity is HIGH only when BOTH sides are measured against the flock's
 * own baseline; any benchmark-based side caps it at MEDIUM with 'weak'
 * evidence.
 *
 * Returns at most ONE insight: the strongest matching pair. One event
 * should read as one story, not three overlapping alerts.
 */

const MAX_DATA_AGE_DAYS = 2;

interface Match {
  pair: CoupledPair;
  primary: Signal;
  secondary: Signal;
  pDev: DirectionalDeviation;
  sDev: DirectionalDeviation;
  score: number;
}

@Injectable()
export class CorrelatedDeviationRule implements InsightRule {
  readonly id = 'R4-correlated-deviation';

  evaluate(bag: SignalBag): RuleOutput[] {
    const matches: Match[] = [];

    for (const pair of COUPLED_PAIRS) {
      const primary = bag.signals.find((s) => s.metric === pair.primary);
      const secondary = bag.signals.find((s) => s.metric === pair.secondary);
      if (!primary || !secondary) continue;
      if (!isFresh(primary, MAX_DATA_AGE_DAYS)) continue;
      if (!isFresh(secondary, MAX_DATA_AGE_DAYS)) continue;
      // A zero reading is R1's business (usually a missing record, not a
      // real co-movement); don't build a "story" on top of it.
      if (primary.observed === 0 || secondary.observed === 0) continue;

      const pDev = directionalDeviation(primary);
      const sDev = directionalDeviation(secondary);
      if (!pDev || !sDev) continue;

      if (
        pDev.direction !== pair.primaryDirection ||
        pDev.magnitude < pair.minDeviationPct
      ) {
        continue;
      }
      if (
        sDev.direction !== pair.secondaryDirection ||
        sDev.magnitude < pair.minDeviationPct
      ) {
        continue;
      }

      const bothFlock = pDev.basis === 'flock' && sDev.basis === 'flock';
      matches.push({
        pair,
        primary,
        secondary,
        pDev,
        sDev,
        score: pDev.magnitude + sDev.magnitude + (bothFlock ? 10 : 0),
      });
    }

    if (!matches.length) return [];
    matches.sort((a, b) => b.score - a.score);
    return [this.buildOutput(matches[0])];
  }

  private buildOutput(m: Match): RuleOutput {
    const { pair, primary, secondary, pDev, sDev } = m;
    const bothFlock = pDev.basis === 'flock' && sDev.basis === 'flock';

    const evidence: Evidence = bothFlock
      ? toEvidence(
          primary.baseline.quality === 'strong' &&
            secondary.baseline.quality === 'strong'
            ? 'strong'
            : 'moderate',
        )
      : 'weak';

    return {
      ruleId: this.id,
      kind: 'pattern',
      category: primary.category,
      severity: bothFlock ? InsightSeverity.HIGH : InsightSeverity.MEDIUM,
      title: `${humanMetric(primary.metric)} is ${this.word(pDev)} while ${humanMetric(secondary.metric)} is ${this.word(sDev)}`,
      description: `${this.phrase(primary, pDev)}, while ${this.phrase(secondary, sDev)}. Both readings are from the same evaluation window.`,
      interpretation: pair.interpretation,
      suggestedFocus: pair.suggestedFocus,
      primary,
      secondary: [secondary],
      evidenceStrength: evidence,
      data: {
        pairId: pair.id,
        primary: this.dataFor(primary, pDev),
        secondary: this.dataFor(secondary, sDev),
        windowDays: Math.max(primary.window.days, secondary.window.days),
      },
      priority: 80,
    };
  }

  private word(d: DirectionalDeviation): string {
    if (d.basis === 'flock') return d.direction === 'down' ? 'falling' : 'rising';
    return d.direction === 'down' ? 'below its expected range' : 'above its expected range';
  }

  private phrase(signal: Signal, d: DirectionalDeviation): string {
    const name = humanMetric(signal.metric);
    const pct = (d.magnitude * 100).toFixed(1);

    if (d.basis === 'flock') {
      return `${name} is ${pct}% ${d.direction === 'down' ? 'below' : 'above'} the flock's own baseline (${round2(signal.observed)} vs ${round2(signal.baseline.value)})`;
    }
    const range = signal.benchmarkRange!;
    return d.direction === 'down'
      ? `${name} is ${pct}% below the expected minimum (${round2(signal.observed)} vs ${range.min})`
      : `${name} is ${pct}% above the expected maximum (${round2(signal.observed)} vs ${range.max})`;
  }

  private dataFor(signal: Signal, d: DirectionalDeviation) {
    return {
      metric: signal.metric,
      observed: signal.observed,
      basis: d.basis,
      baseline: d.basis === 'flock' ? signal.baseline.value : null,
      benchmarkRange: signal.benchmarkRange,
      deviationPct: signedMagnitude(d),
    };
  }
}