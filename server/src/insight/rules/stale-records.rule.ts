// insight/rules/stale-records.rule.ts

import { Injectable } from '@nestjs/common';
import { InsightSeverity, RULE_ID } from '../insight.types';
import { MetricName, Signal, SignalBag } from '../signals/signal.types';
import { InsightRule, RuleOutput } from './rule.types';

/**
 * R6 — Stale records.
 *
 * Identifies daily flock records that have not been updated recently.
 *
 * This insight highlights a data freshness issue, not necessarily a flock
 * health or production problem. Other insights may be less reliable when
 * the latest records are outdated.
 */
const DAILY_METRICS: MetricName[] = [
  'production_rate',
  'feed_per_bird',
];

const STALE_AFTER_DAYS = 2;
const MEDIUM_AFTER_DAYS = 4;
const HIGH_AFTER_DAYS = 7;

/**
 * Farmer-friendly labels for the metrics monitored by this rule.
 * Keep these labels explicit so the wording does not depend on internal
 * metric naming conventions.
 */
const METRIC_LABELS: Partial<Record<MetricName, string>> = {
  production_rate: 'egg production',
  feed_per_bird: 'feed consumption',
};

@Injectable()
export class StaleRecordsRule implements InsightRule {
  readonly id = RULE_ID.STALE_RECORDS;

  evaluate(bag: SignalBag): RuleOutput[] {
    const daily = bag.signals.filter((signal) =>
      DAILY_METRICS.includes(signal.metric),
    );

    const stale = daily.filter(
      (signal) =>
        signal.dataAgeDays != null &&
        signal.dataAgeDays >= STALE_AFTER_DAYS,
    );

    if (stale.length === 0) {
      return [];
    }

    // The oldest signal determines the severity and primary signal.
    const stalest = [...stale].sort(
      (a, b) => (b.dataAgeDays ?? 0) - (a.dataAgeDays ?? 0),
    )[0];

    // Preserve the existing relationship between the primary signal and
    // the other monitored daily signals.
    const others = daily.filter((signal) => signal !== stalest);

    return [this.buildOutput(stalest, others, stale)];
  }

  private buildOutput(
    stalest: Signal,
    others: Signal[],
    stale: Signal[],
  ): RuleOutput {
    const age = stalest.dataAgeDays ?? STALE_AFTER_DAYS;
    const flockName = stalest.scope.flockName ?? 'This flock';

    const severity =
      age >= HIGH_AFTER_DAYS
        ? InsightSeverity.HIGH
        : age >= MEDIUM_AFTER_DAYS
          ? InsightSeverity.MEDIUM
          : InsightSeverity.LOW;

    const staleDetails = stale.map((signal) => {
      const metricLabel = this.labelOf(signal.metric);
      const lastRecorded = this.formatLastRecorded(signal);
      const ageText = this.formatAge(signal.dataAgeDays);

      return `${this.capitalize(metricLabel)}: ${lastRecorded}${ageText}`;
    });

    const description =
      `${flockName} has daily records that need updating. ` +
      `${staleDetails.join('; ')}. ` +
      'Until these records are updated, AgroSense may not be able ' +
      'to assess the flock’s recent performance reliably.';

    return {
      ruleId: this.id,
      kind: 'data',
      standalone: true,

      // "Down" indicates a gap in recording, not a measured drop in
      // production or flock health.
      direction: 'down',

      category: stalest.category,
      severity,

      // Keep the title stable as the age changes, improving readability
      // and avoiding a different title for every additional stale day.
      title: 'Daily flock records need updating',

      description,

      interpretation:
        'Regular records help AgroSense identify changes in egg ' +
        'production and feed use. When records are out of date, ' +
        'important changes may go unnoticed and other insights may ' +
        'not reflect the flock’s current condition.',

      suggestedFocus:
        'Enter the latest egg collection and feed consumption ' +
        'figures for this flock, using the correct recording date.',

      primary: stalest,
      secondary: others,

      evidenceStrength: 'strong',

      data: {
        metric: stalest.metric,
        thresholdDays: STALE_AFTER_DAYS,
        oldestAgeDays: age,

        staleMetrics: stale.map((signal) => ({
          metric: signal.metric,
          lastRecordDate: this.dateOf(signal),
          ageDays: signal.dataAgeDays,
        })),
      },

      priority: 40,
    };
  }

  /**
   * Maps internal metric identifiers to language farmers can understand.
   */
  private labelOf(metric: MetricName): string {
    return METRIC_LABELS[metric] ?? 'daily farm records';
  }

  /**
   * Formats a readable date for the farm's local context.
   *
   * The time zone is explicit so dates are not displayed according
   * to the server's time zone.
   */
  private dateOf(signal: Signal): string {
    if (!signal.latestDataDate) {
      return 'unknown';
    }

    const date = signal.latestDataDate;

    if (Number.isNaN(date.getTime())) {
      return 'unknown';
    }

    // Preserve the date represented by the signal instead of allowing
    // UTC-to-local conversion to unexpectedly change a date-only value.
    return date.toISOString().slice(0, 10);
  }

  private formatLastRecorded(signal: Signal): string {
    const date = signal.latestDataDate;

    if (!date || Number.isNaN(date.getTime())) {
      return 'the last recorded date is unavailable';
    }

    const formattedDate = new Intl.DateTimeFormat('en-KE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Africa/Nairobi',
    }).format(date);

    return `last recorded ${formattedDate}`;
  }

  private formatAge(ageDays: number | null | undefined): string {
    if (ageDays == null) {
      return '';
    }

    const unit = ageDays === 1 ? 'day' : 'days';

    return ` (${ageDays} ${unit} ago)`;
  }

  private capitalize(value: string): string {
    if (!value) {
      return value;
    }

    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}
