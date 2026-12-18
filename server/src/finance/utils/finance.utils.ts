import { BadRequestException } from '@nestjs/common';
import { addDaysISO, todayISO } from '../../inventory/utils/inventory.utils';

// Shared with the inventory module (same rounding, same farm-local dates).
// Move both to common/ whenever convenient.
export { decimalTransformer } from '../../inventory/utils/decimal.transformer';
export {
  addDaysISO,
  daysBetweenISO,
  isUniqueViolation,
  round2,
  round3,
  round4,
  toDateOnly,
  todayISO,
  truncate,
} from '../../inventory/utils/inventory.utils';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const MAX_RANGE_DAYS = 1100;

export const round1 = (n: number): number => Math.round((n + Number.EPSILON) * 10) / 10;

/** Validates a real calendar date (rejects 2026-02-31) and returns YYYY-MM-DD. */
export function checkedDate(value: string, name: string): string {
  const d = value.slice(0, 10);
  const parsed = new Date(`${d}T00:00:00Z`);
  if (!DATE_RE.test(d) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== d) {
    throw new BadRequestException(`${name} must be a valid date (YYYY-MM-DD)`);
  }
  return d;
}

export function assertPeriod(period: string): string {
  if (!PERIOD_RE.test(period)) {
    throw new BadRequestException('period must look like 2026-10');
  }
  return period;
}

/** First and last day of a YYYY-MM period. */
export function periodRange(period: string): { from: string; to: string } {
  assertPeriod(period);
  const [y, m] = period.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${period}-01`, to: `${period}-${String(last).padStart(2, '0')}` };
}

export function monthOf(dateISO: string): string {
  return dateISO.slice(0, 7);
}

/**
 * Resolves an optional from/to. Missing values default to the current month
 * to date (farm-local). Pure string maths: no Date month arithmetic.
 */
export function resolveRange(from?: string, to?: string): { from: string; to: string } {
  const today = todayISO();
  const end = to ? checkedDate(to, 'to') : today;
  const start = from ? checkedDate(from, 'from') : `${monthOf(end)}-01`;
  if (start > end) throw new BadRequestException('"from" must not be after "to"');
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  if (days > MAX_RANGE_DAYS) throw new BadRequestException('Date range is too long (max 3 years)');
  return { from: start, to: end };
}

/** The equally long range immediately before [from, to]. */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
  return { from: addDaysISO(from, -days), to: addDaysISO(from, -1) };
}

/** n as a percentage of d, 1 decimal, null when d is not positive. */
export function pct(n: number, d: number): number | null {
  return d > 0 ? round1((n / d) * 100) : null;
}

/** Percentage change from base to current; null when base is zero. */
export function pctChange(current: number, base: number): number | null {
  return base !== 0 ? round1(((current - base) / Math.abs(base)) * 100) : null;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// ── Query-string parsing (controllers pass raw strings) ──────────────────────

export function parseIntParam(
  value: string | undefined,
  name: string,
  def: number,
  min: number,
  max: number,
): number {
  if (value === undefined || value === '') return def;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new BadRequestException(`${name} must be a whole number between ${min} and ${max}`);
  }
  return n;
}

export function parseEnumParam<T extends string>(
  value: string | undefined,
  name: string,
  allowed: readonly T[],
): T | undefined {
  if (value === undefined || value === '') return undefined;
  if (!allowed.includes(value as T)) {
    throw new BadRequestException(`${name} must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}

export function parseBoolParam(value: string | undefined): boolean {
  return value === 'true' || value === '1';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseUuidParam(value: string | undefined, name: string): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (!UUID_RE.test(value)) throw new BadRequestException(`${name} must be a UUID`);
  return value;
}