// flock-records/record-permissions.ts

import { RecordStatus } from './enums/record-status.enum';

/**
 * Swap for your real farm-role enum (e.g. from farm-members). Kept as a
 * plain union here so this file has no guessed import path. Role must be
 * resolved PER FARM — a user can be owner on one farm and worker on
 * another, so this should come from FarmAccessGuard/FarmMembersService
 * for the farm in question, never from a static field on the JWT.
 */
export type FarmRole = 'owner' | 'manager' | 'worker';

export interface RecordActor {
  id: string;
  role: FarmRole;
  name: string;
}

export interface RecordLike {
  createdById: string;
  status: RecordStatus;
}

const isOwnRecord = (record: RecordLike, actor: RecordActor) =>
  record.createdById === actor.id;

/**
 * Editable only in DRAFT or FLAGGED. Once SUBMITTED or APPROVED, only the
 * farm owner can override — everyone else has to wait for review to send
 * it back (flag) before they can touch it again. This is the rule implied
 * by the diagram: there's no submitted → edit arrow, only flagged → edit.
 */
export function canEdit(record: RecordLike, actor: RecordActor): boolean {
  if (
    record.status === RecordStatus.SUBMITTED ||
    record.status === RecordStatus.APPROVED
  ) {
    return actor.role === 'owner';
  }
  if (actor.role === 'owner') return true;
  return isOwnRecord(record, actor);
}

/** Only a draft can be submitted, and only by whoever owns it (or the owner). */
export function canSubmit(record: RecordLike, actor: RecordActor): boolean {
  if (record.status !== RecordStatus.DRAFT) return false;
  if (actor.role === 'owner') return true;
  return isOwnRecord(record, actor);
}

/**
 * Only submitted records can be reviewed, workers can never review, and —
 * this is a recommendation, not something your matrix states explicitly —
 * a manager can't approve/flag their own submission. Self-review defeats
 * the point of a review step. Confirm this is what you want; the owner is
 * exempted since they're the final authority regardless.
 */
export function canReview(record: RecordLike, actor: RecordActor): boolean {
  if (record.status !== RecordStatus.SUBMITTED) return false;
  if (actor.role === 'worker') return false;
  if (actor.role === 'manager' && isOwnRecord(record, actor)) return false;
  return true;
}

/**
 * Worker: own drafts only, matching your matrix exactly.
 * Manager: your matrix says "policy" — undefined. Defaulted to the same
 * rule as worker (own drafts only) until you decide what the policy is.
 * Owner: unrestricted, any status — deleting an approved record must
 * reverse its population effect (handled in the service, not here).
 */
export function canDelete(record: RecordLike, actor: RecordActor): boolean {
  if (actor.role === 'owner') return true;
  if (record.status !== RecordStatus.DRAFT) return false;
  return isOwnRecord(record, actor);
}

export function canApprove(record: RecordLike, actor: RecordActor): boolean {
  return record.status === RecordStatus.SUBMITTED && actor.role === 'owner';
}

export function canFlag(record: RecordLike, actor: RecordActor): boolean {
  return record.status === RecordStatus.SUBMITTED && actor.role === 'owner';
}