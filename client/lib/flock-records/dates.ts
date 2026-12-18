// lib/flock-records/dates.ts
//
// Record dates are calendar DAYS on the farm's calendar, not instants.
// `new Date().toISOString().slice(0, 10)` is the UTC day, which in Nairobi
// (UTC+3) is YESTERDAY between 00:00 and 03:00 — and the API rejects or
// misfiles those records. Everything here works on "YYYY-MM-DD" strings.

/** Swap for the farm's own timezone setting if farms can differ. */
export const FARM_TIMEZONE = "Africa/Nairobi";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: FARM_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's date on the farm's calendar, as YYYY-MM-DD. */
export function todayInFarmTz(now: Date = new Date()): string {
  return dayFormatter.format(now);
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day in strict YYYY-MM-DD form (rejects 2026-02-31). */
export function isStrictDay(value: string): boolean {
  if (!DAY_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Normalises "2026-12-10" or "2026-12-10T00:00:00.000Z" to the day part. */
export function toDay(value: string): string {
  return value.slice(0, 10);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

type DayStyle = "short" | "long" | "weekday";

/** "8 Dec", "8 December 2026" or "Tue 8 Dec" — never shifted by timezone. */
export function formatDay(day: string, style: DayStyle = "short"): string {
  const d = new Date(`${toDay(day)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  const opts: Intl.DateTimeFormatOptions = { timeZone: "UTC" };
  if (style === "long") {
    opts.day = "numeric";
    opts.month = "long";
    opts.year = "numeric";
  } else if (style === "weekday") {
    opts.weekday = "short";
    opts.day = "numeric";
    opts.month = "short";
  } else {
    opts.day = "numeric";
    opts.month = "short";
  }
  return d.toLocaleDateString("en-GB", opts);
}

/** "Today", "Yesterday", otherwise "Tue 8 Dec". */
export function dayLabel(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return formatDay(day, "weekday");
}

/** Timestamp (ISO) shown in the farm's timezone: "8 Dec, 14:05". */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    timeZone: FARM_TIMEZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}