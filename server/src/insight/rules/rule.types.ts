// insight/rules/rule.types.ts

import { Signal, SignalBag } from '../signals/signal.types';
import {
  InsightCategory,
  InsightKind,
  InsightSeverity,
} from '../insight.types';

/**
 * A Rule takes a SignalBag (all signals for one flock in one window)
 * and returns zero or more candidate insights.
 *
 * Rules are pure: no database, no services, same bag => same output.
 * Rules are the ONLY place where the meaning of a signal is decided.
 *
 * A rule must report EVERY match it finds (one per metric / pair), not
 * just the first. Choosing between matches is the engine's job.
 */

export interface RuleOutput {
  ruleId: string;

  /**
   * 'reading': about a single recorded value (e.g. a zero).
   * 'pattern': about behaviour over time or against a reference.
   * 'data':    about the records themselves (e.g. they have stopped).
   * 'quality': about whether the records can be trusted (e.g. copy-pasted).
   * Part of the insight's identity, so acknowledging "zero feed today"
   * does not silence "feed has been low for 3 days".
   */
  kind: InsightKind;

  /**
   * True when the insight is about the DATA, not the flock's metrics.
   * Standalone outputs bypass deduplication entirely: they never absorb
   * another insight and are never absorbed by one.
   */
  standalone?: boolean;

  /** Direction of concern for the primary metric, when one applies. */
  direction?: 'up' | 'down';

  category: InsightCategory;
  severity: InsightSeverity;

  title: string;
  description: string;
  interpretation?: string;
  suggestedFocus?: string;

  /** The signals behind the insight. Primary names the metric. */
  primary: Signal;
  secondary: Signal[];

  /** Confidence tier about the evidence, not a percentage. */
  evidenceStrength: 'strong' | 'moderate' | 'weak';

  /**
   * Rule-specific structured data for the API consumer. JSON-serialisable.
   * Convention: keys ending in `Pct` are SIGNED FRACTIONS (0.1 = 10%).
   */
  data: Record<string, unknown>;

  /**
   * Used to choose between candidates covering the same metrics.
   * Higher wins.
   */
  priority: number;
}

export interface InsightRule {
  readonly id: string;

  /** All matches for this bag; an empty array when nothing matches. */
  evaluate(bag: SignalBag): RuleOutput[];
}
