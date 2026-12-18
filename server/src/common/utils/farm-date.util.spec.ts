import {
  addDays,
  dayInFarmTimezone,
  daysBetween,
  isFutureDay,
  isStrictIsoDate,
  toDayString,
  todayInFarmTimezone,
} from './farm-date.util';

const NAIROBI = 'Africa/Nairobi';

describe('farm calendar', () => {
  it('uses the farm day, not the server day (00:30 Nairobi is still yesterday in UTC)', () => {
    expect(todayInFarmTimezone(new Date('2026-10-27T21:30:00Z'), NAIROBI)).toBe('2026-10-28');
    expect(todayInFarmTimezone(new Date('2026-10-27T20:30:00Z'), NAIROBI)).toBe('2026-10-27');
  });
  it('maps an instant to its farm day', () => {
    expect(dayInFarmTimezone(new Date('2026-11-08T22:00:00Z'), NAIROBI)).toBe('2026-11-09');
  });
  it('today is not future; tomorrow is', () => {
    const now = new Date('2026-11-05T08:00:00Z');
    expect(isFutureDay('2026-11-05', now, NAIROBI)).toBe(false);
    expect(isFutureDay('2026-11-06', now, NAIROBI)).toBe(true);
  });
});

describe('strict dates', () => {
  it('accepts real days, including a leap day', () => {
    expect(isStrictIsoDate('2026-11-05')).toBe(true);
    expect(isStrictIsoDate('2028-02-29')).toBe(true);
  });
  it('rejects impossible days that JavaScript would roll forward, and loose formats', () => {
    expect(isStrictIsoDate('2026-02-31')).toBe(false);
    expect(isStrictIsoDate('2027-02-29')).toBe(false);
    expect(isStrictIsoDate('2026-11-05T10:00:00Z')).toBe(false);
    expect(isStrictIsoDate('2026-11-5')).toBe(false);
  });
});

describe('day arithmetic', () => {
  it('adds and measures across month and year ends', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-11-10', -3)).toBe('2026-11-07');
    expect(daysBetween('2026-10-01', '2026-10-28')).toBe(27);
    expect(daysBetween('2026-11-10', '2026-11-01')).toBe(-9);
  });
  it('normalises a date column value whether it arrives as a string or a Date', () => {
    expect(toDayString('2026-11-05')).toBe('2026-11-05');
    expect(toDayString(new Date('2026-11-05T00:00:00.000Z'))).toBe('2026-11-05');
  });
});