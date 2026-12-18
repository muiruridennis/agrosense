// insight/rules/coupled-metrics.ts

import { MetricName } from '../signals/signal.types';

/**
 * Metric pairs that co-move when something is wrong. When both
 * signals in a pair deviate in the expected directions within the
 * same window, the combination is far more meaningful than either
 * signal alone.
 *
 * Extend this list when the domain team identifies new couplings.
 * Every pair is a claim about poultry operations, so it should be
 * reviewed by someone who knows the flocks.
 */

export interface CoupledPair {
  id: string;
  primary: MetricName;
  primaryDirection: 'up' | 'down';
  secondary: MetricName;
  secondaryDirection: 'up' | 'down';
  /** 0-1. Minimum relative deviation to count as "deviating". */
  minDeviationPct: number;
  /** Domain explanation, used as the insight's interpretation. */
  interpretation: string;
  /** What to look at, used as the insight's suggestedFocus. */
  suggestedFocus: string;
}

export const COUPLED_PAIRS: CoupledPair[] = [
  {
    id: 'health-event-feed-mortality',
    primary: 'feed_per_bird',
    primaryDirection: 'down',
    secondary: 'mortality_rate',
    secondaryDirection: 'up',
    minDeviationPct: 0.08,
    interpretation:
      'Feed intake falling while mortality rises is the classic signature of a health event — birds stop eating before they show other symptoms.',
    suggestedFocus:
      'Inspect the flock for visible symptoms and check water access and ventilation.',
  },
  {
    id: 'health-event-production-mortality',
    primary: 'production_rate',
    primaryDirection: 'down',
    secondary: 'mortality_rate',
    secondaryDirection: 'up',
    minDeviationPct: 0.05,
    interpretation:
      'Production declining while mortality rises usually indicates a stressor affecting the whole flock, not isolated birds.',
    suggestedFocus:
      'Review the last 7 days of records together to identify the onset day.',
  },
  {
    id: 'health-event-production-feed',
    primary: 'production_rate',
    primaryDirection: 'down',
    secondary: 'feed_per_bird',
    secondaryDirection: 'down',
    minDeviationPct: 0.05,
    interpretation:
      'Production and feed intake falling together typically means the flock is eating less because it is unwell, not because it is being underfed.',
    suggestedFocus:
      'Verify feed quality and check for signs of disease before adjusting rations.',
  },
  {
    id: 'growth-underfeeding',
    primary: 'average_weight',
    primaryDirection: 'down',
    secondary: 'feed_per_bird',
    secondaryDirection: 'down',
    minDeviationPct: 0.05,
    interpretation:
      'Weight gain falling with feed intake suggests the flock is being underfed for its age.',
    suggestedFocus:
      'Compare the flock’s current ration against the expected schedule for its age.',
  },
  {
    id: 'growth-poor-conversion',
    primary: 'average_weight',
    primaryDirection: 'down',
    secondary: 'feed_per_bird',
    secondaryDirection: 'up',
    minDeviationPct: 0.05,
    interpretation:
      'Weight gain falling while feed intake rises is the classic signature of poor feed conversion — the flock is eating but not growing.',
    suggestedFocus:
      'Check feed quality, water availability, and internal parasite load.',
  },
];