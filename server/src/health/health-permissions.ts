// health/health-permissions.ts
//
// Pure permission rules, same style as flock-records/record-permissions.ts.
//
// The actor's role must be resolved PER FARM (a user can be owner on one
// farm and worker on another) — it comes from @CurrentFarmActor(), never
// from a static field on the JWT.

import { RecordStatus } from '../flock-records/enums/record-status.enum';

export type HealthRole = 'owner' | 'manager' | 'worker';

export interface HealthActor {
  id: string;
  role: HealthRole;
  name: string;
}

export const isManagerOrOwner = (a: HealthActor) => a.role !== 'worker';

/** Shadow alerts are for validating the rules, not for farmers. */
export const canViewShadowAlerts = isManagerOrOwner;

/** Anyone on the farm may say "I saw this". */
export const canAcknowledgeAlert = (_a: HealthActor) => true;

/** Calling an alert noise is a judgement call — managers and owners. */
export const canDismissAlert = isManagerOrOwner;

/** A worker who sees sick birds must be able to raise a suspected incident. */
export const canOpenIncident = (_a: HealthActor) => true;

export const canAddIncidentNote = (_a: HealthActor) => true;

/** Status moves, scope changes, diagnosis, closure, task creation. */
export const canManageIncident = isManagerOrOwner;

export const canRecordTreatment = isManagerOrOwner;

export function canUpdateTask(
  task: { assignedToId: string | null; createdById: string },
  actor: HealthActor,
): boolean {
  if (isManagerOrOwner(actor)) return true;

  return task.assignedToId === actor.id;
}

/**
 * Same rule as flock-records canEdit: once a record is SUBMITTED or
 * APPROVED only the owner may touch it; otherwise the owner or its author.
 * Health observations ride on the record, so they follow its edit rights.
 */
export function canEditObservation(
  record: { createdById: string; status: RecordStatus },
  actor: HealthActor,
): boolean {
  if (actor.role === 'owner') return true;

  if (
    record.status === RecordStatus.SUBMITTED ||
    record.status === RecordStatus.APPROVED
  ) {
    return false;
  }

  return record.createdById === actor.id;
}