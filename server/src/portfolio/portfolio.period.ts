// portfolio/portfolio.period.ts
//
// Turns a request ("last 7 days", "this month", or an explicit from/to) into a
// concrete period AND the period it is compared with.
//
// Pure functions over farm-calendar days ('YYYY-MM-DD'): no clock, no time
// zone, no I/O. The caller passes `today` (already in farm time), so every rule
// here is deterministic and unit-testable.
//
// Rules:
//   - 7d / 30d cover COMPLETE days only: the last N days ending yesterday.
//     Today's records are normally not submitted or approved yet.
//   - today is allowed, flagged `includesToday`, so the UI can warn.
//   - mtd is month to date through yesterday. Its comparison is the SAME
//     elapsed days of the previous month, never the whole previous month,
//     which would make every early-month comparison look like a collapse.
//   - On the 1st there are no complete days this month, so mtd resolves to the
//     previous full month rather than an empty period.
//   - custom needs from and to, from <= to, to <= today, at most MAX_RANGE_DAYS.
//   - Every other period is compared with the equal-length period immediately
//     before it.

export const MAX_RANGE_DAYS = 90;

export const PERIOD_PRESETS = ['today', '7d', '30d', 'mtd', 'custom'] as const;
export type PeriodPreset = (typeof PERIOD_PRESETS)[number];

export type ComparisonRule =
  'previous_period' | 'previous_day' | 'same_days_previous_month';

export interface DayRange {
  from: string;
  to: string;
  days: number;
}

export interface ResolvedPeriod {
  preset: PeriodPreset;
  period: DayRange;
  comparison: DayRange & { rule: ComparisonRule };
  /** Today's records are usually not in yet, so totals may be low. */
  includesToday: boolean;
}

export interface RawPeriodQuery {
  range?: string;
  from?: string;
  to?: string;
}

export class InvalidPeriodError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidPeriodError';
  }
}

// ─── Day arithmetic (UTC-based, so no DST or zone can shift a day) ───────

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

function toUtc(day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

function fromUtc(ms: number): string {
  const date = new Date(ms);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDay(day: unknown): day is string {
  return (
    typeof day === 'string' &&
    DAY_PATTERN.test(day) &&
    fromUtc(toUtc(day)) === day // rejects 2026-02-30
  );
}

export function shiftDay(day: string, offset: number): string {
  return fromUtc(toUtc(day) + offset * MS_PER_DAY);
}

/** Whole days from `from` to `to` (to − from). */
export function daysApart(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}

/** Every day from `from` to `to`, inclusive. */
export function daysInRange(from: string, to: string): string[] {
  const count = daysApart(from, to) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) =>
    shiftDay(from, i),
  );
}

const firstOfMonth = (day: string): string => `${day.slice(0, 7)}-01`;

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The same day-of-month one month earlier, clamped (31 Mar → 28 Feb). */
function sameDayPreviousMonth(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const clamped = Math.min(date, lastDayOfMonth(prevYear, prevMonth));
  return `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
}

const range = (from: string, to: string): DayRange => ({
  from,
  to,
  days: daysApart(from, to) + 1,
});

// ─── Comparison rules ────────────────────────────────────────────────────

function previousPeriod(period: DayRange): DayRange & { rule: ComparisonRule } {
  const to = shiftDay(period.from, -1);
  const from = shiftDay(to, -(period.days - 1));
  return { ...range(from, to), rule: 'previous_period' };
}

/** Same elapsed days of the previous month, clamped to that month's length. */
function sameDaysPreviousMonth(
  period: DayRange,
): DayRange & { rule: ComparisonRule } {
  const from = sameDayPreviousMonth(period.from);
  const [year, month] = from.split('-').map(Number);
  const monthEnd = `${from.slice(0, 7)}-${String(lastDayOfMonth(year, month)).padStart(2, '0')}`;
  const wanted = shiftDay(from, period.days - 1);
  const to = wanted > monthEnd ? monthEnd : wanted;
  return { ...range(from, to), rule: 'same_days_previous_month' };
}

// ─── Resolution ──────────────────────────────────────────────────────────

export function resolvePeriod(
  query: RawPeriodQuery,
  today: string,
): ResolvedPeriod {
  if (!isValidDay(today)) {
    throw new Error(
      `resolvePeriod needs a valid farm-calendar today, got "${today}"`,
    );
  }

  const hasBounds = query.from !== undefined || query.to !== undefined;
  const preset = (query.range ?? (hasBounds ? 'custom' : '7d')) as PeriodPreset;

  if (!PERIOD_PRESETS.includes(preset)) {
    throw new InvalidPeriodError(
      `range must be one of: ${PERIOD_PRESETS.join(', ')}`,
    );
  }

  if (hasBounds && preset !== 'custom') {
    throw new InvalidPeriodError(
      'from and to can only be used with range=custom',
    );
  }

  switch (preset) {
    case 'today': {
      const period = range(today, today);
      return {
        preset,
        period,
        comparison: {
          ...range(shiftDay(today, -1), shiftDay(today, -1)),
          rule: 'previous_day',
        },
        includesToday: true,
      };
    }

    case '7d':
    case '30d': {
      const length = preset === '7d' ? 7 : 30;
      const period = range(shiftDay(today, -length), shiftDay(today, -1));
      return {
        preset,
        period,
        comparison: previousPeriod(period),
        includesToday: false,
      };
    }

    case 'mtd': {
      const monthStart = firstOfMonth(today);
      const period =
        today === monthStart
          ? // First of the month: no complete day yet, so use the whole previous month.
            range(
              firstOfMonth(shiftDay(monthStart, -1)),
              shiftDay(monthStart, -1),
            )
          : range(monthStart, shiftDay(today, -1));
      return {
        preset,
        period,
        comparison: sameDaysPreviousMonth(period),
        includesToday: false,
      };
    }

    case 'custom': {
      const { from, to } = query;

      if (!isValidDay(from) || !isValidDay(to)) {
        throw new InvalidPeriodError(
          'range=custom needs from and to as YYYY-MM-DD',
        );
      }
      if (from > to) {
        throw new InvalidPeriodError('from must not be after to');
      }
      if (to > today) {
        throw new InvalidPeriodError('to cannot be in the future');
      }

      const period = range(from, to);
      if (period.days > MAX_RANGE_DAYS) {
        throw new InvalidPeriodError(
          `a custom range can cover at most ${MAX_RANGE_DAYS} days`,
        );
      }

      return {
        preset,
        period,
        comparison: previousPeriod(period),
        includesToday: to === today,
      };
    }
  }
}