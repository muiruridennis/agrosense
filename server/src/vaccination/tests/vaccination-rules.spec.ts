import { BadRequestException } from '@nestjs/common';
import { VaccinationStatus as S } from '../enums/vaccination-status.enum';
import {
  AUTO_MATCH_WINDOW_DAYS,
  LATE_COMPLETION_WINDOW_DAYS,
  MatchCandidate,
  assertExpiryDay,
  assertScheduledDay,
  assertVaccinationDay,
  canLinkToMissed,
  chooseMatchingSchedule,
  effectiveTarget,
  graceDeadlineDay,
  isGraceExpired,
  normalizeText,
  normalizeVaccineName,
  resolveCoverage,
} from '../vaccination-rules';

const TODAY = '2026-11-10';

describe('vaccine identity', () => {
  it('"same vaccine" ignores case, edge spaces and repeated spaces', () => {
    expect(normalizeVaccineName('  Newcastle   LaSota ')).toBe('newcastle lasota');
    expect(normalizeVaccineName('NEWCASTLE LASOTA')).toBe(normalizeVaccineName('newcastle lasota'));
  });
  it('is not fooled into matching genuinely different vaccines', () => {
    expect(normalizeVaccineName('Gumboro')).not.toBe(normalizeVaccineName('Newcastle'));
  });
  it('text normaliser treats null as empty', () => {
    expect(normalizeText(null)).toBe('');
    expect(normalizeText('  Newcastle Disease ')).toBe('newcastle disease');
  });
});

describe('effectiveTarget', () => {
  it('is the planned number, capped by the birds alive', () => {
    expect(effectiveTarget(1000, 1200)).toBe(1000);
    expect(effectiveTarget(1000, 900)).toBe(900);
  });
});

describe('resolveCoverage — PENDING ⇄ COMPLETED', () => {
  const base = { status: S.PENDING, totalVaccinated: 0, effectiveTarget: 1000, wasMissed: false, completedLate: false };

  it('stays PENDING while coverage is partial', () => {
    expect(resolveCoverage({ ...base, totalVaccinated: 600 })).toEqual({ status: S.PENDING, completedLate: false });
  });

  it('becomes COMPLETED when the target is reached', () => {
    expect(resolveCoverage({ ...base, totalVaccinated: 1000 })).toEqual({ status: S.COMPLETED, completedLate: false });
  });

  it('a schedule that was missed and then completed is flagged LATE', () => {
    const r = resolveCoverage({ ...base, totalVaccinated: 1000, wasMissed: true });
    expect(r.status).toBe(S.COMPLETED);
    expect(r.completedLate).toBe(true);
  });

  it('an already-completed schedule keeps its late flag', () => {
    expect(resolveCoverage({ ...base, status: S.COMPLETED, totalVaccinated: 1000, wasMissed: true, completedLate: true }).completedLate).toBe(true);
    expect(resolveCoverage({ ...base, status: S.COMPLETED, totalVaccinated: 1000, wasMissed: false, completedLate: false }).completedLate).toBe(false);
  });

  it('REGRESSION: a flock that shrank to zero is NOT "completed" with nobody vaccinated', () => {
    // effective target 0 and 0 vaccinated: the old `0 >= 0` marked this COMPLETED.
    expect(resolveCoverage({ ...base, effectiveTarget: 0, totalVaccinated: 0 }).status).toBe(S.PENDING);
  });

  it('…but birds that WERE vaccinated still count if the flock later empties', () => {
    expect(resolveCoverage({ ...base, effectiveTarget: 0, totalVaccinated: 400 }).status).toBe(S.COMPLETED);
  });

  it('removing records reverts COMPLETED to PENDING', () => {
    expect(resolveCoverage({ ...base, status: S.COMPLETED, totalVaccinated: 0 })).toEqual({ status: S.PENDING, completedLate: false });
  });

  it('MISSED and CANCELLED are decisions, never changed by arithmetic', () => {
    for (const status of [S.MISSED, S.CANCELLED]) {
      expect(resolveCoverage({ ...base, status, totalVaccinated: 1000 }).status).toBe(status);
    }
  });
});

