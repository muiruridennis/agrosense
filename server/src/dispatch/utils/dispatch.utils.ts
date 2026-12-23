import { BadRequestException } from '@nestjs/common';

export const todayISO = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

/** A real calendar date, YYYY-MM-DD. */
export function checkedDate(value: string, label: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
      return String(value);
    }
  }
  throw new BadRequestException(`${label} must be a valid date (YYYY-MM-DD)`);
}

export function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; driverError?: { code?: string } };
  return e?.code === '23505' || e?.driverError?.code === '23505';
}

export const clean = (v?: string | null): string | null => v?.trim() || null;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

export function parseIntParam(v: string | undefined, name: string, def: number, min: number, max: number): number {
  if (v === undefined || v === '') return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new BadRequestException(`${name} must be a whole number from ${min} to ${max}`);
  }
  return n;
}

export function parseEnumParam<T extends string>(v: string | undefined, name: string, allowed: readonly string[]): T | undefined {
  if (v === undefined || v === '') return undefined;
  if (!allowed.includes(v)) throw new BadRequestException(`${name} must be one of: ${allowed.join(', ')}`);
  return v as T;
}

export function parseUuidParam(v: string | undefined, name: string): string | undefined {
  if (v === undefined || v === '') return undefined;
  if (!isUuid(v)) throw new BadRequestException(`${name} must be a valid id`);
  return v;
}
