// lib/dashboard/period.ts
//
// The period the user has chosen, and how it lives in the URL.
//
//   /dashboard?range=30d
//   /dashboard?range=custom&from=2026-11-01&to=2026-11-15
//
// The URL is the single source of truth, so refresh, back/forward and shared
// links all reproduce the same view. The rules mirror the backend's (at most
// 90 days, no future end date), but the backend stays authoritative: the UI
// shows the period the backend says it resolved, never its own guess.

import { toFarmDay } from "./dates";

export const PERIOD_PRESETS = ["today", "7d", "30d", "mtd", "custom"] as const;
export type PeriodPreset = (typeof PERIOD_PRESETS)[number];

export const MAX_RANGE_DAYS = 90;

export interface PeriodSelection {
  preset: PeriodPreset;
  /** YYYY-MM-DD, only for preset "custom". */
  from?: string;
  to?: string;
}

export const DEFAULT_PERIOD: PeriodSelection = { preset: "7d" };

export const PRESET_LABEL: Record<PeriodPreset, string> = {
  today: "Today",
  "7d": "7 days",
  "30d": "30 days",
  mtd: "This month",
  custom: "Custom",
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value: string | null): value is string =>
  value !== null && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** Read the selection from URL params. Anything invalid falls back to the default. */
export function parsePeriod(params: { get(name: string): string | null }): PeriodSelection {
  const range = params.get("range");
  const from = params.get("from");
  const to = params.get("to");

  if (range === "custom") {
    return isDay(from) && isDay(to) ? { preset: "custom", from, to } : DEFAULT_PERIOD;
  }

  return PERIOD_PRESETS.includes(range as PeriodPreset) && range !== "custom"
    ? { preset: range as PeriodPreset }
    : DEFAULT_PERIOD;
}

/** Write the selection into a copy of `params`, leaving every other param alone. */
export function writePeriod(
  params: URLSearchParams,
  selection: PeriodSelection,
): URLSearchParams {
  const next = new URLSearchParams(params.toString());
  next.delete("range");
  next.delete("from");
  next.delete("to");

  if (selection.preset !== DEFAULT_PERIOD.preset) next.set("range", selection.preset);
  if (selection.preset === "custom" && selection.from && selection.to) {
    next.set("from", selection.from);
    next.set("to", selection.to);
  }

  return next;
}

/** Query params for GET /dashboard/analytics. */
export function periodQuery(selection: PeriodSelection): Record<string, string> {
  return selection.preset === "custom" && selection.from && selection.to
    ? { range: "custom", from: selection.from, to: selection.to }
    : { range: selection.preset };
}

const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / 86_400_000;

/** A user-facing message when a custom range is not allowed, else null. */
export function validateCustomRange(
  from: string,
  to: string,
  today: string = toFarmDay(new Date().toISOString()) ?? to,
): string | null {
  if (!isDay(from) || !isDay(to)) return "Choose a start and an end date.";
  if (from > to) return "The start date must not be after the end date.";
  if (to > today) return "The end date cannot be in the future.";
  if (dayNumber(to) - dayNumber(from) + 1 > MAX_RANGE_DAYS) {
    return `Choose at most ${MAX_RANGE_DAYS} days.`;
  }
  return null;
}

export const samePeriod = (a: PeriodSelection, b: PeriodSelection): boolean =>
  a.preset === b.preset && a.from === b.from && a.to === b.to;