describe('chooseMatchingSchedule — which schedule does a record belong to?', () => {
  const c = (id: string, status: S, scheduledDate: string, vaccineKey = 'newcastle'): MatchCandidate => ({
    id, status, scheduledDate, vaccineKey,
  });
  const day = '2026-11-10';

  it('picks the closest PENDING schedule within the window', () => {
    const picked = chooseMatchingSchedule(
      [c('far', S.PENDING, '2026-11-04'), c('near', S.PENDING, '2026-11-09')],
      'newcastle', day,
    );
    expect(picked?.id).toBe('near');
  });

  it('does not match a PENDING schedule outside the ±window', () => {
    expect(chooseMatchingSchedule([c('x', S.PENDING, '2026-10-30')], 'newcastle', day)).toBeNull();
    expect(AUTO_MATCH_WINDOW_DAYS).toBe(7);
  });

  it('never matches another vaccine, a COMPLETED schedule or a CANCELLED one', () => {
    expect(
      chooseMatchingSchedule(
        [c('a', S.PENDING, day, 'gumboro'), c('b', S.COMPLETED, day), c('d', S.CANCELLED, day)],
        'newcastle', day,
      ),
    ).toBeNull();
  });

  it('LATE vaccination: falls back to a MISSED schedule instead of creating a duplicate', () => {
    // due 4 Nov, auto-marked missed on 7 Nov, vaccinated on 10 Nov
    expect(chooseMatchingSchedule([c('missed', S.MISSED, '2026-11-04')], 'newcastle', day)?.id).toBe('missed');
  });

  it('a MISSED schedule more than the late window old is NOT reused', () => {
    const old = '2026-09-01';
    expect(chooseMatchingSchedule([c('ancient', S.MISSED, old)], 'newcastle', day)).toBeNull();
  });

  it('a PENDING schedule beats a nearer MISSED one', () => {
    const picked = chooseMatchingSchedule(
      [c('missed', S.MISSED, '2026-11-09'), c('pending', S.PENDING, '2026-11-14')],
      'newcastle', day,
    );
    expect(picked?.id).toBe('pending');
  });

  it('is deterministic when two schedules are equally close', () => {
    const picked = chooseMatchingSchedule(
      [c('b', S.PENDING, '2026-11-12'), c('a', S.PENDING, '2026-11-08')],
      'newcastle', day,
    );
    expect(picked?.id).toBe('a'); // same distance → earlier date wins
  });
});

describe('late completion window', () => {
  it('allows up to LATE_COMPLETION_WINDOW_DAYS after the due date, not beyond', () => {
    expect(canLinkToMissed('2026-10-11', '2026-11-10')).toBe(true); // exactly 30 days
    expect(canLinkToMissed('2026-10-10', '2026-11-10')).toBe(false); // 31 days
    expect(LATE_COMPLETION_WINDOW_DAYS).toBe(30);
  });
  it('a vaccination dated before the due date is never "too late"', () => {
    expect(canLinkToMissed('2026-11-09', '2026-11-01')).toBe(true);
  });
});

describe('missed grace period', () => {
  it('the deadline is 3 days before today', () => {
    expect(graceDeadlineDay(TODAY)).toBe('2026-11-07');
  });
  it('expires on the deadline day itself, not the day after', () => {
    expect(isGraceExpired('2026-11-07', null, '2026-11-07')).toBe(true);
    expect(isGraceExpired('2026-11-08', null, '2026-11-07')).toBe(false);
  });
  it('a reopened schedule gets a FRESH grace period', () => {
    // scheduled long ago, but reopened 2 days ago → must not be re-missed tonight
    expect(isGraceExpired('2026-10-01', '2026-11-08', '2026-11-07')).toBe(false);
    // …until the grace period since reopening has also passed
    expect(isGraceExpired('2026-10-01', '2026-11-07', '2026-11-07')).toBe(true);
  });
});

describe('date rules', () => {
  it('a vaccination can be today or earlier', () => {
    expect(() => assertVaccinationDay(TODAY, TODAY)).not.toThrow();
    expect(() => assertVaccinationDay('2026-01-05', TODAY)).not.toThrow();
  });
  it('a vaccination cannot be in the future', () => {
    expect(() => assertVaccinationDay('2026-11-11', TODAY)).toThrow(BadRequestException);
  });
  it('rejects impossible dates and timestamps instead of half-parsing them', () => {
    expect(() => assertVaccinationDay('2026-02-31', TODAY)).toThrow(BadRequestException);
    expect(() => assertVaccinationDay('2026-11-05T10:00:00Z', TODAY)).toThrow(BadRequestException);
  });
  it('a vaccination BEFORE the flock was placed is allowed (hatchery vaccination)', () => {
    // there is deliberately no placement-date rule; day-old chicks arrive already vaccinated
    expect(() => assertVaccinationDay('2025-03-01', TODAY)).not.toThrow();
  });
  it('planned dates may be past or future, but must be real', () => {
    expect(() => assertScheduledDay('2026-01-01')).not.toThrow();
    expect(() => assertScheduledDay('2027-06-01')).not.toThrow();
    expect(() => assertScheduledDay('2026-04-31')).toThrow(BadRequestException);
  });
  it('expiry cannot precede the vaccination date; same day is fine; absent is fine', () => {
    expect(() => assertExpiryDay('2026-11-05', '2026-11-04')).toThrow(BadRequestException);
    expect(() => assertExpiryDay('2026-11-05', '2026-11-05')).not.toThrow();
    expect(() => assertExpiryDay('2026-11-05', null)).not.toThrow();
    expect(() => assertExpiryDay('2026-11-05', 'soon')).toThrow(BadRequestException);
  });
});