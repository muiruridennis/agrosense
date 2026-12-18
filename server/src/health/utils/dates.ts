// health/utils/dates.ts
//
// All health date columns are Postgres `date`, which TypeORM returns as
// 'YYYY-MM-DD' STRINGS. This module therefore works in ISO date strings
// end to end — never compare those strings to Date objects.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;

  const d = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(d.getTime()) &&
    d.toISOString().slice(0, 10) === value
  );
}

/**
 * "Today" on the farm's calendar.
 * Per-farm timezone is a later setting; Nairobi is the default for now.
 */
export function todayInTimezone(
  timeZone = 'Africa/Nairobi',
  now: Date = new Date(),
): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);

  d.setUTCDate(d.getUTCDate() + days);

  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  const a = Date.UTC(
    +from.slice(0, 4),
    +from.slice(5, 7) - 1,
    +from.slice(8, 10),
  );

  const b = Date.UTC(
    +to.slice(0, 4),
    +to.slice(5, 7) - 1,
    +to.slice(8, 10),
  );

  return Math.round((b - a) / 86_400_000);
}

/** Normalise a value TypeORM may hand back as string or Date to 'YYYY-MM-DD'. */
export function toIsoDate(value: string | Date): string {
  return typeof value === 'string'
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}