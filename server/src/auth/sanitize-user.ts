// auth/sanitize-user.ts
import type { User } from '../users/entities/user.entity';

export type SafeUser = Omit<
  User,
  | 'password'
  | 'currentHashedRefreshToken'
  | 'loginCodeHash'
  | 'loginCodeExpiresAt'
  | 'loginCodeAttempts'
>;

/**
 * Removes every credential-bearing field. Use it for ANY user object leaving
 * the API: the login-code hash and attempt counter are secrets too.
 */
export function stripSensitive<T extends Partial<User>>(user: T): Omit<
  T,
  | 'password'
  | 'currentHashedRefreshToken'
  | 'loginCodeHash'
  | 'loginCodeExpiresAt'
  | 'loginCodeAttempts'
> {
  const {
    password: _pw,
    currentHashedRefreshToken: _rt,
    loginCodeHash: _hash,
    loginCodeExpiresAt: _exp,
    loginCodeAttempts: _attempts,
    ...safe
  } = user;
  return safe;
}