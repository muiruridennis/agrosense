// insight/rules/weekly-production-drop.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity, RULE_ID } from '../insight.types';
import { Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';
import { humanMetric, isFresh, patternEvidence, round2 } from './rule-helpers';
import { ADULT_AGE_DAYS } from '../insight.constants';

/**
 * R8 — Weekly production drop.
 *
 * Compares the average production of the last 7 days with the 7 days
 * before. Averaging a week smooths out single-day noise, and it needs NO
 * flock baseline, so it still works on a flock whose own history is too
 * short or too patchy for R3.
 *
 * It does not replace R3 (a level held for 3 days against the flock's
 * own baseline) or R5 (a velocity). It ranks just below R3, so it
 * surfaces when those cannot.
 *
 * Both weeks need enough recorded days; a week with a few scattered
 * records says nothing reliable and the rule stays silent.
 *
 * Thresholds are domain claims. Starting values; have someone who knows
 * the flocks confirm them. Production also declines slowly and naturally
 * after peak, so the drop must clearly exceed that.
 */

const WEEK_DAYS = 7;
const MIN_POINTS_PER_WEEK = 5;
/** Relative drop (fraction of last week's mean) before firing. */
const MIN_RELATIVE_DROP = 0.05;
const HIGH_RELATIVE_DROP = 0.1;
/** ...and it must also be at least this many percentage points. */
const MIN_ABSOLUTE_DROP_POINTS = 2;
const MAX_DATA_AGE_DAYS = 2;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class WeeklyProductionDropRule implements InsightRule {
  readonly id = RULE_ID.WEEKLY_PRODUCTION_DROP;

  evaluate(bag: SignalBag): RuleOutput[] {
    const outputs: RuleOutput[] = [];

    for (const signal of bag.signals) {
      if (signal.metric !== 'production_rate') continue;
      if (signal.seriesGranularity !== 'daily') continue;
      // Production ramps up and declines by age; judge adult flocks only.
      if (signal.scope.ageDays < ADULT_AGE_DAYS) continue;
      if (!isFresh(signal, MAX_DATA_AGE_DAYS)) continue;

      const weeks = this.splitWeeks(signal);
      if (!weeks) continue;

      const recent = this.mean(weeks.recent);
      const prior = this.mean(weeks.prior);
      if (prior <= 0) continue;

      const change = (recent - prior) / prior;
      if (-change < MIN_RELATIVE_DROP) continue;
      if (prior - recent < MIN_ABSOLUTE_DROP_POINTS) continue;

      outputs.push(this.buildOutput(signal, recent, prior, change, weeks));
    }

    return outputs;
  }

  /**
   * Last 7 calendar days vs the 7 before, using the dates when known.
   * Without dates, the last 7 and the preceding up-to-7 recorded values.
   */
  private splitWeeks(
    signal: Signal,
  ): { recent: number[]; prior: number[] } | null {
    const { series, seriesDates } = signal;
    let recent: number[] = [];
    let prior: number[] = [];

    if (seriesDates && seriesDates.length === series.length && series.length) {
      const last = seriesDates[series.length - 1].getTime();
      series.forEach((value, i) => {
        const offset = Math.round((last - seriesDates[i].getTime()) / MS_PER_DAY);
        if (offset < WEEK_DAYS) recent.push(value);
        else if (offset < 2 * WEEK_DAYS) prior.push(value);
      });
    } else {
      recent = series.slice(-WEEK_DAYS);
      prior = series.slice(-2 * WEEK_DAYS, -WEEK_DAYS);
    }

    if (recent.length < MIN_POINTS_PER_WEEK || prior.length < MIN_POINTS_PER_WEEK) {
      return null;
    }
    return { recent, prior };
  }

  private mean(values: number[]): number {
    return values.reduce((s, v) => s + v, 0) / values.length;
  }

  private buildOutput(
    signal: Signal,
    recent: number,
    prior: number,
    change: number,
    weeks: { recent: number[]; prior: number[] },
  ): RuleOutput {
    const name = humanMetric(signal.metric);
    const dropPct = (Math.abs(change) * 100).toFixed(1);

    return {
      ruleId: this.id,
      kind: 'pattern',
      direction: 'down',
      category: signal.category,
      severity:
        -change >= HIGH_RELATIVE_DROP
          ? InsightSeverity.HIGH
          : InsightSeverity.MEDIUM,
      title: `Weekly ${name} is down ${dropPct}%`,
      description: `Average ${name} over the last 7 days is ${recent.toFixed(1)}%, down from ${prior.toFixed(1)}% the week before (${dropPct}% lower, based on ${weeks.recent.length} and ${weeks.prior.length} recorded days).`,
      interpretation:
        'A week-on-week fall averages out single-day noise, so it points to something persistent rather than a bad day.',
      suggestedFocus:
        'Check lighting, feed and water, and review the last 7 days of records for the day it started.',
      primary: signal,
      secondary: [],
      evidenceStrength: patternEvidence(signal),
      data: {
        metric: signal.metric,
        recentMean: round2(recent),
        priorMean: round2(prior),
        changePct: change,
        recentDays: weeks.recent.length,
        priorDays: weeks.prior.length,
      },
      priority: 48,
    };
  }
}