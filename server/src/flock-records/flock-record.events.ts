// flock-records/flock-record.events.ts
//
// Owned by flock-records. Other modules (health) LISTEN to this; flock-records
// never imports them. That one-way rule is what lets health read records
// through FlockRecordsService without creating a circular dependency.

/** Emitted AFTER a record write has committed. */
export const FLOCK_RECORD_CHANGED = 'flock-record.changed';

/**
 * Why the record's *visible* data changed. "Visible" matters: consumers such
 * as health only read SUBMITTED/APPROVED records, so a record can appear,
 * disappear or change underneath them without ever being "created".
 *
 *  submitted — draft → submitted: the record became visible
 *  approved  — submitted → approved: population (currentCount) changed
 *  flagged   — submitted → flagged: the record dropped out of view
 *  updated   — fields edited, or an edit reset the record back to draft
 *  deleted   — the record is gone (and, if approved, population reversed)
 *
 * There is deliberately no "created": a new record is always a DRAFT, and
 * drafts are invisible to every consumer.
 */
export type FlockRecordChangeReason =
  | 'submitted'
  | 'approved'
  | 'flagged'
  | 'updated'
  | 'deleted';

export interface FlockRecordChangedEvent {
  farmId: string;
  flockId: string;
  recordId: string;
  reason: FlockRecordChangeReason;
}