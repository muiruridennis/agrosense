// insight/insight-action.policy.ts

import {
  InsightSeverity,
  InsightStatus,
  SEVERITY_RANK,
} from './insight.types';

/**
 * How long a user's action keeps applying to a still-firing insight.
 *
 * Insights are not persisted; they are recomputed on every request and
 * identified by a stable fingerprint. Without expiry, dismissing a
 * mortality insight in March would silence it forever. After the window,
 * a condition that is still (or again) present comes back as ACTIVE.
 *
 * Tunable. Product decision, not a technical one.
 */
export const ACTION_VALIDITY_DAYS: Record<InsightStatus, number> = {
  [InsightStatus.ACTIVE]: 0,
  [InsightStatus.ACKNOWLEDGED]: 7,
  [InsightStatus.DISMISSED]: 14,
  [InsightStatus.RESOLVED]: 3,
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface ActionLike {
  status: InsightStatus;
  actedAt: Date;
  severityAtAction: InsightSeverity;
}

/**
 * An action is in force when it has not expired AND the insight has not
 * escalated beyond the severity the user saw when they acted. A farmer
 * who acknowledged a MEDIUM insight has not seen the CRITICAL one.
 */
export function isActionInForce(
  action: ActionLike,
  currentSeverity: InsightSeverity,
  now: Date = new Date(),
): boolean {
  if (action.status === InsightStatus.ACTIVE) return false;

  const ageMs = now.getTime() - action.actedAt.getTime();
  if (ageMs > ACTION_VALIDITY_DAYS[action.status] * MS_PER_DAY) return false;

  return SEVERITY_RANK[currentSeverity] <= SEVERITY_RANK[action.severityAtAction];
}