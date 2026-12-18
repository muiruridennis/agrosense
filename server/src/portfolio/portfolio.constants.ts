// portfolio/portfolio.constants.ts
//
// Tuning constants and ordering tables for the Portfolio module. Every number
// that shapes behaviour lives here so the service reads as behaviour only.

import { FlockStatus } from '../flock/enums';
import { InsightSeverity, SEVERITY_RANK } from '../insight/insight.types';

import type {
  FarmState,
  FlockBreakdownState,
  PortfolioSignal,
} from './types/portfolio.types';
import type { SourceName } from './types/portfolio.internal.types';

/** Flocks that count as "open": history (CLOSED) is never part of the dashboard. */
export const OPEN_FLOCK_STATUSES: FlockStatus[] = [
  FlockStatus.ACTIVE,
  FlockStatus.SUSPENDED,
];

/** Items shown per lane. Counts always cover every signal, not just these. */
export const FEED_LIMIT = 10;

/** Page size requested from Health; truncation beyond it is reported, not hidden. */
export const HEALTH_PAGE_LIMIT = 100;

/** getFarmAlerts has no limit, so Portfolio bounds its own processing. */
export const INVENTORY_ALERT_LIMIT = 500;

/**
 * Receivable rows requested per farm. Reaching this limit means the overdue
 * figures may be incomplete, which is reported as `source_truncated`.
 */
export const RECEIVABLES_LIMIT = 200;

/**
 * A health incident still unresolved after this many days moves up one severity
 * step (low to medium, medium to high). It never becomes critical on age alone.
 */
export const INCIDENT_ESCALATE_AFTER_DAYS = 7;

/** Debtors listed in `money.topDebtors`. */
export const TOP_DEBTORS_LIMIT = 3;

/** An overdue receivable older than this many days is HIGH, otherwise MEDIUM. */
export const OVERDUE_HIGH_DAYS = 30;

/** Feed costing at or above this share of recorded feed counts as complete. */
export const FEED_COSTING_COMPLETE_PCT = 80;

/** Length of the production window and of the window it is compared with. */
export const PRODUCTION_WINDOW_DAYS = 7;

/**
 * Farms (and flocks) processed at once per source. Each farm fans out into
 * several queries, so unbounded parallelism exhausts the connection pool as
 * soon as a user has more than a handful of farms.
 */
export const SOURCE_CONCURRENCY = 4;

/**
 * Insights and live Health alerts below MEDIUM never make a farm "attention",
 * so they are not actions. Open Health incidents are different: someone logged
 * a real event, so they always count.
 */
export const MIN_ACTION_RANK = SEVERITY_RANK[InsightSeverity.MEDIUM];

/**
 * Health's own "no records logged" alert, matched on its rule key or title
 * after both are lower-cased and stripped to words. Anchored to the end of the
 * text so "no records of mortality" is NOT a records-gap alert.
 *
 * Replace with Health's rule-key constant once it is exported.
 */
export const RECORDS_GAP_PATTERNS: readonly RegExp[] = [
  /\b(?:no|missing|stale) (?:daily )?records?(?: (?:logged|submitted|recorded))?(?: recently| yet)?$/,
  /\brecords? (?:missing|stale|not logged|not submitted)(?: recently)?$/,
];

export const SEVERITY_ORDER: Record<PortfolioSignal['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const FARM_STATE_ORDER: Record<FarmState, number> = {
  critical: 0,
  attention: 1,
  data_incomplete: 2,
  unavailable: 3,
  idle: 4,
  healthy: 5,
};

export const FLOCK_STATE_ORDER: Record<FlockBreakdownState, number> = {
  critical: 0,
  attention: 1,
  unassessable: 2,
  healthy: 3,
  idle: 4,
};

/** Maps a farm's unchecked source to the signal source reported in `topSignal`. */
export const SOURCE_TO_SIGNAL: Record<SourceName, PortfolioSignal['source']> = {
  insights: 'insight',
  health: 'health',
  inventory: 'inventory',
  finance: 'finance',
  records: 'records',
};

/** Tie-break between equal severities: real health events, then money, then stock. */
export const SOURCE_PRIORITY: Record<PortfolioSignal['source'], number> = {
  health: 0,
  finance: 1,
  inventory: 2,
  insight: 3,
  vaccination: 4,
  records: 5,
};