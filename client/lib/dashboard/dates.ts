// lib/dashboard/dates.ts
//
// Farm-calendar date helpers.
//
// The API sends two kinds of dates: farm-calendar days ('YYYY-MM-DD') and ISO
// timestamps. Both are interpreted in the farm's time zone, never the
// browser's, and never against the browser's clock: "N days ago" is measured
// from the response's own `generatedAt`, so every number on screen agrees with
// the backend and server and client render identically (no hydration drift).
//
// `parseISO` reads a date-only string as LOCAL midnight. `new Date('2026-11-09')`
// reads it as UTC, which shifts the day for anyone west of Greenwich.

import { differenceInCalendarDays, format, parseISO } from "date-fns";

export const FARM_TIME_ZONE = "Africa/Nairobi";
/** Display label for FARM_TIME_ZONE. */
export const FARM_TIME_ZONE_LABEL = "EAT";

const farmDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: FARM_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const farmClockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: FARM_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** ISO timestamp → farm-calendar day ('YYYY-MM-DD'), or null when invalid. */
export function toFarmDay(iso: string): string | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : farmDayFormat.format(date);
}

/** 'HH:mm' in farm time. */
export function formatClock(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : farmClockFormat.format(date);
}

export function parseDay(day: string): Date | null {
  const date = parseISO(day);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** '2026-11-09' → '9 Nov'. Falls back to the raw string if unparseable. */
export function formatDay(day: string, pattern = "d MMM"): string {
  const date = parseDay(day);
  return date ? format(date, pattern) : day;
}

export function formatRange(from: string, to: string): string {
  return `${formatDay(from)} – ${formatDay(to)}`;
}

/** Whole calendar days from `fromDay` to `toDay`, or null if either is invalid. */
export function daysBetween(fromDay: string, toDay: string): number | null {
  const from = parseDay(fromDay);
  const to = parseDay(toDay);
  if (!from || !to) return null;
  return differenceInCalendarDays(to, from);
}

/** "today", "yesterday", "17 days ago" — measured from `nowIso`. */
export function formatDaysAgo(day: string, nowIso: string): string | null {
  const today = toFarmDay(nowIso);
  if (!today) return null;
  const days = daysBetween(day, today);
  if (days === null) return null;
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

/** "just now", "5 min ago", "3 h ago", "yesterday", "18 days ago" or a date. */
export function formatRelative(iso: string, nowIso: string): string {
  const then = new Date(iso).getTime();
  const now = new Date(nowIso).getTime();
  if (Number.isNaN(then) || Number.isNaN(now)) return iso;

  const minutes = Math.round((now - then) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;

  const day = toFarmDay(iso);
  return day ? formatDay(day, "d MMM yyyy") : iso;
}