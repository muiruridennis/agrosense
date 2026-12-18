// insight/rules/rule.registry.ts

import { ZeroAnomalyRule } from './zero-anomaly.rule';
import { ThresholdCrossingRule } from './threshold-crossing.rule';
import { SustainedDeviationRule } from './sustained-deviation.rule';
import { CorrelatedDeviationRule } from './correlated-deviation.rule';
import { RateOfChangeRule } from './rate-of-change.rule';
import { StaleRecordsRule } from './stale-records.rule';
import { StillOutsideRangeRule } from './still-outside-range.rule';
import { WeeklyProductionDropRule } from './weekly-production-drop.rule';
import { GrowthOffCurveRule } from './growth-off-curve.rule';
import { RepeatedValuesRule } from './repeated-values.rule';

/**
 * Injection token for the list of active rules. The engine asks for this,
 * never for individual rule classes.
 */
export const INSIGHT_RULES = Symbol('INSIGHT_RULES');

/**
 * THE ONE PLACE rules are declared.
 *
 * To add a rule:
 *   1. create `rules/my-thing.rule.ts` (implements InsightRule);
 *   2. add its id to RULE_ID in insight.types.ts;
 *   3. add the class to this list.
 *
 * The engine checks at startup that every id in RULE_ID has a registered
 * rule, so forgetting step 3 fails loudly instead of silently disabling it.
 *
 * Order does not matter: which insight wins is decided by `priority`.
 */
export const INSIGHT_RULE_CLASSES = [
  ZeroAnomalyRule,
  ThresholdCrossingRule,
  SustainedDeviationRule,
  CorrelatedDeviationRule,
  RateOfChangeRule,
  StaleRecordsRule,
  StillOutsideRangeRule,
  WeeklyProductionDropRule,
  GrowthOffCurveRule,
  RepeatedValuesRule,
];