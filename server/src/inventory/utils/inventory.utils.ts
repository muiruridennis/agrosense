import { StockStatus } from '../enums/stock.enums';

/** Quantities are stored with 3 decimals; anything below this is "zero". */
export const QTY_EPSILON = 0.0005;

/**
 * Farm-local calendar date is used for date-only columns so that a record made
 * at 00:30 EAT isn't filed under yesterday's UTC date.
 * TODO: read from the farm's own timezone once farms store one.
 */
export const FARM_TIMEZONE = 'Africa/Nairobi';

const round = (n: number, places: number): number => {
  const f = 10 ** places;
  return Math.round((n + Number.EPSILON) * f) / f;
};
export const round2 = (n: number): number => round(n, 2);
export const round3 = (n: number): number => round(n, 3);
export const round4 = (n: number): number => round(n, 4);

/** YYYY-MM-DD in the farm timezone. */
export function todayISO(timeZone: string = FARM_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Keeps the client's calendar date (first 10 chars of an ISO string). */
export function toDateOnly(value: string): string {
  return value.slice(0, 10);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `fromISO` to `toISO` (negative if `toISO` is earlier). */
export function daysBetweenISO(fromISO: string, toISO: string): number {
  return Math.round(
    (Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) /
      86_400_000,
  );
}

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}

export interface StatusInput {
  quantityOnHand: number;
  minStockLevel: number; // in tracking units: the reorder point
  optimalStockDays: number;
  leadTimeDays: number; // supplier lead time
  daysSupply: number | null;
}

/**
 * CRITICAL: out of stock, or will run out before a reorder could arrive.
 * LOW:      at or below the reorder point.
 * EXCESS:   far more than the optimal days of supply.
 */
export function computeStockStatus(i: StatusInput): StockStatus {
  if (i.quantityOnHand <= QTY_EPSILON) return StockStatus.CRITICAL;
  if (i.daysSupply !== null && i.daysSupply < i.leadTimeDays) {
    return StockStatus.CRITICAL;
  }
  if (i.quantityOnHand <= i.minStockLevel) return StockStatus.LOW;
  if (
    i.daysSupply !== null &&
    i.optimalStockDays > 0 &&
    i.daysSupply > i.optimalStockDays * 1.5
  ) {
    return StockStatus.EXCESS;
  }
  return StockStatus.ADEQUATE;
}