// portfolio/portfolio.aggregate.ts
//
// Pure aggregation over daily approved-record rows. No I/O, no Nest, so every
// rule is unit-testable with plain objects.
//
// Honesty rules:
//   - A day on which nobody reported is `null`, never 0.
//   - A window with no reporting flock has a `null` total, never 0.
//   - A percentage change is LIKE-FOR-LIKE: per-day averages, summed over the
//     flocks that reported in BOTH windows. It is never total-vs-total, so a
//     flock that skipped logging cannot read as a production collapse.

export interface DailyRow {
  flockId: string;
  date: string;
  value: number;
}

export interface MetricSeries {
  total: number;
  /** Distinct days with an approved record for this flock. */
  days: Set<string>;
}

export interface FlockPlacement {
  id: string;
  /** First day the flock existed. */
  placedOn: string;
  /** Last day the flock was open, or null while it still is. */
  closedOn: string | null;
  /** Whether the flock can lay eggs. */
  isEgg: boolean;
}
export function toDayKey(value: unknown): string | null {
  if (typeof value === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
    return match ? match[1] : null;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

export const safeNumber = (value: unknown): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const round = (value: number, digits: number): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/** Group rows into one MetricSeries per flock. */
export function seriesByFlock(
  rows: Iterable<DailyRow>,
): Map<string, MetricSeries> {
  const byFlock = new Map<string, MetricSeries>();

  for (const row of rows) {
    const entry = byFlock.get(row.flockId) ?? {
      total: 0,
      days: new Set<string>(),
    };
    entry.total += row.value;
    entry.days.add(row.date);
    byFlock.set(row.flockId, entry);
  }

  return byFlock;
}

/** Sum over flocks, or null when no flock reported at all. */
export function totalOf(series: Map<string, MetricSeries>): number | null {
  if (series.size === 0) return null;
  let sum = 0;
  for (const entry of series.values()) sum += entry.total;
  return sum;
}

/**
 * Percent change of the fleet's average per reported day, over flocks present
 * in both windows. Null when no flock qualifies or the earlier rate is zero.
 */
export function likeForLikeChangePct(
  current: Map<string, MetricSeries>,
  previous: Map<string, MetricSeries>,
): number | null {
  let currentRate = 0;
  let previousRate = 0;
  let qualifying = 0;

  for (const [flockId, now] of current) {
    const before = previous.get(flockId);
    if (!before || now.days.size === 0 || before.days.size === 0) continue;

    currentRate += now.total / now.days.size;
    previousRate += before.total / before.days.size;
    qualifying += 1;
  }

  if (qualifying === 0 || previousRate === 0) return null;

  return round(((currentRate - previousRate) / previousRate) * 100, 1);
}

/** Flocks that existed (and were open) on `day`. */
export function expectedOn(
  flocks: FlockPlacement[],
  day: string,
): FlockPlacement[] {
  return flocks.filter(
    (flock) =>
      flock.placedOn <= day &&
      (flock.closedOn === null || flock.closedOn >= day),
  );
}

export interface DayPoint {
  date: string;
  eggs: number | null;
  mortality: number | null;
  feedKg: number | null;
  flocksReporting: number;
  flocksExpected: number;
  eggFlocksReporting: number;
  eggFlocksExpected: number;
}

export interface DaySeriesInput {
  days: string[];
  flocks: FlockPlacement[];
  eggs: DailyRow[];
  mortality: DailyRow[];
  feed: DailyRow[];
}

/**
 * One point per calendar day.
 *
 * A flock "reports" on a day when any approved record row exists for it that
 * day (eggs, mortality or feed). Each metric is null on a day it has no row at
 * all, so "nothing logged" and "logged zero" stay different.
 */
export function buildDaySeries(input: DaySeriesInput): DayPoint[] {
  const eggFlockIds = new Set(
    input.flocks.filter((flock) => flock.isEgg).map((flock) => flock.id),
  );

  const index = (rows: DailyRow[]) => {
    const byDay = new Map<string, DailyRow[]>();
    for (const row of rows) {
      const list = byDay.get(row.date) ?? [];
      list.push(row);
      byDay.set(row.date, list);
    }
    return byDay;
  };

  const eggsByDay = index(input.eggs);
  const mortalityByDay = index(input.mortality);
  const feedByDay = index(input.feed);

  const sum = (rows: DailyRow[] | undefined): number | null =>
    rows && rows.length > 0
      ? rows.reduce((total, row) => total + row.value, 0)
      : null;

  return input.days.map((date) => {
    const eggRows = (eggsByDay.get(date) ?? []).filter((row) =>
      eggFlockIds.has(row.flockId),
    );

    const reporters = new Set<string>();
    for (const rows of [eggsByDay, mortalityByDay, feedByDay]) {
      for (const row of rows.get(date) ?? []) reporters.add(row.flockId);
    }

    const expected = expectedOn(input.flocks, date);

    return {
      date,
      eggs: sum(eggRows),
      mortality: sum(mortalityByDay.get(date)),
      feedKg: sum(feedByDay.get(date)),
      flocksReporting: reporters.size,
      flocksExpected: expected.length,
      eggFlocksReporting: eggRows.length,
      eggFlocksExpected: expected.filter((flock) => flock.isEgg).length,
    };
  });
}

/**
 * ESTIMATED mortality rate: deaths over (current birds + deaths).
 *
 * Only the current head count is known, not the count at the start of the
 * period, so deaths are added back to approximate it. Sales and culls inside
 * the period are not, which makes this a slight over-estimate for flocks that
 * were partly sold. The response labels it as an estimate.
 */
export function estimateMortalityRatePct(
  mortality: number | null,
  currentBirds: number,
): number | null {
  if (mortality === null) return null;
  const startingBirds = currentBirds + mortality;
  if (startingBirds <= 0) return null;
  return round((mortality / startingBirds) * 100, 2);
}

/** Grams of feed per bird per reported day, from the current head count. */
export function feedGramsPerBirdDay(
  feedKg: number | null,
  currentBirds: number,
  reportedDays: number,
): number | null {
  if (feedKg === null || currentBirds <= 0 || reportedDays <= 0) return null;
  return round((feedKg * 1000) / (currentBirds * reportedDays), 1);
}