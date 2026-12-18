import { BadRequestException } from '@nestjs/common';

/** Money and date helpers for Sales. Copies of the Finance ones so Sales does not import Finance. */

export const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

export const round4 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 10000) / 10000;

/** Today as a farm-local (Africa/Nairobi) calendar date, YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Accepts YYYY-MM-DD or a full ISO timestamp; returns the calendar date if it is real. */
export function checkedDate(value: string, label: string): string {
  const day = String(value).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === mo - 1 &&
      dt.getUTCDate() === d
    ) {
      return day;
    }
  }
  throw new BadRequestException(`${label} must be a valid date (YYYY-MM-DD)`);
}

/** Postgres unique_violation, whether raised directly or wrapped by TypeORM. */
export function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; driverError?: { code?: string } };
  return e?.code === '23505' || e?.driverError?.code === '23505';
}

export function parseBoolParam(v?: string): boolean {
  return v === 'true' || v === '1';
}

export function parseIntParam(
  v: string | undefined,
  name: string,
  def: number,
  min: number,
  max: number,
): number {
  if (v === undefined || v === '') return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new BadRequestException(`${name} must be a whole number from ${min} to ${max}`);
  }
  return n;
}

export function parseEnumParam<T extends string>(
  v: string | undefined,
  name: string,
  allowed: readonly string[],
): T | undefined {
  if (v === undefined || v === '') return undefined;
  if (!allowed.includes(v)) {
    throw new BadRequestException(`${name} must be one of: ${allowed.join(', ')}`);
  }
  return v as T;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseUuidParam(v: string | undefined, name: string): string | undefined {
  if (v === undefined || v === '') return undefined;
  if (!UUID_RE.test(v)) throw new BadRequestException(`${name} must be a valid id`);
  return v;
}
