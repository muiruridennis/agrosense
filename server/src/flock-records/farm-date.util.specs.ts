import {
  isFutureDay,
  isStrictIsoDate,
  todayInFarmTimezone,
  toDayString,
} from '../common/utils/farm-date.util';

const NAIROBI = 'Africa/Nairobi';

describe('todayInFarmTimezone', () => {
  it('uses the farm calendar, not the server clock (00:30 Nairobi is still yesterday in UTC)', () => {
    // 21:30 UTC on the 27th = 00:30 on the 28th in Nairobi (UTC+3)
    expect(todayInFarmTimezone(new Date('2026-10-27T21:30:00Z'), NAIROBI)).toBe(
      '2026-10-28',
    );
  });
  it('is still the previous day an hour earlier', () => {
    expect(todayInFarmTimezone(new Date('2026-10-27T20:30:00Z'), NAIROBI)).toBe(
      '2026-10-27',
    );
  });
});

describe('isFutureDay', () => {
  const now = new Date('2026-11-05T08:00:00Z'); // 11:00 Nairobi, 5 Nov

  it('today is NOT in the future (farmers log in the evening)', () => {
    expect(isFutureDay('2026-11-05', now, NAIROBI)).toBe(false);
  });
  it('tomorrow is in the future', () => {
    expect(isFutureDay('2026-11-06', now, NAIROBI)).toBe(true);
  });
  it('past days are fine', () => {
    expect(isFutureDay('2026-11-04', now, NAIROBI)).toBe(false);
    expect(isFutureDay('2025-01-01', now, NAIROBI)).toBe(false);
  });
  it('a valid "today" just after midnight Nairobi is accepted even though UTC is still yesterday', () => {
    const justAfterMidnight = new Date('2026-10-27T21:30:00Z'); // 00:30 on the 28th in Nairobi
    expect(isFutureDay('2026-10-28', justAfterMidnight, NAIROBI)).toBe(false);
    expect(isFutureDay('2026-10-29', justAfterMidnight, NAIROBI)).toBe(true);
  });
  it('year and month boundaries compare correctly', () => {
    const newYearsEve = new Date('2026-12-31T10:00:00Z');
    expect(isFutureDay('2027-01-01', newYearsEve, NAIROBI)).toBe(true);
    expect(isFutureDay('2026-12-31', newYearsEve, NAIROBI)).toBe(false);
  });
});

describe('isStrictIsoDate', () => {
  it('accepts real dates, including a leap day', () => {
    expect(isStrictIsoDate('2026-11-05')).toBe(true);
    expect(isStrictIsoDate('2028-02-29')).toBe(true);
  });
  it('rejects impossible dates that JavaScript would silently roll forward', () => {
    expect(isStrictIsoDate('2026-02-31')).toBe(false); // would become 3 March
    expect(isStrictIsoDate('2027-02-29')).toBe(false); // not a leap year
    expect(isStrictIsoDate('2026-13-01')).toBe(false);
    expect(isStrictIsoDate('2026-00-10')).toBe(false);
  });
  it('rejects timestamps and loose formats instead of half-parsing them', () => {
    expect(isStrictIsoDate('2026-11-05T10:00:00Z')).toBe(false);
    expect(isStrictIsoDate('2026-11-5')).toBe(false);
    expect(isStrictIsoDate('05/11/2026')).toBe(false);
    expect(isStrictIsoDate('')).toBe(false);
  });
});

describe('toDayString', () => {
  it('handles the string a date column returns', () => {
    expect(toDayString('2026-11-05')).toBe('2026-11-05');
  });
  it('and a Date, without caring which it got', () => {
    expect(toDayString(new Date('2026-11-05T00:00:00.000Z'))).toBe(
      '2026-11-05',
    );
  });
});
