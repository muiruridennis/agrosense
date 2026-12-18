//
// Pure permission rules, same style as health-permissions.ts and
// flock-records/record-permissions.ts. The role is resolved PER FARM from
// @CurrentFarmActor(), never from a static field on the JWT.

export type VaccinationRole = 'owner' | 'manager' | 'worker';

export interface VaccinationActor {
  id: string;
  role: VaccinationRole;
  name: string;
}

const isManagerOrOwner = (a: VaccinationActor) => a.role !== 'worker';

/**
 * Planning is a management decision: create, edit, reschedule, cancel or
 * write off (mark missed) a schedule. Workers carry out vaccinations; they
 * don't decide which ones the flock is supposed to have.
 */
export const canManageSchedule = isManagerOrOwner;

/** Anyone on the farm can record what they administered. */
export const canRecordVaccination = (_a: VaccinationActor) => true;

/** Managers and owners may correct any record; others only their own. */
export function canEditRecord(
  record: { recordedById: string | null },
  actor: VaccinationActor,
): boolean {
  if (isManagerOrOwner(actor)) return true;
  return record.recordedById !== null && record.recordedById === actor.id;
}

/** Voiding removes a record from the numbers, so it stays a management call. */
export const canVoidRecord = isManagerOrOwner;
