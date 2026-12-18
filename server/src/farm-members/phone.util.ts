// farm-members/phone.util.ts
//
// Phone handling moved to common/utils/phone.util.ts so auth uses the same rules.
// Re-exported here so existing imports keep working.

export { normalizeMobilePhone, tryNormalizeMobilePhone, maskPhone } from '../common/utils/phone.util';

/** Postgres unique-violation (23505) from TypeORM. */
export function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}