// farm-date.util.ts
//
// Calendar-DAY helpers for record dates, schedule dates and due dates.
// Everything here works on 'YYYY-MM-DD' strings: a record date is a DAY, not a
// moment, and comparing strings of that shape is exact and timezone-proof.
//
// WHERE THIS FILE LIVES
//   Put it at  src/common/utils/farm-date.util.ts  (the vaccination module
//   imports it from there). If flock-records already has its own copy at
//   flock-records/utils/farm-date.util.ts, replace that copy with this same
//   file, or make it a one-line re-export:
//       export * from '../../common/utils/farm-date.util';
//   Either way no import in flock-records changes: every symbol it used before
//   (farmTimezone, todayInFarmTimezone, isStrictIsoDate, isFutureDay,
//   toDayString) is still exported here.

/**
 * The farm's timezone. One setting for now (Nairobi); becomes a per-farm
 * field when farms outside East Africa exist. Same env var the health
 * module reads, so the modules never disagree about what "today" is.
 */
export function farmTimezone(): string {
  return process.env.FARM_TIMEZONE || 'Africa/Nairobi';
}

/** The farm-calendar day an instant falls on, as 'YYYY-MM-DD'. */
export function dayInFarmTimezone(
  instant: Date,
  timeZone: string = farmTimezone(),
): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant); // en-CA formats as YYYY-MM-DD
}

/**
 * "Today" on the FARM's calendar — not the server's.
 *
 * It matters at the edges: at 00:30 Nairobi time the UTC clock still says
 * yesterday, so using the server date would reject a perfectly valid
 * "today" record from a farmer logging just after midnight.
 */
export function todayInFarmTimezone(
  now: Date = new Date(),
  timeZone: string = farmTimezone(),
): string {
  return dayInFarmTimezone(now, timeZone);
}

/**
 * A real calendar day in strict YYYY-MM-DD form.
 *
 * Needed because `new Date('2026-02-31T00:00:00Z')` quietly becomes March 3rd,
 * so a regex alone would let an impossible date through as a wrong one. The
 * round trip catches it: a date that doesn't survive parse → format is not real.
 */
export function isStrictIsoDate(value: string): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** True when `day` is after today on the farm's calendar. Today is NOT future. */
export function isFutureDay(
  day: string,
  now: Date = new Date(),
  timeZone: string = farmTimezone(),
): boolean {
  return day > todayInFarmTimezone(now, timeZone);
}

/**
 * Normalise what a `date` column hands back to 'YYYY-MM-DD'. TypeORM/Postgres
 * returns a string for `date`, even where the entity declares `Date`; this
 * accepts either so callers never depend on which one they got.
 */
export function toDayString(value: string | Date): string {
  return typeof value === 'string'
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}

/** `day` plus `days` calendar days (negative to go back), as 'YYYY-MM-DD'. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole calendar days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  const a = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const b = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}
