// health/rules/reconcile-plan.ts
//
// PURE: decides what to create / touch / resolve. HealthAlertsService just
// executes the plan. Separated so the two rules that matter most can be
// unit-tested without a database:
//   1. one open alert per rule per flock (dedupe)
//   2. a blind rule never auto-resolves anything

import { AlertRuleKey } from '../enums/health.enums';
import type { RuleResult } from './health-rules';
import { daysBetween } from '../utils/dates';

export interface OpenAlertLike {
  id: string;
  ruleKey: AlertRuleKey;
  lastSeenOn: string;
}

export interface ReconcilePlan {
  create: RuleResult[];
  touch: { alertId: string; result: RuleResult }[];
  resolve: string[];
}

export function planReconcile(
  open: OpenAlertLike[],
  results: RuleResult[],
  opts: {
    asOf: string;
    signalRulesEvaluated: boolean;
    autoResolveClearDays: number;
  },
): ReconcilePlan {
  const openByRule = new Map(open.map((a) => [a.ruleKey, a]));
  const desired = new Map(results.map((r) => [r.ruleKey, r]));
  const plan: ReconcilePlan = { create: [], touch: [], resolve: [] };

  for (const [ruleKey, result] of desired) {
    const existing = openByRule.get(ruleKey);
    if (existing) plan.touch.push({ alertId: existing.id, result });
    else plan.create.push(result);
  }

  for (const alert of open) {
    if (desired.has(alert.ruleKey)) continue;

    const isMissingRule = alert.ruleKey === AlertRuleKey.MISSING_RECORDS;
    // Missing-records is about data PRESENCE, so it clears the moment data
    // appears. Every other rule can only be called "cleared" if it could
    // actually see recent data — silence from a blind rule is not good news.
    if (!isMissingRule && !opts.signalRulesEvaluated) continue;

    const clearDays = isMissingRule ? 0 : opts.autoResolveClearDays;
    if (daysBetween(alert.lastSeenOn, opts.asOf) >= clearDays) {
      plan.resolve.push(alert.id);
    }
  }

  return plan;
}