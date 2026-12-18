import {
  VaccinationActor,
  canEditRecord,
  canManageSchedule,
  canRecordVaccination,
  canVoidRecord,
} from '../vaccination-permissions';

const actor = (role: VaccinationActor['role'], id = 'u1'): VaccinationActor => ({ id, role, name: role });

describe('vaccination permissions', () => {
  it('everyone on the farm can record what they administered', () => {
    for (const r of ['owner', 'manager', 'worker'] as const) expect(canRecordVaccination(actor(r))).toBe(true);
  });

  it('only managers and owners plan, change, reschedule, cancel or write off schedules', () => {
    expect(canManageSchedule(actor('owner'))).toBe(true);
    expect(canManageSchedule(actor('manager'))).toBe(true);
    expect(canManageSchedule(actor('worker'))).toBe(false);
  });

  it('a worker can correct their OWN record but not someone else\'s', () => {
    expect(canEditRecord({ recordedById: 'w1' }, actor('worker', 'w1'))).toBe(true);
    expect(canEditRecord({ recordedById: 'w2' }, actor('worker', 'w1'))).toBe(false);
  });

  it('a worker cannot edit a legacy record that has no author', () => {
    expect(canEditRecord({ recordedById: null }, actor('worker', 'w1'))).toBe(false);
  });

  it('managers and owners can correct any record', () => {
    expect(canEditRecord({ recordedById: 'w2' }, actor('manager'))).toBe(true);
    expect(canEditRecord({ recordedById: null }, actor('owner'))).toBe(true);
  });

  it('removing a record from the history is a management call', () => {
    expect(canVoidRecord(actor('owner'))).toBe(true);
    expect(canVoidRecord(actor('manager'))).toBe(true);
    expect(canVoidRecord(actor('worker'))).toBe(false);
  });
});