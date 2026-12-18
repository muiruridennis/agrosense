// portfolio/portfolio.plausibility.ts
//
// Egg-count plausibility. Pure, so the rule is unit-testable and the same
// function can later back an entry-time warning.
//
// A hen lays at most about one egg a day. The ceiling sits above that because
// the head count used is TODAY'S: losses logged since then make an old day look
// bigger per bird than it was. Tune MAX_PLAUSIBLE_EGGS_PER_BIRD after watching
// how often it fires on real data.

import { round, type DailyRow } from './portfolio.aggregate';

export const MAX_PLAUSIBLE_EGGS_PER_BIRD = 1.25;

export interface SuspectEgg {
  flockId: string;
  date: string;
  eggs: number;
  birds: number;
  eggsPerBird: number;
}

/** False when the head count is unknown: no judgement is possible, so keep the row. */
export function isImplausibleEggCount(
  eggs: number,
  birds: number,
  ceiling: number = MAX_PLAUSIBLE_EGGS_PER_BIRD,
): boolean {
  return birds > 0 && eggs / birds > ceiling;
}

/** Splits egg rows into those to count and those that look wrong. */
export function screenEggRows(
  rows: DailyRow[],
  birdsByFlock: Map<string, number>,
  ceiling: number = MAX_PLAUSIBLE_EGGS_PER_BIRD,
): { kept: DailyRow[]; suspect: SuspectEgg[] } {
  const kept: DailyRow[] = [];
  const suspect: SuspectEgg[] = [];

  for (const row of rows) {
    const birds = birdsByFlock.get(row.flockId) ?? 0;
    if (isImplausibleEggCount(row.value, birds, ceiling)) {
      suspect.push({
        flockId: row.flockId,
        date: row.date,
        eggs: row.value,
        birds,
        eggsPerBird: round(row.value / birds, 2),
      });
    } else {
      kept.push(row);
    }
  }

  return { kept, suspect };
}